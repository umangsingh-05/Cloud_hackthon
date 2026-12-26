-- CloudWise PostgreSQL Schema (Neon Free / PostgreSQL 13+)
-- ABES Cloud Hackathon 2026 - Problem 2

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  description TEXT,
  application_type VARCHAR(60) NOT NULL,
  users INTEGER NOT NULL CHECK (users >= 1),
  hourly_traffic JSONB NOT NULL,
  storage_gb NUMERIC(12, 2) NOT NULL CHECK (storage_gb >= 0),
  data_transfer_out_gb NUMERIC(12, 2) NOT NULL CHECK (data_transfer_out_gb >= 0),
  needs_os_control BOOLEAN NOT NULL DEFAULT FALSE,
  keep_data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
  iaas_tier VARCHAR(16) NOT NULL DEFAULT 'medium' CHECK (iaas_tier IN ('small', 'medium', 'large')),
  recommended_service_model VARCHAR(16) NOT NULL CHECK (recommended_service_model IN ('IaaS', 'PaaS', 'SaaS')),
  recommended_deployment_model VARCHAR(16) NOT NULL CHECK (recommended_deployment_model IN ('Public', 'Private', 'Hybrid', 'Community')),
  estimated_monthly_best_cost NUMERIC(14, 2) NOT NULL,
  calculation_result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scenarios_app_type ON scenarios (application_type);
