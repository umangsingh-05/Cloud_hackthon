import { RATE_CARD, SYSTEM_PARAMS } from './config';
import { recommendCloudArchitecture } from './recommendations';
import type {
  BreakEvenPoint,
  BreakEvenResult,
  CostBreakdownItem,
  CostOptionKey,
  ElasticityHourPoint,
  ElasticitySimulationResult,
  EstimateResult,
  IaaSTier,
  MixedOptimizationOption,
  MixedOptimizationResult,
  WorkloadInput,
  WorkloadSummaryStats,
} from './types';

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/**
 * Compute summary statistics across the 24-hour traffic curve.
 */
export function computeWorkloadStats(hourlyTraffic: number[]): WorkloadSummaryStats {
  let peakRps = 0;
  let peakHour = 0;
  let minRps = hourlyTraffic[0] ?? 0;
  let sum = 0;

  for (let h = 0; h < 24; h++) {
    const val = Math.max(0, Number(hourlyTraffic[h] ?? 0));
    sum += val;
    if (val > peakRps) {
      peakRps = val;
      peakHour = h;
    }
    if (val < minRps) {
      minRps = val;
    }
  }

  const avgRps = sum / 24;
  const totalDailyRequests = sum * 3600;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  return {
    peakRps: round2(peakRps),
    peakHour,
    minRps: round2(minRps),
    avgRps: round2(avgRps),
    totalDailyRequests: Math.round(totalDailyRequests),
    peakToAvgRatio: round2(peakToAvgRatio),
    effectiveUtilizationTargetPct: SYSTEM_PARAMS.TARGET_UTILIZATION * 100,
  };
}

/**
 * Required instances for a given traffic rate (req/s) and instance raw capacity.
 * Formula: max(1, ceil(rps / (capacity * 0.70)))
 */
export function computeRequiredInstances(
  rps: number,
  instanceCapacityRps: number,
  targetUtilization: number = SYSTEM_PARAMS.TARGET_UTILIZATION,
  minInstances: number = SYSTEM_PARAMS.MIN_INSTANCES
): number {
  const safeRps = Math.max(0, rps);
  const effectiveCap = instanceCapacityRps * targetUtilization;
  if (effectiveCap <= 0) return minInstances;
  return Math.max(minInstances, Math.ceil(safeRps / effectiveCap));
}

/**
 * Simulate 24-hour elastic scaling with:
 * - Target utilisation: 70%
 * - Minimum instances: 1
 * - Scale-up delay: 1 hour (scale-down is immediate; multi-hour ramps queue properly)
 *
 * Assumption: Hour 0 initializes in steady state at required[0].
 */
