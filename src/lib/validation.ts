import { z } from 'zod';

export const iaasTierSchema = z.enum(['small', 'medium', 'large']);

export const workloadInputSchema = z.object({
  name: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  applicationType: z.string().trim().min(1, 'Application type is required').max(60),
  users: z.coerce
    .number()
    .int('Users must be a whole number')
    .min(1, 'Users must be at least 1')
    .max(10_000_000, 'Users cannot exceed 10,000,000'),
  hourlyTraffic: z
    .array(
      z.coerce
        .number()
        .finite('Traffic value must be a valid number')
        .min(0, 'Traffic cannot be negative')
        .max(100_000, 'Hourly traffic cannot exceed 100,000 req/s')
    )
    .length(24, 'Exactly 24 hourly traffic values are required'),
  storageGb: z.coerce
    .number()
    .finite()
    .min(0, 'Storage cannot be negative')
    .max(10_000_000, 'Storage value is too large'),
  dataTransferOutGb: z.coerce
    .number()
    .finite()
    .min(0, 'Data transfer out cannot be negative')
    .max(10_000_000, 'Data transfer value is too large'),
  needsOsControl: z.boolean(),
  keepDataOnCampus: z.boolean(),
  iaasTier: iaasTierSchema.default('medium'),
});

export const saveScenarioSchema = workloadInputSchema.extend({
  name: z
    .string()
    .trim()
    .min(2, 'Scenario name must be at least 2 characters')
    .max(120, 'Scenario name cannot exceed 120 characters'),
});

export const uuidSchema = z.string().uuid('Invalid scenario ID format');
