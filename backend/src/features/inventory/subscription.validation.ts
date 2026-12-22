import { z } from 'zod';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  SUBSCRIPTION_STATUSES,
} from './subscription.model';

const idParamSchema = z.string().min(1, 'Subscription ID is required');

const optionalDateSchema = z.preprocess(
  (val) => (val === '' || val === undefined ? null : val),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .nullable()
    .optional(),
);

export const getSubscriptionsSchema = {
  body: z.object({}),
  query: z.object({
    search: z.string().optional(),
    category: z.enum(SUBSCRIPTION_CATEGORIES).optional(),
    billingCycle: z.enum(BILLING_CYCLES).optional(),
    status: z.enum(SUBSCRIPTION_STATUSES).optional(),
    alertFilter: z.enum(['ALL', 'DUE_SOON', 'EXPIRED', 'ATTENTION']).optional().default('ALL'),
    sortBy: z
      .enum(['name', 'vendor', 'cost', 'renewalDate', 'expiryDate', 'seats', 'createdAt', 'updatedAt'])
      .optional()
      .default('renewalDate'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
    page: z
      .string()
      .optional()
      .transform((v) => (v ? Math.max(1, parseInt(v, 10) || 1) : 1)),
    limit: z
      .string()
      .optional()
      .transform((v) => (v ? Math.min(100, Math.max(1, parseInt(v, 10) || 20)) : 20)),
  }),
  params: z.object({}),
  headers: z.object({}),
};

export const createSubscriptionSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Subscription name must be at least 2 characters').max(150),
    vendor: z.string().trim().min(1, 'Vendor is required').max(120),
    plan: z.string().trim().min(1, 'Plan is required').max(100),
    category: z.enum(SUBSCRIPTION_CATEGORIES).default('SaaS'),
    cost: z.number().min(0, 'Cost cannot be negative').default(0),
    currency: z.enum(SUBSCRIPTION_CURRENCIES).default('NPR'),
    billingCycle: z.enum(BILLING_CYCLES).default('Monthly'),
    seats: z.number().int().min(1, 'At least 1 seat is required').default(1),
    startDate: optionalDateSchema.default(null),
    renewalDate: optionalDateSchema.default(null),
    expiryDate: optionalDateSchema.default(null),
    renewalAlertDays: z.number().int().min(0).max(365).default(14),
    autoRenew: z.boolean().default(true),
    status: z.enum(SUBSCRIPTION_STATUSES).default('Active'),
    assignedTo: z.string().trim().max(150).optional().default(''),
    billingEmail: z.string().trim().max(150).optional().default(''),
    notes: z.string().trim().max(2000).optional().default(''),
  }),
  query: z.object({}),
  params: z.object({}),
  headers: z.object({}),
};

export const updateSubscriptionSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    vendor: z.string().trim().min(1).max(120).optional(),
    plan: z.string().trim().min(1).max(100).optional(),
    category: z.enum(SUBSCRIPTION_CATEGORIES).optional(),
    cost: z.number().min(0).optional(),
    currency: z.enum(SUBSCRIPTION_CURRENCIES).optional(),
    billingCycle: z.enum(BILLING_CYCLES).optional(),
    seats: z.number().int().min(1).optional(),
    startDate: optionalDateSchema,
    renewalDate: optionalDateSchema,
    expiryDate: optionalDateSchema,
    renewalAlertDays: z.number().int().min(0).max(365).optional(),
    autoRenew: z.boolean().optional(),
    status: z.enum(SUBSCRIPTION_STATUSES).optional(),
    assignedTo: z.string().trim().max(150).optional(),
    billingEmail: z.string().trim().max(150).optional(),
    notes: z.string().trim().max(2000).optional(),
  }),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};

export const getSubscriptionByIdSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};

export const deleteSubscriptionSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};