export function simulateElasticity(
  hourlyTraffic: number[],
  instanceCapacityRps: number,
  hourlyRate: number,
  engineLabel: string
): ElasticitySimulationResult {
  const targetUtil = SYSTEM_PARAMS.TARGET_UTILIZATION;
  const minInst = SYSTEM_PARAMS.MIN_INSTANCES;
  const delay = SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS;
  const effectiveCapacityRps = instanceCapacityRps * targetUtil;

  const required: number[] = hourlyTraffic.map((rps) =>
    computeRequiredInstances(rps, instanceCapacityRps, targetUtil, minInst)
  );
  const peakRequired = Math.max(...required, minInst);

  // Track active instances after 1-hour scale-up delay
  const actual: number[] = new Array(24).fill(minInst);
  const pendingToArrive: number[] = new Array(25).fill(minInst);

  for (let h = 0; h < 24; h++) {
    const req = required[h];
    if (h === 0) {
      // Steady state at midnight
      actual[0] = req;
      pendingToArrive[1] = req;
    } else {
      const prevActual = actual[h - 1];
      const arriving = pendingToArrive[h];
      if (req < prevActual) {
        // Scale down immediately (never below minimum)
        actual[h] = Math.max(minInst, req);
        pendingToArrive[h + delay] = actual[h];
      } else if (req > arriving) {
        // Scale up requested; takes 1 hour to become active
        actual[h] = Math.max(minInst, arriving);
        pendingToArrive[h + delay] = req;
      } else {
        // Enough capacity already arriving or running
        actual[h] = Math.max(minInst, arriving);
        pendingToArrive[h + delay] = req;
      }
    }
  }

  let fixedDailyInstanceHours = 0;
  let elasticIdealDailyInstanceHours = 0;
  let elasticActualDailyInstanceHours = 0;

  const hours: ElasticityHourPoint[] = [];

  for (let h = 0; h < 24; h++) {
    const trafficRps = round2(Math.max(0, hourlyTraffic[h] ?? 0));
    const req = required[h];
    const act = actual[h];
    const effAvail = round2(act * effectiveCapacityRps);
    const rawAvail = round2(act * instanceCapacityRps);
    const utilizationPct = rawAvail > 0 ? round2((trafficRps / rawAvail) * 100) : 0;
    const isSlaBreach = act < req;
    const isHardCapacityBreach = trafficRps > rawAvail;
    const shortfall = Math.max(0, req - act);

    fixedDailyInstanceHours += peakRequired;
    elasticIdealDailyInstanceHours += req;
    elasticActualDailyInstanceHours += act;

    hours.push({
      hour: h,
      label: formatHourLabel(h),
      trafficRps,
      requiredInstances: req,
      actualInstances: act,
      fixedPeakInstances: peakRequired,
      pendingScaleUpTo: req > act ? req : act,
      effectiveCapacityAvailable: effAvail,
      rawCapacityAvailable: rawAvail,
      utilizationPct,
      isSlaBreach,
      isHardCapacityBreach,
      shortfallInstances: shortfall,
      hourlyCostElastic: round2(act * hourlyRate),
      hourlyCostFixed: round2(peakRequired * hourlyRate),
    });
  }

  const fixedMonthlyComputeCost = round2(
    fixedDailyInstanceHours * SYSTEM_PARAMS.DAYS_PER_MONTH * hourlyRate
  );
  const elasticIdealMonthlyComputeCost = round2(
    elasticIdealDailyInstanceHours * SYSTEM_PARAMS.DAYS_PER_MONTH * hourlyRate
  );
  const elasticActualMonthlyComputeCost = round2(
    elasticActualDailyInstanceHours * SYSTEM_PARAMS.DAYS_PER_MONTH * hourlyRate
  );

  // Over-provisioning waste relative to fixed provisioning at peak
  const overProvisioningWastePct =
    fixedDailyInstanceHours > 0
      ? round2(
          ((fixedDailyInstanceHours - elasticIdealDailyInstanceHours) /
            fixedDailyInstanceHours) *
            100
        )
      : 0;

  const moneySavedMonthly = round2(
    Math.max(0, fixedMonthlyComputeCost - elasticActualMonthlyComputeCost)
  );
  const savingsPct =
    fixedMonthlyComputeCost > 0
      ? round2((moneySavedMonthly / fixedMonthlyComputeCost) * 100)
      : 0;

  const slaBreachHours = hours.filter((pt) => pt.isSlaBreach);
  const hardBreachCount = hours.filter((pt) => pt.isHardCapacityBreach).length;

  return {
    engineLabel,
    instanceCapacityRps,
    effectiveCapacityRps: round2(effectiveCapacityRps),
    hourlyRate,
    targetUtilization: targetUtil,
    minInstances: minInst,
    scaleUpDelayHours: delay,
    peakRequiredInstances: peakRequired,
    hours,
    fixedDailyInstanceHours,
    elasticIdealDailyInstanceHours,
    elasticActualDailyInstanceHours,
    fixedMonthlyComputeCost,
    elasticIdealMonthlyComputeCost,
    elasticActualMonthlyComputeCost,
    overProvisioningWastePct,
    moneySavedMonthly,
    savingsPct,
    slaBreachCount: slaBreachHours.length,
    hardBreachCount,
    slaBreachHours,
  };
}

