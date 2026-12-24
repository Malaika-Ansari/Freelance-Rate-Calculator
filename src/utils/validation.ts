import { z } from 'zod';
import { MAX_SAFE_FINANCIAL_VALUE } from './calculations';

const MAX_NUM = MAX_SAFE_FINANCIAL_VALUE.toNumber();

const finiteNonNegative = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a valid number` })
    .finite(`${label} must be finite`)
    .min(0, `${label} cannot be negative`)
    .max(MAX_NUM, `${label} exceeds the safe calculation limit`);

const percentageSchema = (label: string, max = 100) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a valid number` })
    .finite(`${label} must be finite`)
    .min(0, `${label} cannot be negative`)
    .max(max, `${label} cannot exceed ${max}%`);

export const hourlyRateSchema = z
  .object({
    desiredMonthlyIncome: finiteNonNegative('Desired monthly income'),
    desiredAnnualIncome: finiteNonNegative('Desired annual income'),
    monthlyBusinessExpenses: finiteNonNegative('Monthly business expenses'),
    workingDaysPerWeek: z.coerce
      .number({ invalid_type_error: 'Working days must be a number' })
      .finite()
      .min(0.5, 'Working days per week must be at least 0.5')
      .max(7, 'Working days per week cannot exceed 7'),
    workingHoursPerDay: z.coerce
      .number({ invalid_type_error: 'Working hours must be a number' })
      .finite()
      .min(0.5, 'Working hours per day must be at least 0.5')
      .max(24, 'Working hours per day cannot exceed 24'),
    workingWeeksPerYear: z.coerce
      .number({ invalid_type_error: 'Working weeks must be a number' })
      .finite()
      .min(1, 'Working weeks per year must be at least 1')
      .max(52, 'Working weeks per year cannot exceed 52'),
    billableUtilizationPct: z.coerce
      .number({ invalid_type_error: 'Billable utilization must be a number' })
      .finite()
      .min(1, 'Billable utilization must be at least 1%')
      .max(100, 'Billable utilization cannot exceed 100%'),
    taxReservePct: percentageSchema('Tax reserve', 99.9),
    platformCommissionPct: percentageSchema('Platform commission', 99.9),
    paymentProcessingPct: percentageSchema('Payment processing fee', 99.9),
    additionalBufferPct: percentageSchema('Additional buffer', 200),
  })
  .refine(
    (data) => data.platformCommissionPct + data.paymentProcessingPct < 100,
    {
      message: 'Combined platform commission and payment fee must be less than 100%',
      path: ['platformCommissionPct'],
    }
  );

export const projectPricingSchema = z
  .object({
    projectName: z.string().trim().min(1, 'Project name is required').max(120),
    clientName: z.string().trim().max(120).default(''),
    projectCategory: z.enum([
      'Website Development',
      'Graphic Design',
      'Social Media Marketing',
      'SEO Services',
      'Content Writing',
      'AI Automation',
      'Data Analysis',
      'Consulting',
      'Other',
    ]),
    projectDescription: z.string().trim().max(1000).default(''),
    deliveryDays: z.coerce.number().finite().min(1, 'Delivery days must be at least 1').max(3650),
    estimatedHours: z.coerce.number().finite().min(0.25, 'Estimated hours must be greater than 0').max(100000),
    complexity: z.enum(['low', 'medium', 'high', 'expert']),
    complexityMultiplier: z.coerce.number().finite().min(1, 'Multiplier must be at least 1.0').max(5, 'Multiplier cannot exceed 5.0'),
    hourlyRate: finiteNonNegative('Hourly rate').refine((v) => v > 0, 'Hourly rate must be greater than 0'),
    numberOfRevisions: z.coerce.number().finite().int('Revisions must be a whole number').min(0).max(500),
    additionalRevisionCost: finiteNonNegative('Revision cost'),
    urgentDeliveryPct: percentageSchema('Urgent delivery surcharge', 300),
    scopeCreepBufferPct: percentageSchema('Scope creep buffer', 200),
    additionalExpenses: finiteNonNegative('Additional expenses'),
    platformCommissionPct: percentageSchema('Platform commission', 99.9),
    paymentProcessingPct: percentageSchema('Payment processing fee', 99.9),
  })
  .refine(
    (data) => data.platformCommissionPct + data.paymentProcessingPct < 100,
    {
      message: 'Combined platform and payment fees must be less than 100%',
      path: ['platformCommissionPct'],
    }
  );

export const expenseItemSchema = z.object({
  name: z.string().trim().min(1, 'Expense name is required').max(100),
  category: z.enum([
    'Software subscriptions',
    'Internet',
    'Electricity',
    'Equipment',
    'Marketing',
    'Education',
    'Office expenses',
    'Other',
  ]),
  amount: finiteNonNegative('Expense amount').refine((v) => v > 0, 'Amount must be greater than 0'),
  frequency: z.enum(['monthly', 'annual', 'one-time']),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().max(300).optional(),
});

export const incomeEntrySchema = z.object({
  source: z.string().trim().min(1, 'Income source is required').max(100),
  amount: finiteNonNegative('Income amount').refine((v) => v > 0, 'Amount must be greater than 0'),
  date: z.string().min(1, 'Date is required'),
  category: z.string().max(60).optional(),
  notes: z.string().max(300).optional(),
});
