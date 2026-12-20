-- CloudWise PostgreSQL Schema (Compatible with Neon Free Tier & Local PostgreSQL 15+)
-- 4 Normalized Tables: scenarios, workload_inputs, cost_estimates, simulation_results

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workload_inputs (
  id UUID PRIMARY KEY,
  scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
  users INTEGER NOT NULL CHECK (users >= 1),
  avg_rps NUMERIC(10, 2) NOT NULL CHECK (avg_rps >= 0),
  peak_rps NUMERIC(10, 2) NOT NULL CHECK (peak_rps >= 0),
  storage_gb NUMERIC(12, 2) NOT NULL CHECK (storage_gb >= 0),
  data_transfer_out_gb NUMERIC(12, 2) NOT NULL CHECK (data_transfer_out_gb >= 0),
  needs_os_control BOOLEAN NOT NULL DEFAULT FALSE,
  data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
  workload_type VARCHAR(40) NOT NULL DEFAULT 'custom_web_app',
  preferred_vm_size VARCHAR(16) NOT NULL DEFAULT 'medium',
  hourly_traffic JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cost_estimates (
  id UUID PRIMARY KEY,
  scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
  recommended_service_model VARCHAR(16) NOT NULL,
  recommended_deployment_model VARCHAR(32) NOT NULL,
  cheapest_option VARCHAR(80) NOT NULL,
  cheapest_monthly_cost NUMERIC(14, 2) NOT NULL,
  recommendation_json JSONB NOT NULL,
  cost_comparison_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS simulation_results (
  id UUID PRIMARY KEY,
  scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
  vm_size VARCHAR(16) NOT NULL,
  peak_required_instances INTEGER NOT NULL,
  sla_breach_hours INTEGER NOT NULL,
  over_provisioning_waste_pct NUMERIC(6, 2) NOT NULL,
  monthly_money_saved NUMERIC(14, 2) NOT NULL,
  simulation_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at ON scenarios (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cost_estimates_cheapest ON cost_estimates (cheapest_monthly_cost);
