import { neon } from '@neondatabase/serverless';
import type { EstimateResult, SavedScenarioRecord, WorkloadInput } from './types';

export class DatabaseNotConfiguredError extends Error {
  code = 'DB_NOT_CONFIGURED';
  constructor() {
    super(
      'DATABASE_URL is not configured. Add your Neon PostgreSQL connection string in .env.local (or Vercel project environment variables) to enable persistent scenario storage.'
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes('USER:PASSWORD@HOST'));
}

function getSql() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  return neon(process.env.DATABASE_URL!.trim());
}

/**
 * Normalize numeric/JSONB columns returned from PostgreSQL drivers.
 */
function normalizeScenarioRow(row: Record<string, unknown>): SavedScenarioRecord {
  const hourlyTraffic =
    typeof row.hourly_traffic === 'string'
      ? (JSON.parse(row.hourly_traffic) as number[])
      : (row.hourly_traffic as number[]);
  const calculationResult =
    typeof row.calculation_result === 'string'
      ? (JSON.parse(row.calculation_result) as EstimateResult)
      : (row.calculation_result as EstimateResult);

  return {
    id: String(row.id),
    name: String(row.name),
    description: row.description == null ? null : String(row.description),
    application_type: String(row.application_type),
    users: Number(row.users),
    hourly_traffic: Array.isArray(hourlyTraffic) ? hourlyTraffic.map(Number) : [],
    storage_gb: Number(row.storage_gb),
    data_transfer_out_gb: Number(row.data_transfer_out_gb),
    needs_os_control: Boolean(row.needs_os_control),
    keep_data_on_campus: Boolean(row.keep_data_on_campus),
    iaas_tier: row.iaas_tier as SavedScenarioRecord['iaas_tier'],
    recommended_service_model:
      row.recommended_service_model as SavedScenarioRecord['recommended_service_model'],
    recommended_deployment_model:
      row.recommended_deployment_model as SavedScenarioRecord['recommended_deployment_model'],
    estimated_monthly_best_cost: Number(row.estimated_monthly_best_cost),
    calculation_result: calculationResult,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updated_at:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function pingDatabase(): Promise<{
  connected: boolean;
  configured: boolean;
  error?: string;
}> {
  if (!isDatabaseConfigured()) {
    return {
      connected: false,
      configured: false,
      error: 'DATABASE_URL not configured',
    };
  }
  try {
    const sql = getSql();
    await sql`SELECT 1 AS ok`;
    return { connected: true, configured: true };
  } catch (err) {
    return {
      connected: false,
      configured: true,
      error: err instanceof Error ? err.message : 'Database ping failed',
    };
  }
}

export async function listScenarios(): Promise<SavedScenarioRecord[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      name,
      description,
      application_type,
      users,
      hourly_traffic,
      storage_gb,
      data_transfer_out_gb,
      needs_os_control,
      keep_data_on_campus,
      iaas_tier,
      recommended_service_model,
      recommended_deployment_model,
      estimated_monthly_best_cost,
      calculation_result,
      created_at,
      updated_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100
  `;
  return (rows as Record<string, unknown>[]).map(normalizeScenarioRow);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      name,
      description,
      application_type,
      users,
      hourly_traffic,
      storage_gb,
      data_transfer_out_gb,
      needs_os_control,
      keep_data_on_campus,
      iaas_tier,
      recommended_service_model,
      recommended_deployment_model,
      estimated_monthly_best_cost,
      calculation_result,
      created_at,
      updated_at
    FROM scenarios
    WHERE id = ${id}::uuid
    LIMIT 1
  `;
  if (!rows.length) return null;
  return normalizeScenarioRow(rows[0] as Record<string, unknown>);
}

export async function createScenario(
  id: string,
  workload: WorkloadInput & { name: string },
  estimate: EstimateResult
): Promise<SavedScenarioRecord> {
  const sql = getSql();
  const hourlyTrafficJson = JSON.stringify(estimate.workload.hourlyTraffic);
  const calculationJson = JSON.stringify(estimate);

  const rows = await sql`
    INSERT INTO scenarios (
      id,
      name,
      description,
      application_type,
      users,
      hourly_traffic,
      storage_gb,
      data_transfer_out_gb,
      needs_os_control,
      keep_data_on_campus,
      iaas_tier,
      recommended_service_model,
      recommended_deployment_model,
      estimated_monthly_best_cost,
      calculation_result
    ) VALUES (
      ${id}::uuid,
      ${workload.name},
      ${workload.description ?? null},
      ${workload.applicationType},
      ${workload.users},
      ${hourlyTrafficJson}::jsonb,
      ${workload.storageGb},
      ${workload.dataTransferOutGb},
      ${workload.needsOsControl},
      ${workload.keepDataOnCampus},
      ${workload.iaasTier},
      ${estimate.recommendation.serviceModel},
      ${estimate.recommendation.deploymentModel},
      ${estimate.cheapestOption.totalCost},
      ${calculationJson}::jsonb
    )
    RETURNING
      id,
      name,
      description,
      application_type,
      users,
      hourly_traffic,
      storage_gb,
      data_transfer_out_gb,
      needs_os_control,
      keep_data_on_campus,
      iaas_tier,
      recommended_service_model,
      recommended_deployment_model,
      estimated_monthly_best_cost,
      calculation_result,
      created_at,
      updated_at
  `;

  return normalizeScenarioRow(rows[0] as Record<string, unknown>);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}::uuid
    RETURNING id
  `;
  return rows.length > 0;
}
