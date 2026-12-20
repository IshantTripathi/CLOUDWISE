import { z } from 'zod';
import { VmSizeKey, WorkloadType } from '@/config/cloudwise.config';

export const vmSizeSchema = z.enum(['small', 'medium', 'large']) as z.ZodType<VmSizeKey>;

export const workloadTypeSchema = z.enum([
  'custom_web_app',
  'erp_portal',
  'delivery_realtime',
  'ready_made_saas',
  'campus_research',
  'high_security_system',
]) as z.ZodType<WorkloadType>;

export const workloadInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Application name must be at least 2 characters.')
      .max(100, 'Application name cannot exceed 100 characters.'),
    description: z.string().trim().max(500, 'Description cannot exceed 500 characters.').optional(),
    users: z.coerce
      .number({ invalid_type_error: 'Number of users must be a valid number.' })
      .int('Number of users must be a whole number.')
      .min(1, 'Number of users must be at least 1.')
      .max(1_000_000, 'Number of users cannot exceed 1,000,000.'),
    avgRps: z.coerce
      .number({ invalid_type_error: 'Average req/s must be a valid number.' })
      .min(0, 'Average req/s cannot be negative.')
      .max(100_000, 'Average req/s cannot exceed 100,000.')
      .optional(),
    storageGb: z.coerce
      .number({ invalid_type_error: 'Storage (GB) must be a valid number.' })
      .min(0, 'Storage cannot be negative.')
      .max(1_000_000, 'Storage cannot exceed 1,000,000 GB.'),
    dataTransferOutGb: z.coerce
      .number({ invalid_type_error: 'Monthly data transfer out (GB) must be a valid number.' })
      .min(0, 'Data transfer out cannot be negative.')
      .max(1_000_000, 'Data transfer out cannot exceed 1,000,000 GB.'),
    needsOsControl: z.boolean(),
    dataOnCampus: z.boolean(),
    workloadType: workloadTypeSchema.default('custom_web_app'),
    preferredVmSize: vmSizeSchema.default('medium'),
    hourlyTraffic: z
      .array(
        z.coerce
          .number({ invalid_type_error: 'Each hourly traffic value must be a number.' })
          .min(0, 'Hourly traffic (req/s) cannot be negative.')
          .max(100_000, 'Hourly traffic cannot exceed 100,000 req/s.')
      )
      .length(24, 'Traffic curve must contain exactly 24 hourly values (hour 0 to hour 23).'),
  })
  .transform((data) => {
    const sum = data.hourlyTraffic.reduce((acc, v) => acc + v, 0);
    const computedAvg = Math.round((sum / 24) * 100) / 100;
    return {
      ...data,
      avgRps: data.avgRps !== undefined && data.avgRps > 0 ? data.avgRps : computedAvg,
    };
  });

export const scenarioUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Scenario name must be at least 2 characters.')
    .max(100, 'Scenario name cannot exceed 100 characters.')
    .optional(),
  description: z.string().trim().max(500).optional(),
  workload: workloadInputSchema.optional(),
});

export const uuidSchema = z.string().uuid('Invalid scenario ID format.');
