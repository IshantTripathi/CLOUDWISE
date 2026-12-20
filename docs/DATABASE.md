# CloudWise PostgreSQL Database Schema Documentation

The schema is defined in `db/schema.sql` and automatically initialized by `src/lib/db.ts` on first request.

## Entity Relationship Overview
`scenarios` (1) ──┬── (1) `workload_inputs` (`ON DELETE CASCADE`)
                  ├── (1) `cost_estimates` (`ON DELETE CASCADE`)
                  └── (1) `simulation_results` (`ON DELETE CASCADE`)

## Tables

1. **`scenarios`**
   - `id` (`UUID`, PK): Shareable identifier used in `/scenario/[id]`
   - `name` (`VARCHAR(120)`): Workload/scenario display name
   - `description` (`TEXT`): Optional summary
   - `created_at`, `updated_at` (`TIMESTAMPTZ`): Audit timestamps

2. **`workload_inputs`**
   - `id` (`UUID`, PK), `scenario_id` (`UUID`, UNIQUE FK → `scenarios.id`)
   - `users` (`INTEGER`, CHECK >= 1), `avg_rps`, `peak_rps`, `storage_gb`, `data_transfer_out_gb` (`NUMERIC`)
   - `needs_os_control`, `data_on_campus` (`BOOLEAN`)
   - `workload_type` (`VARCHAR(40)`), `preferred_vm_size` (`VARCHAR(16)`)
   - `hourly_traffic` (`JSONB`): 24-element numeric array

3. **`cost_estimates`**
   - `id` (`UUID`, PK), `scenario_id` (`UUID`, UNIQUE FK → `scenarios.id`)
   - `recommended_service_model`, `recommended_deployment_model`, `cheapest_option`, `cheapest_monthly_cost`
   - `recommendation_json` (`JSONB`), `cost_comparison_json` (`JSONB`)

4. **`simulation_results`**
   - `id` (`UUID`, PK), `scenario_id` (`UUID`, UNIQUE FK → `scenarios.id`)
   - `vm_size`, `peak_required_instances`, `sla_breach_hours`, `over_provisioning_waste_pct`, `monthly_money_saved`
   - `simulation_json` (`JSONB`)
