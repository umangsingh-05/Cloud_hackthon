export type IaaSTier = 'small' | 'medium' | 'large';
export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel = 'Public' | 'Private' | 'Hybrid' | 'Community';
export type CostOptionKey =
  | 'on_demand_iaas'
  | 'reserved_iaas'
  | 'paas'
  | 'saas'
  | 'on_premise';

export type ApplicationType =
  | 'College ERP'
  | 'Food Delivery'
  | 'E-commerce'
  | 'Video Streaming'
  | 'Custom';

export interface WorkloadInput {
  name?: string;
  description?: string;
  applicationType: string;
  users: number;
  /** 24 hourly request-per-second (req/s) values, index 0 = 00:00 .. index 23 = 23:00 */
  hourlyTraffic: number[];
  storageGb: number;
  dataTransferOutGb: number;
  needsOsControl: boolean;
  keepDataOnCampus: boolean;
  iaasTier: IaaSTier;
}

export interface WorkloadSummaryStats {
  peakRps: number;
  peakHour: number;
  minRps: number;
  avgRps: number;
  totalDailyRequests: number;
  peakToAvgRatio: number;
  effectiveUtilizationTargetPct: number;
}

export interface CostBreakdownItem {
  key: CostOptionKey;
  label: string;
  subtitle: string;
  computeCost: number;
  fixedPeakComputeCost: number;
  storageCost: number;
  dataTransferCost: number;
  totalCost: number;
  fixedPeakTotalCost: number;
  unitPriceDescription: string;
  capacityDescription: string;
  notes: string[];
  onPremDetails?: {
    serversNeeded: number;
    upfrontCapexTotal: number;
    monthlyCapexAmortized: number;
    monthlyOpex: number;
    rawCapacityPerServer: number;
    totalRawCapacity: number;
    exceedsTargetUtilization: boolean;
  };
  iaasDetails?: {
    tier: IaaSTier;
    hourlyRate: number;
    instanceCapacity: number;
    effectiveCapacity: number;
    peakInstances: number;
    elasticActualInstanceHoursMonth: number;
    reservedDiscountPct?: number;
  };
  paasDetails?: {
    hourlyRate: number;
    instanceCapacity: number;
    effectiveCapacity: number;
    peakInstances: number;
    elasticActualInstanceHoursMonth: number;
  };
  saasDetails?: {
    pricePerUserMonth: number;
    users: number;
    licenseOnlyCost: number;
  };
}

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  trafficRps: number;
  requiredInstances: number;
  actualInstances: number;
  fixedPeakInstances: number;
  pendingScaleUpTo: number;
  effectiveCapacityAvailable: number;
  rawCapacityAvailable: number;
  utilizationPct: number;
  isSlaBreach: boolean;
  isHardCapacityBreach: boolean;
  shortfallInstances: number;
  hourlyCostElastic: number;
  hourlyCostFixed: number;
}

export interface ElasticitySimulationResult {
  engineLabel: string;
  instanceCapacityRps: number;
  effectiveCapacityRps: number;
  hourlyRate: number;
  targetUtilization: number;
  minInstances: number;
  scaleUpDelayHours: number;
  peakRequiredInstances: number;
  hours: ElasticityHourPoint[];
  fixedDailyInstanceHours: number;
  elasticIdealDailyInstanceHours: number;
  elasticActualDailyInstanceHours: number;
  fixedMonthlyComputeCost: number;
  elasticIdealMonthlyComputeCost: number;
  elasticActualMonthlyComputeCost: number;
  overProvisioningWastePct: number;
  moneySavedMonthly: number;
  savingsPct: number;
  slaBreachCount: number;
  hardBreachCount: number;
  slaBreachHours: ElasticityHourPoint[];
}

export interface MixedOptimizationOption {
  reservedCount: number;
  reservedMonthlyCost: number;
  onDemandInstanceHoursMonth: number;
  onDemandMonthlyCost: number;
  totalComputeCost: number;
  totalMonthlyCost: number;
}

export interface MixedOptimizationResult {
  tier: IaaSTier;
  hourlyRate: number;
  reservedHourlyRate: number;
  optimalReservedCount: number;
  peakInstances: number;
  optimalOption: MixedOptimizationOption;
  allOnDemandComputeCost: number;
  allReservedComputeCost: number;
  savingsVsAllOnDemand: number;
  savingsVsAllReserved: number;
  savingsVsBestSinglePct: number;
  sweep: MixedOptimizationOption[];
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  bestCloudCumulative: number;
  onDemandIaasCumulative: number;
  reservedIaasCumulative: number;
  paasCumulative: number;
  saasCumulative: number;
  mixedIaasCumulative: number;
}

export interface BreakEvenResult {
  horizonMonths: number;
  onPremUpfrontCapex: number;
  onPremRecurringMonthly: number;
  bestCloudOptionKey: CostOptionKey;
  bestCloudOptionLabel: string;
  bestCloudMonthly: number;
  breakEvenMonthBestCloud: number | null;
  breakEvenMonthOnDemandIaas: number | null;
  breakEvenMonthReservedIaas: number | null;
  breakEvenMonthPaas: number | null;
  breakEvenMonthSaas: number | null;
  breakEvenMonthMixedIaas: number | null;
  points: BreakEvenPoint[];
}

export interface RuleEvaluation {
  id: string;
  category: 'service' | 'deployment';
  title: string;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  matched: boolean;
  selected: boolean;
  priority: number;
  explanation: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceRationale: string;
  deploymentRationale: string;
  winningServiceRuleId: string;
  winningDeploymentRuleId: string;
  keyFactors: string[];
  tradeOffs: string[];
  evaluatedRules: RuleEvaluation[];
}

export interface EstimateResult {
  workload: WorkloadInput;
  stats: WorkloadSummaryStats;
  costs: CostBreakdownItem[];
  cheapestOption: CostBreakdownItem;
  elasticity: ElasticitySimulationResult;
  paasElasticity: ElasticitySimulationResult;
  mixedOptimization: MixedOptimizationResult;
  breakEven: BreakEvenResult;
  recommendation: RecommendationResult;
  assumptions: string[];
  calculatedAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  description: string | null;
  application_type: string;
  users: number;
  hourly_traffic: number[];
  storage_gb: number;
  data_transfer_out_gb: number;
  needs_os_control: boolean;
  keep_data_on_campus: boolean;
  iaas_tier: IaaSTier;
  recommended_service_model: ServiceModel;
  recommended_deployment_model: DeploymentModel;
  estimated_monthly_best_cost: number;
  calculation_result: EstimateResult;
  created_at: string;
  updated_at: string;
}

export interface WorkloadTemplate {
  id: string;
  name: ApplicationType;
  tagline: string;
  description: string;
  color: string;
  workload: WorkloadInput;
}
