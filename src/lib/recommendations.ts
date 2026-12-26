import { RULE_THRESHOLDS } from './config';
import type {
  CostBreakdownItem,
  DeploymentModel,
  RecommendationResult,
  RuleEvaluation,
  ServiceModel,
  WorkloadInput,
  WorkloadSummaryStats,
} from './types';

/**
 * Transparent, deterministic rule-based recommendation engine.
 * Evaluates EVERY rule in priority order and returns the complete trace
 * so both the Recommendations page and "How We Decide" share a single source of truth.
 */
export function recommendCloudArchitecture(
  workload: WorkloadInput,
  stats: WorkloadSummaryStats,
  costs: CostBreakdownItem[]
): RecommendationResult {
  const onDemandIaas = costs.find((c) => c.key === 'on_demand_iaas')!;
  const reservedIaas = costs.find((c) => c.key === 'reserved_iaas')!;
  const paas = costs.find((c) => c.key === 'paas')!;
  const saas = costs.find((c) => c.key === 'saas')!;
  const bestIaas =
    reservedIaas.totalCost < onDemandIaas.totalCost ? reservedIaas : onDemandIaas;
  const bestNonSaas = Math.min(bestIaas.totalCost, paas.totalCost);

  const isHeavyIaasLoad =
    stats.peakRps >= RULE_THRESHOLDS.IAAS_HEAVY_PEAK_RPS &&
    (workload.dataTransferOutGb >= RULE_THRESHOLDS.IAAS_HEAVY_EGRESS_GB ||
      workload.storageGb >= RULE_THRESHOLDS.IAAS_HEAVY_STORAGE_GB);

  const isSmallTeamSaas =
    workload.users <= RULE_THRESHOLDS.SAAS_SMALL_TEAM_USERS &&
    saas.totalCost <= RULE_THRESHOLDS.SAAS_SMALL_TEAM_MAX_MONTHLY;

  const isSaasFit =
    !workload.needsOsControl &&
    !workload.keepDataOnCampus &&
    ((workload.users <= RULE_THRESHOLDS.SAAS_MAX_USERS &&
      saas.totalCost <= bestNonSaas * RULE_THRESHOLDS.SAAS_COST_PREMIUM_FACTOR) ||
      isSmallTeamSaas);

  // --- Service Model Rules (Priority Order) ---
  const serviceRules: Array<Omit<RuleEvaluation, 'selected'>> = [
    {
      id: 'R-S1',
      category: 'service',
      priority: 1,
      title: 'Full OS-Level Control Required',
      condition: 'needsOsControl == true',
      outcome: 'IaaS',
      matched: workload.needsOsControl,
      explanation: workload.needsOsControl
        ? 'You requested OS-level control. Only IaaS exposes root access, custom kernels, system daemons, and fine-tuned networking.'
        : 'No OS-level control requested, so managed platforms remain eligible.',
    },
    {
      id: 'R-S2',
      category: 'service',
      priority: 2,
      title: 'On-Campus Data Residency Infrastructure',
      condition: 'keepDataOnCampus == true',
      outcome: 'IaaS',
      matched: workload.keepDataOnCampus,
      explanation: workload.keepDataOnCampus
        ? 'Data must remain on campus. Self-hosted virtualized infrastructure (IaaS model) preserves full data sovereignty instead of multi-tenant public SaaS/PaaS.'
        : 'Data is not restricted to campus premises.',
    },
    {
      id: 'R-S3',
      category: 'service',
      priority: 3,
      title: 'Cost-Competitive Turnkey SaaS',
      condition: `(users ≤ ${RULE_THRESHOLDS.SAAS_MAX_USERS} AND SaaS ≤ 110% of best IaaS/PaaS) OR (users ≤ ${RULE_THRESHOLDS.SAAS_SMALL_TEAM_USERS} AND SaaS ≤ ₹${RULE_THRESHOLDS.SAAS_SMALL_TEAM_MAX_MONTHLY.toLocaleString('en-IN')}/mo)`,
      outcome: 'SaaS',
      matched: isSaasFit,
      explanation: isSaasFit
        ? `With ${workload.users} users, turnkey SaaS (₹${Math.round(saas.totalCost).toLocaleString('en-IN')}/mo) avoids server/DevOps overhead at an affordable cost compared to managing infrastructure (₹${Math.round(bestNonSaas).toLocaleString('en-IN')}/mo).`
        : `SaaS (₹${Math.round(saas.totalCost).toLocaleString('en-IN')}/mo) exceeds small-team turnkey thresholds relative to the cheapest IaaS/PaaS option (₹${Math.round(bestNonSaas).toLocaleString('en-IN')}/mo).`,
    },
    {
      id: 'R-S4',
      category: 'service',
      priority: 4,
      title: 'High-Throughput & Bandwidth Optimization',
      condition: `peakRps ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_PEAK_RPS} AND (storage ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_STORAGE_GB} GB OR egress ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_EGRESS_GB} GB)`,
      outcome: 'IaaS',
      matched: isHeavyIaasLoad,
      explanation: isHeavyIaasLoad
        ? `Heavy traffic (${stats.peakRps} req/s peak) with large storage/egress (${workload.storageGb} GB / ${workload.dataTransferOutGb} GB) benefits from IaaS Reserved + On-Demand optimization and VM sizing flexibility.`
        : `Workload (${stats.peakRps} req/s peak, ${workload.storageGb} GB storage, ${workload.dataTransferOutGb} GB egress) does not exceed the heavy IaaS throughput threshold.`,
    },
    {
      id: 'R-S5',
      category: 'service',
      priority: 5,
      title: 'Default Managed Application Runtime',
      condition: 'Fallback when no stricter rule matches',
      outcome: 'PaaS',
      matched: true,
      explanation:
        'Without OS-control or campus-residency mandates, PaaS delivers the fastest startup velocity with managed scaling, patching, and zero server administration.',
    },
  ];

  // Pick first matching service rule
  let winningService = serviceRules.find((r) => r.matched)!;
  const finalizedServiceRules: RuleEvaluation[] = serviceRules.map((r) => ({
    ...r,
    selected: r.id === winningService.id,
  }));

  // --- Deployment Model Rules (Priority Order) ---
  const isBursty = stats.peakToAvgRatio >= RULE_THRESHOLDS.BURSTY_PEAK_TO_AVG_RATIO;
  const isPrivateOnPrem =
    workload.keepDataOnCampus &&
    stats.peakRps <= RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS &&
    !isBursty;
  const isHybridOnPrem =
    workload.keepDataOnCampus &&
    (stats.peakRps > RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS || isBursty);
  const isCommunityAcademic =
    !workload.keepDataOnCampus &&
    workload.applicationType.toLowerCase().includes('college') &&
    workload.users >= RULE_THRESHOLDS.COMMUNITY_MIN_USERS &&
    stats.peakRps <= RULE_THRESHOLDS.COMMUNITY_MAX_PEAK_RPS;
  const isHybridPublicBurst =
    !workload.keepDataOnCampus &&
    workload.needsOsControl &&
    stats.peakRps >= RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_PEAK_RPS &&
    workload.dataTransferOutGb >= RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_EGRESS_GB;

  const deploymentRules: Array<Omit<RuleEvaluation, 'selected'>> = [
    {
      id: 'R-D1',
      category: 'deployment',
      priority: 1,
      title: 'Dedicated On-Campus Private Cloud',
      condition: `keepDataOnCampus == true AND peakRps ≤ ${RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS} AND peak/avg < ${RULE_THRESHOLDS.BURSTY_PEAK_TO_AVG_RATIO}`,
      outcome: 'Private',
      matched: isPrivateOnPrem,
      explanation: isPrivateOnPrem
        ? `Sensitive data must remain on campus, and peak load (${stats.peakRps} req/s, ${stats.peakToAvgRatio}x ratio) fits cleanly within one 400 req/s on-premise server without severe idle waste.`
        : 'Not eligible for pure single-tier Private cloud (either off-campus allowed, peak > 400 req/s, or traffic is too bursty).',
    },
    {
      id: 'R-D2',
      category: 'deployment',
      priority: 2,
      title: 'On-Campus Core + Public Burst',
      condition: `keepDataOnCampus == true AND (peakRps > ${RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS} OR peak/avg ≥ ${RULE_THRESHOLDS.BURSTY_PEAK_TO_AVG_RATIO})`,
      outcome: 'Hybrid',
      matched: isHybridOnPrem,
      explanation: isHybridOnPrem
        ? `Core data stays on campus for compliance while spikes (${stats.peakRps} req/s peak, ${stats.peakToAvgRatio}x ratio) burst elastically to public cloud compute.`
        : 'Does not trigger on-campus burst hybrid rule.',
    },
    {
      id: 'R-D3',
      category: 'deployment',
      priority: 3,
      title: 'Shared Academic Consortium Cloud',
      condition: `keepDataOnCampus == false AND app is College/Academic AND users ≥ ${RULE_THRESHOLDS.COMMUNITY_MIN_USERS} AND peakRps ≤ ${RULE_THRESHOLDS.COMMUNITY_MAX_PEAK_RPS}`,
      outcome: 'Community',
      matched: isCommunityAcademic,
      explanation: isCommunityAcademic
        ? `Academic ERP workloads without strict single-campus isolation fit a shared Community cloud across partner institutions for better compliance and shared costs.`
        : 'Workload is not an off-campus mid-sized academic ERP.',
    },
    {
      id: 'R-D4',
      category: 'deployment',
      priority: 4,
      title: 'Dedicated Baseline + Elastic Public Edge',
      condition: `keepDataOnCampus == false AND needsOsControl == true AND peakRps ≥ ${RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_PEAK_RPS} AND egress ≥ ${RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_EGRESS_GB} GB`,
      outcome: 'Hybrid',
      matched: isHybridPublicBurst,
      explanation: isHybridPublicBurst
        ? `High-scale workload (${stats.peakRps} req/s, ${workload.dataTransferOutGb} GB egress) requiring OS control benefits from a Hybrid setup: predictable reserved/private core with elastic public cloud bursting during peaks.`
        : 'Does not cross the large-scale OS-controlled hybrid threshold.',
    },
    {
      id: 'R-D5',
      category: 'deployment',
      priority: 5,
      title: 'Default Elastic Public Cloud',
      condition: 'keepDataOnCampus == false (fallback)',
      outcome: 'Public',
      matched: true,
      explanation:
        'Public cloud offers instant elasticity, zero upfront CapEx, and pay-as-you-go billing ideal for startups without campus data-residency mandates.',
    },
  ];

  const winningDeployment = deploymentRules.find((r) => r.matched)!;
  const finalizedDeploymentRules: RuleEvaluation[] = deploymentRules.map((r) => ({
    ...r,
    selected: r.id === winningDeployment.id,
  }));

  const serviceModel = winningService.outcome as ServiceModel;
  const deploymentModel = winningDeployment.outcome as DeploymentModel;

  const keyFactors: string[] = [
    `Peak traffic: ${stats.peakRps} req/s at ${String(stats.peakHour).padStart(2, '0')}:00 (${stats.peakToAvgRatio}× average load)`,
    `OS-level control: ${workload.needsOsControl ? 'Required (favors IaaS)' : 'Not required'}`,
    `Data residency: ${workload.keepDataOnCampus ? 'Must remain on campus' : 'Cloud regions allowed'}`,
    `User scale: ${workload.users.toLocaleString('en-IN')} users (SaaS license = ₹${Math.round(saas.totalCost).toLocaleString('en-IN')}/mo total)`,
    `Data footprint: ${workload.storageGb.toLocaleString('en-IN')} GB storage · ${workload.dataTransferOutGb.toLocaleString('en-IN')} GB egress/mo`,
  ];

  const tradeOffs: string[] = [];
  if (serviceModel === 'IaaS') {
    tradeOffs.push(
      'Higher operational effort (OS patching, scaling rules, security updates) compared to PaaS or SaaS.'
    );
    tradeOffs.push(
      'Maximum flexibility and cost control via Reserved + On-Demand capacity mixing.'
    );
  } else if (serviceModel === 'PaaS') {
    tradeOffs.push(
      'Less low-level OS control and potential minor runtime lock-in, traded for rapid deployment and lower DevOps overhead.'
    );
  } else {
    tradeOffs.push(
      'Lowest operational effort and predictable per-user pricing, though cost scales linearly with user count and customization is limited.'
    );
  }

  if (deploymentModel === 'Private') {
    tradeOffs.push(
      'Strongest physical data control and compliance, but requires ₹2,40,000+ upfront CapEx per 400 req/s server and lacks instant burst elasticity.'
    );
  } else if (deploymentModel === 'Hybrid') {
    tradeOffs.push(
      'Balances compliance/baseline predictability with elastic burst capacity, at the cost of managing cross-environment networking.'
    );
  } else if (deploymentModel === 'Community') {
    tradeOffs.push(
      'Lower shared governance cost across peer institutions, though customized SLAs may be narrower than dedicated Private hardware.'
    );
  } else {
    tradeOffs.push(
      'Zero upfront hardware cost and instant elasticity, while ongoing egress (₹5/GB) must be monitored at high scale.'
    );
  }

  return {
    serviceModel,
    deploymentModel,
    serviceRationale: winningService.explanation,
    deploymentRationale: winningDeployment.explanation,
    winningServiceRuleId: winningService.id,
    winningDeploymentRuleId: winningDeployment.id,
    keyFactors,
    tradeOffs,
    evaluatedRules: [...finalizedServiceRules, ...finalizedDeploymentRules],
  };
}