/**
 * Bonus optimization: Sweep r = 0 .. peakInstances of Reserved IaaS instances
 * combined with On-Demand IaaS burst instances to find the global minimum monthly cost.
 */
export function optimizeMixedIaas(
  elasticity: ElasticitySimulationResult,
  tier: IaaSTier,
  storageCost: number,
  dataTransferCost: number
): MixedOptimizationResult {
  const tierSpec = RATE_CARD.IAAS_TIERS[tier];
  const hourlyRate = tierSpec.pricePerHour;
  const reservedHourlyRate = hourlyRate * RATE_CARD.RESERVED_IAAS.multiplier;
  const peakInstances = elasticity.peakRequiredInstances;

  const sweep: MixedOptimizationOption[] = [];

  for (let r = 0; r <= peakInstances; r++) {
    const reservedMonthlyCost = round2(
      r * SYSTEM_PARAMS.HOURS_PER_MONTH * reservedHourlyRate
    );
    let dailyOnDemandHours = 0;
    for (const pt of elasticity.hours) {
      dailyOnDemandHours += Math.max(0, pt.actualInstances - r);
    }
    const onDemandInstanceHoursMonth =
      dailyOnDemandHours * SYSTEM_PARAMS.DAYS_PER_MONTH;
    const onDemandMonthlyCost = round2(onDemandInstanceHoursMonth * hourlyRate);
    const totalComputeCost = round2(reservedMonthlyCost + onDemandMonthlyCost);

    sweep.push({
      reservedCount: r,
      reservedMonthlyCost,
      onDemandInstanceHoursMonth,
      onDemandMonthlyCost,
      totalComputeCost,
      totalMonthlyCost: round2(totalComputeCost + storageCost + dataTransferCost),
    });
  }

  let optimal = sweep[0];
  for (const option of sweep) {
    if (option.totalComputeCost < optimal.totalComputeCost) {
      optimal = option;
    }
  }

  const allOnDemand = sweep[0];
  const allReserved = sweep[sweep.length - 1];
  const bestSingleCompute = Math.min(
    allOnDemand.totalComputeCost,
    allReserved.totalComputeCost
  );
  const savingsVsBestSinglePct =
    bestSingleCompute > 0
      ? round2(
          ((bestSingleCompute - optimal.totalComputeCost) / bestSingleCompute) *
            100
        )
      : 0;

  return {
    tier,
    hourlyRate,
    reservedHourlyRate: round2(reservedHourlyRate),
    optimalReservedCount: optimal.reservedCount,
    peakInstances,
    optimalOption: optimal,
    allOnDemandComputeCost: allOnDemand.totalComputeCost,
    allReservedComputeCost: allReserved.totalComputeCost,
    savingsVsAllOnDemand: round2(
      Math.max(0, allOnDemand.totalComputeCost - optimal.totalComputeCost)
    ),
    savingsVsAllReserved: round2(
      Math.max(0, allReserved.totalComputeCost - optimal.totalComputeCost)
    ),
    savingsVsBestSinglePct,
    sweep,
  };
}

/**
 * Find first month (1..horizon) where on-premise cumulative cost <= cloud cumulative cost.
 */
function findBreakEvenMonth(
  upfrontCapex: number,
  onPremRecurringMonthly: number,
  cloudMonthly: number,
  horizonMonths: number
): number | null {
  if (cloudMonthly <= onPremRecurringMonthly) {
    return null; // On-premise never breaks even because recurring cost >= cloud
  }
  const exactMonth = upfrontCapex / (cloudMonthly - onPremRecurringMonthly);
  const roundedUp = Math.ceil(exactMonth);
  if (roundedUp <= horizonMonths) {
    return Math.max(1, roundedUp);
  }
  return null;
}

/**
 * Bonus break-even analysis over 48 months (On-Premise upfront CapEx + recurring OpEx vs Cloud options).
 */
