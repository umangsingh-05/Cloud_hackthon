import type { IaaSTier } from './types';

/**
 * ABES Cloud Hackathon 2026 (Problem 2)
 * Single source of truth for the fictional ABES Cloud Rate Card
 * and all simulation / system parameters.
 */
export const SYSTEM_PARAMS = {
  HOURS_PER_DAY: 24,
  DAYS_PER_MONTH: 30,
  HOURS_PER_MONTH: 720, // 30 days × 24 hours
  TARGET_UTILIZATION: 0.7, // 70% target utilisation
  MIN_INSTANCES: 1,
  SCALE_UP_DELAY_HOURS: 1,
  RESERVED_DISCOUNT: 0.4, // 40% discount on Reserved IaaS
  BREAK_EVEN_HORIZON_MONTHS: 48,
} as const;

export interface IaaSTierSpec {
  id: IaaSTier;
  label: string;
  pricePerHour: number; // ₹ per hour
  capacityRps: number; // raw requests per second
  effectiveCapacityRps: number; // at 70% target utilization
}

export const RATE_CARD = {
  IAAS_TIERS: {
    small: {
      id: 'small',
      label: 'IaaS Small',
      pricePerHour: 4,
      capacityRps: 100,
      effectiveCapacityRps: 100 * SYSTEM_PARAMS.TARGET_UTILIZATION,
    },
    medium: {
      id: 'medium',
      label: 'IaaS Medium',
      pricePerHour: 8,
      capacityRps: 200,
      effectiveCapacityRps: 200 * SYSTEM_PARAMS.TARGET_UTILIZATION,
    },
    large: {
      id: 'large',
      label: 'IaaS Large',
      pricePerHour: 16,
      capacityRps: 400,
      effectiveCapacityRps: 400 * SYSTEM_PARAMS.TARGET_UTILIZATION,
    },
  } satisfies Record<IaaSTier, IaaSTierSpec>,

  RESERVED_IAAS: {
    discountPct: 40,
    discountFraction: SYSTEM_PARAMS.RESERVED_DISCOUNT,
    multiplier: 1 - SYSTEM_PARAMS.RESERVED_DISCOUNT, // 0.60
    billedHoursPerMonth: SYSTEM_PARAMS.HOURS_PER_MONTH, // 720 hours
  },

  PAAS: {
    label: 'PaaS Instance',
    pricePerHour: 6, // ₹/hour
    capacityRps: 150, // req/s
    effectiveCapacityRps: 150 * SYSTEM_PARAMS.TARGET_UTILIZATION, // 105 req/s
  },

  SAAS: {
    label: 'SaaS',
    pricePerUserMonth: 150, // ₹/user/month
    capacityLabel: 'Unlimited',
  },

  ON_PREMISE: {
    label: 'On-premise',
    capexTotal: 240_000, // ₹2,40,000
    amortizationMonths: 36, // 36 months
    monthlyCapexAmortized: 240_000 / 36, // ₹6,666.67/month
    monthlyOpex: 3_000, // ₹3,000/month
    capacityRps: 400, // req/s per server unit
    effectiveCapacityRps: 400 * SYSTEM_PARAMS.TARGET_UTILIZATION,
  },

  STORAGE_PER_GB_MONTH: 2, // ₹2/GB/month
  DATA_TRANSFER_OUT_PER_GB: 5, // ₹5/GB
} as const;

export const RATE_CARD_TABLE_ROWS = [
  {
    option: 'IaaS Small',
    price: '₹4 / hour',
    capacity: '100 req/s (70 eff. @ 70%)',
    notes: 'Basic VM instance for light or granular scaling',
  },
  {
    option: 'IaaS Medium',
    price: '₹8 / hour',
    capacity: '200 req/s (140 eff. @ 70%)',
    notes: 'Balanced VM for steady startup workloads',
  },
  {
    option: 'IaaS Large',
    price: '₹16 / hour',
    capacity: '400 req/s (280 eff. @ 70%)',
    notes: 'High-throughput VM for heavy or bursty loads',
  },
  {
    option: 'Reserved IaaS',
    price: '40% discount',
    capacity: 'Same as chosen IaaS tier',
    notes: 'Committed and billed for all 720 hours / month',
  },
  {
    option: 'PaaS Instance',
    price: '₹6 / hour',
    capacity: '150 req/s (105 eff. @ 70%)',
    notes: 'Managed runtime with automated patching & scaling',
  },
  {
    option: 'SaaS',
    price: '₹150 / user / month',
    capacity: 'Unlimited',
    notes: 'Turnkey subscription billed per active user',
  },
  {
    option: 'On-premise',
    price: '₹2,40,000 / 36 mo + ₹3,000 / mo',
    capacity: '400 req/s per server',
    notes: '₹6,666.67 amortized CapEx + ₹3,000 OpEx per unit',
  },
  {
    option: 'Storage',
    price: '₹2 / GB / month',
    capacity: 'Scalable',
    notes: 'Persistent block / object storage across options',
  },
  {
    option: 'Data transfer out',
    price: '₹5 / GB',
    capacity: 'Metered',
    notes: 'Outbound egress bandwidth billed monthly',
  },
] as const;

export const RULE_THRESHOLDS = {
  SAAS_MAX_USERS: 150,
  SAAS_SMALL_TEAM_USERS: 30,
  SAAS_COST_PREMIUM_FACTOR: 1.1, // SaaS within 10% of cheapest non-SaaS option
  SAAS_SMALL_TEAM_MAX_MONTHLY: 5000, // Turnkey SaaS preferred when total <= ₹5,000/mo for small teams
  IAAS_HEAVY_PEAK_RPS: 350,
  IAAS_HEAVY_STORAGE_GB: 1000,
  IAAS_HEAVY_EGRESS_GB: 1000,
  PRIVATE_MAX_PEAK_RPS: 400, // fits single 400 req/s on-prem unit
  BURSTY_PEAK_TO_AVG_RATIO: 3.0,
  COMMUNITY_MIN_USERS: 50,
  COMMUNITY_MAX_PEAK_RPS: 250,
  HYBRID_PUBLIC_MIN_PEAK_RPS: 300,
  HYBRID_PUBLIC_MIN_EGRESS_GB: 2000,
} as const;
