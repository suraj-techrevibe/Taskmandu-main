import { Schema, model, type InferSchemaType } from 'mongoose';

export const SUBSCRIPTION_CATEGORIES = [
  'SaaS',
  'Cloud Infrastructure',
  'Design & Creative',
  'Productivity',
  'Developer Tools',
  'Security & Compliance',
  'Communication',
  'Domain & SSL',
  'Other',
] as const;
export type SubscriptionCategory = (typeof SUBSCRIPTION_CATEGORIES)[number];

export const BILLING_CYCLES = ['Monthly', 'Quarterly', 'Yearly', 'One-Time'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const SUBSCRIPTION_STATUSES = ['Active', 'Trial', 'Paused', 'Cancelled'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const SUBSCRIPTION_CURRENCIES = ['NPR', 'USD'] as const;
export type SubscriptionCurrency = (typeof SUBSCRIPTION_CURRENCIES)[number];

const subscriptionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    vendor: { type: String, required: true, trim: true, maxlength: 120, index: true },
    plan: { type: String, required: true, trim: true, maxlength: 100 },
    category: {
      type: String,
      required: true,
      enum: SUBSCRIPTION_CATEGORIES,
      default: 'SaaS',
      index: true,
    },
    cost: { type: Number, required: true, min: 0, default: 0 },
    currency: {
      type: String,
      required: true,
      enum: SUBSCRIPTION_CURRENCIES,
      default: 'NPR',
    },
    billingCycle: {
      type: String,
      required: true,
      enum: BILLING_CYCLES,
      default: 'Monthly',
      index: true,
    },
    seats: { type: Number, required: true, min: 1, default: 1 },
    startDate: { type: String, default: null },
    renewalDate: { type: String, default: null, index: true },
    expiryDate: { type: String, default: null, index: true },
    renewalAlertDays: { type: Number, min: 0, max: 365, default: 14 },
    autoRenew: { type: Boolean, default: true },
    status: {
      type: String,
      required: true,
      enum: SUBSCRIPTION_STATUSES,
      default: 'Active',
      index: true,
    },
    assignedTo: { type: String, trim: true, default: '', maxlength: 150 },
    billingEmail: { type: String, trim: true, default: '', maxlength: 150 },
    notes: { type: String, trim: true, default: '', maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

subscriptionSchema.index({ name: 'text', vendor: 'text', plan: 'text', assignedTo: 'text' });
subscriptionSchema.index({ status: 1, renewalDate: 1, expiryDate: 1 });

export type SubscriptionDoc = InferSchemaType<typeof subscriptionSchema>;

export const Subscription = model('Subscription', subscriptionSchema);