export function computeBreakEvenAnalysis(
  costs: CostBreakdownItem[],
  mixedOptimalTotalMonthly: number
): BreakEvenResult {
  const horizon = SYSTEM_PARAMS.BREAK_EVEN_HORIZON_MONTHS;
  const onPrem = costs.find((c) => c.key === 'on_premise')!;
  const onDemandIaas = costs.find((c) => c.key === 'on_demand_iaas')!;
  const reservedIaas = costs.find((c) => c.key === 'reserved_iaas')!;
  const paas = costs.find((c) => c.key === 'paas')!;
  const saas = costs.find((c) => c.key === 'saas')!;

  const cloudOptions = [onDemandIaas, reservedIaas, paas, saas];
  const bestCloud = cloudOptions.reduce((best, curr) =>
    curr.totalCost < best.totalCost ? curr : best
  );

  const upfrontCapex = onPrem.onPremDetails?.upfrontCapexTotal ?? RATE_CARD.ON_PREMISE.capexTotal;
  const onPremMonthlyOpex = onPrem.onPremDetails?.monthlyOpex ?? RATE_CARD.ON_PREMISE.monthlyOpex;
  const onPremRecurringMonthly = round2(
    onPremMonthlyOpex + onPrem.storageCost + onPrem.dataTransferCost
  );

  const points: BreakEvenPoint[] = [];
  for (let m = 1; m <= horizon; m++) {
    points.push({
      month: m,
      onPremiseCumulative: round2(upfrontCapex + m * onPremRecurringMonthly),
      bestCloudCumulative: round2(m * bestCloud.totalCost),
      onDemandIaasCumulative: round2(m * onDemandIaas.totalCost),
      reservedIaasCumulative: round2(m * reservedIaas.totalCost),
      paasCumulative: round2(m * paas.totalCost),
      saasCumulative: round2(m * saas.totalCost),
      mixedIaasCumulative: round2(m * mixedOptimalTotalMonthly),
    });
  }

  return {
    horizonMonths: horizon,
    onPremUpfrontCapex: round2(upfrontCapex),
    onPremRecurringMonthly,
    bestCloudOptionKey: bestCloud.key as CostOptionKey,
    bestCloudOptionLabel: bestCloud.label,
    bestCloudMonthly: bestCloud.totalCost,
    breakEvenMonthBestCloud: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      bestCloud.totalCost,
      horizon
    ),
    breakEvenMonthOnDemandIaas: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      onDemandIaas.totalCost,
      horizon
    ),
    breakEvenMonthReservedIaas: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      reservedIaas.totalCost,
      horizon
    ),
    breakEvenMonthPaas: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      paas.totalCost,
      horizon
    ),
    breakEvenMonthSaas: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      saas.totalCost,
      horizon
    ),
    breakEvenMonthMixedIaas: findBreakEvenMonth(
      upfrontCapex,
      onPremRecurringMonthly,
      mixedOptimalTotalMonthly,
      horizon
    ),
    points,
  };
}

/**
 * Full 30-day (720-hour) estimate for all 5 ABES Cloud Rate Card options,
 * elasticity simulation, mixed optimization, break-even analysis, and recommendation.
 */
export function calculateEstimate(workload: WorkloadInput): EstimateResult {
  const tier: IaaSTier = workload.iaasTier ?? 'medium';
  const tierSpec = RATE_CARD.IAAS_TIERS[tier];
  const stats = computeWorkloadStats(workload.hourlyTraffic);

  const storageCost = round2(workload.storageGb * RATE_CARD.STORAGE_PER_GB_MONTH);
  const dataTransferCost = round2(
    workload.dataTransferOutGb * RATE_CARD.DATA_TRANSFER_OUT_PER_GB
  );

  // Elasticity simulations (IaaS selected tier & PaaS)
  const elasticity = simulateElasticity(
    workload.hourlyTraffic,
    tierSpec.capacityRps,
    tierSpec.pricePerHour,
    tierSpec.label
  );
  const paasElasticity = simulateElasticity(
    workload.hourlyTraffic,
    RATE_CARD.PAAS.capacityRps,
    RATE_CARD.PAAS.pricePerHour,
    RATE_CARD.PAAS.label
  );

  // 1. On-demand IaaS (Elastic actual + Fixed peak reference)
  const onDemandIaas: CostBreakdownItem = {
    key: 'on_demand_iaas',
    label: `On-demand ${tierSpec.label}`,
    subtitle: 'Elastic hourly billing',
    computeCost: elasticity.elasticActualMonthlyComputeCost,
    fixedPeakComputeCost: elasticity.fixedMonthlyComputeCost,
    storageCost,
    dataTransferCost,
    totalCost: round2(
      elasticity.elasticActualMonthlyComputeCost + storageCost + dataTransferCost
    ),
    fixedPeakTotalCost: round2(
      elasticity.fixedMonthlyComputeCost + storageCost + dataTransferCost
    ),
    unitPriceDescription: `₹${tierSpec.pricePerHour}/hour per VM`,
    capacityDescription: `${tierSpec.capacityRps} req/s (${tierSpec.effectiveCapacityRps} req/s @ 70%)`,
    notes: [
      `Elastic billing sums actual active instances across 24 hours × 30 days (${elasticity.elasticActualDailyInstanceHours * 30} instance-hours/mo).`,
      `Fixed provisioning at peak (${elasticity.peakRequiredInstances} × 720h) would cost ₹${elasticity.fixedMonthlyComputeCost.toLocaleString('en-IN')} in compute.`,
    ],
    iaasDetails: {
      tier,
      hourlyRate: tierSpec.pricePerHour,
      instanceCapacity: tierSpec.capacityRps,
      effectiveCapacity: tierSpec.effectiveCapacityRps,
      peakInstances: elasticity.peakRequiredInstances,
      elasticActualInstanceHoursMonth: elasticity.elasticActualDailyInstanceHours * 30,
    },
  };

  // 2. Reserved IaaS (40% discount, billed for full 720 hours/month at peak capacity)
  const reservedCompute = round2(
    elasticity.peakRequiredInstances *
      SYSTEM_PARAMS.HOURS_PER_MONTH *
      tierSpec.pricePerHour *
      RATE_CARD.RESERVED_IAAS.multiplier
  );
  const reservedIaas: CostBreakdownItem = {
    key: 'reserved_iaas',
    label: `Reserved ${tierSpec.label}`,
    subtitle: '40% discount, 720h committed',
    computeCost: reservedCompute,
    fixedPeakComputeCost: reservedCompute,
    storageCost,
    dataTransferCost,
    totalCost: round2(reservedCompute + storageCost + dataTransferCost),
    fixedPeakTotalCost: round2(reservedCompute + storageCost + dataTransferCost),
    unitPriceDescription: `₹${round2(tierSpec.pricePerHour * RATE_CARD.RESERVED_IAAS.multiplier)}/hour (40% off ₹${tierSpec.pricePerHour})`,
    capacityDescription: `${elasticity.peakRequiredInstances} reserved VMs (${elasticity.peakRequiredInstances * tierSpec.capacityRps} req/s raw)`,
    notes: [
      `Charged for full 720 hours/month for ${elasticity.peakRequiredInstances} VM(s) sized to meet peak demand at 70% target utilization.`,
      'Zero SLA breach risk from scale-up delay because capacity is always warm.',
    ],
    iaasDetails: {
      tier,
      hourlyRate: round2(tierSpec.pricePerHour * RATE_CARD.RESERVED_IAAS.multiplier),
      instanceCapacity: tierSpec.capacityRps,
      effectiveCapacity: tierSpec.effectiveCapacityRps,
      peakInstances: elasticity.peakRequiredInstances,
      elasticActualInstanceHoursMonth:
        elasticity.peakRequiredInstances * SYSTEM_PARAMS.HOURS_PER_MONTH,
      reservedDiscountPct: RATE_CARD.RESERVED_IAAS.discountPct,
    },
  };

  // 3. PaaS (Managed runtime ₹6/hr, 150 req/s)
  const paas: CostBreakdownItem = {
    key: 'paas',
    label: 'PaaS',
    subtitle: 'Managed elastic instances',
    computeCost: paasElasticity.elasticActualMonthlyComputeCost,
    fixedPeakComputeCost: paasElasticity.fixedMonthlyComputeCost,
    storageCost,
    dataTransferCost,
    totalCost: round2(
      paasElasticity.elasticActualMonthlyComputeCost + storageCost + dataTransferCost
    ),
    fixedPeakTotalCost: round2(
      paasElasticity.fixedMonthlyComputeCost + storageCost + dataTransferCost
    ),
    unitPriceDescription: `₹${RATE_CARD.PAAS.pricePerHour}/hour per instance`,
    capacityDescription: `${RATE_CARD.PAAS.capacityRps} req/s (${RATE_CARD.PAAS.effectiveCapacityRps} req/s @ 70%)`,
    notes: [
      `Elastic PaaS consumes ${paasElasticity.elasticActualDailyInstanceHours * 30} instance-hours/month across 30 days.`,
      `Fixed peak provisioning (${paasElasticity.peakRequiredInstances} × 720h) would cost ₹${paasElasticity.fixedMonthlyComputeCost.toLocaleString('en-IN')} in compute.`,
    ],
    paasDetails: {
      hourlyRate: RATE_CARD.PAAS.pricePerHour,
      instanceCapacity: RATE_CARD.PAAS.capacityRps,
      effectiveCapacity: RATE_CARD.PAAS.effectiveCapacityRps,
      peakInstances: paasElasticity.peakRequiredInstances,
      elasticActualInstanceHoursMonth:
        paasElasticity.elasticActualDailyInstanceHours * 30,
    },
  };

  // 4. SaaS (₹150/user/month, Unlimited capacity)
  const saasCompute = round2(workload.users * RATE_CARD.SAAS.pricePerUserMonth);
  const saas: CostBreakdownItem = {
    key: 'saas',
    label: 'SaaS',
    subtitle: 'Per-user turnkey license',
    computeCost: saasCompute,
    fixedPeakComputeCost: saasCompute,
    storageCost,
    dataTransferCost,
    totalCost: round2(saasCompute + storageCost + dataTransferCost),
    fixedPeakTotalCost: round2(saasCompute + storageCost + dataTransferCost),
    unitPriceDescription: `₹${RATE_CARD.SAAS.pricePerUserMonth}/user/month`,
    capacityDescription: 'Unlimited capacity',
    notes: [
      `License cost: ${workload.users.toLocaleString('en-IN')} users × ₹150 = ₹${saasCompute.toLocaleString('en-IN')}/month.`,
      'Storage and egress are itemized identically for fair apples-to-apples comparison; many SaaS plans bundle starter quotas.',
    ],
    saasDetails: {
      pricePerUserMonth: RATE_CARD.SAAS.pricePerUserMonth,
      users: workload.users,
      licenseOnlyCost: saasCompute,
    },
  };

  // 5. On-premise (₹2,40,000 over 36 mo + ₹3,000/mo, 400 req/s per server)
  const serversNeeded = Math.max(
    1,
    Math.ceil(stats.peakRps / RATE_CARD.ON_PREMISE.capacityRps)
  );
  const upfrontCapexTotal = serversNeeded * RATE_CARD.ON_PREMISE.capexTotal;
  const monthlyCapexAmortized = round2(
    serversNeeded * RATE_CARD.ON_PREMISE.monthlyCapexAmortized
  );
  const monthlyOpex = round2(serversNeeded * RATE_CARD.ON_PREMISE.monthlyOpex);
  const onPremCompute = round2(monthlyCapexAmortized + monthlyOpex);
  const totalRawCap = serversNeeded * RATE_CARD.ON_PREMISE.capacityRps;
  const exceedsTargetUtil =
    stats.peakRps > totalRawCap * SYSTEM_PARAMS.TARGET_UTILIZATION;

  const onPremise: CostBreakdownItem = {
    key: 'on_premise',
    label: 'On-premise',
    subtitle: `${serversNeeded} dedicated server${serversNeeded > 1 ? 's' : ''}`,
    computeCost: onPremCompute,
    fixedPeakComputeCost: onPremCompute,
    storageCost,
    dataTransferCost,
    totalCost: round2(onPremCompute + storageCost + dataTransferCost),
    fixedPeakTotalCost: round2(onPremCompute + storageCost + dataTransferCost),
    unitPriceDescription: `₹2,40,000 / 36 mo + ₹3,000/mo per server`,
    capacityDescription: `${totalRawCap} req/s raw (${serversNeeded} × 400 req/s)`,
    notes: [
      `Amortized CapEx: ₹${monthlyCapexAmortized.toLocaleString('en-IN')}/mo + OpEx: ₹${monthlyOpex.toLocaleString('en-IN')}/mo.`,
      exceedsTargetUtil
        ? `Peak (${stats.peakRps} req/s) exceeds 70% target utilization (${round2(totalRawCap * 0.7)} req/s) of ${serversNeeded} server(s) — headroom is tight.`
        : `Peak (${stats.peakRps} req/s) stays comfortably within 70% target utilization (${round2(totalRawCap * 0.7)} req/s).`,
    ],
    onPremDetails: {
      serversNeeded,
      upfrontCapexTotal,
      monthlyCapexAmortized,
      monthlyOpex,
      rawCapacityPerServer: RATE_CARD.ON_PREMISE.capacityRps,
      totalRawCapacity: totalRawCap,
      exceedsTargetUtilization: exceedsTargetUtil,
    },
  };

  const costs: CostBreakdownItem[] = [
    onDemandIaas,
    reservedIaas,
    paas,
    saas,
    onPremise,
  ];

  const cheapestOption = costs.reduce((best, curr) =>
    curr.totalCost < best.totalCost ? curr : best
  );

  // Bonus: Mixed Reserved + On-Demand optimization
  const mixedOptimization = optimizeMixedIaas(
    elasticity,
    tier,
    storageCost,
    dataTransferCost
  );

  // Bonus: Break-even chart (On-premise vs Cloud)
  const breakEven = computeBreakEvenAnalysis(
    costs,
    mixedOptimization.optimalOption.totalMonthlyCost
  );

  // Transparent rule-based recommendation
  const recommendation = recommendCloudArchitecture(workload, stats, costs);

  const assumptions = [
    '1 billing month = 30 days × 24 hours = 720 hours.',
    'All hourly compute options (On-demand IaaS and PaaS) are calculated using the 24-hour elastic simulation (70% target utilization, min 1 instance, 1-hour scale-up delay, immediate scale-down) multiplied by 30 days. Fixed-peak totals are also reported for reference.',
    'Reserved IaaS applies a 40% discount and is billed for all 720 hours/month at peak required instance count.',
    'On-premise servers are sized by ceil(peak req/s ÷ 400), minimum 1 unit. Each unit costs ₹2,40,000 amortized over 36 months (₹6,666.67/mo) + ₹3,000/mo OpEx. Break-even analysis models cash-flow upfront CapEx vs recurring OpEx.',
    'Storage (₹2/GB/month) and Data transfer out (₹5/GB) are added identically across all five options for an apples-to-apples comparison.',
    'Simulation initializes hour 00:00 in steady state at required[0] instances; multi-hour upward ramps queue scale-up arrivals strictly by 1 hour.',
    'All prices strictly use the fictional ABES Cloud Rate Card — zero external cloud or AI APIs are used.',
  ];

  return {
    workload: {
      ...workload,
      iaasTier: tier,
      hourlyTraffic: workload.hourlyTraffic.map((v) => round2(Math.max(0, v))),
    },
    stats,
    costs,
    cheapestOption,
    elasticity,
    paasElasticity,
    mixedOptimization,
    breakEven,
    recommendation,
    assumptions,
    calculatedAt: new Date().toISOString(),
  };
}
