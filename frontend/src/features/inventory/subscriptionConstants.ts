import type {
  BillingCycle,
  RenewalAlertState,
  SubscriptionCategory,
  SubscriptionCurrency,
  SubscriptionStatus,
} from '../../types';

export const SUBSCRIPTION_CATEGORIES: SubscriptionCategory[] = [
  'SaaS',
  'Cloud Infrastructure',
  'Design & Creative',
  'Productivity',
  'Developer Tools',
  'Security & Compliance',
  'Communication',
  'Domain & SSL',
  'Other',
];

export const BILLING_CYCLES: BillingCycle[] = ['Monthly', 'Quarterly', 'Yearly', 'One-Time'];

export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  'Active',
  'Trial',
  'Paused',
  'Cancelled',
];

export const SUBSCRIPTION_CURRENCIES: SubscriptionCurrency[] = ['NPR', 'USD'];

export const SUBSCRIPTION_STATUS_CONFIG: Record<
  SubscriptionStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  Active: {
    label: 'Active',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  Trial: {
    label: 'Trial',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  Paused: {
    label: 'Paused',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  Cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const RENEWAL_ALERT_CONFIG: Record<
  RenewalAlertState,
  { label: string; badgeClass: string }
> = {
  healthy: {
    label: 'On Track',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  expiring_soon: {
    label: 'Renewing Soon',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  expired: {
    label: 'Overdue / Expired',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  inactive: {
    label: 'Inactive',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function formatSubscriptionCost(
  cost: number,
  currency: SubscriptionCurrency = 'NPR',
): string {
  return `${currency} ${Number(cost || 0).toLocaleString()}`;
}

export function formatCycleSuffix(cycle: BillingCycle): string {
  switch (cycle) {
    case 'Monthly':
      return '/mo';
    case 'Quarterly':
      return '/qtr';
    case 'Yearly':
      return '/yr';
    case 'One-Time':
      return 'one-time';
  }
}

export function formatRenewalCountdown(daysUntilRenewal?: number | null): string {
  if (daysUntilRenewal === null || daysUntilRenewal === undefined) {
    return 'No renewal date';
  }
  if (daysUntilRenewal === 0) return 'Due today';
  if (daysUntilRenewal > 0) return `In ${daysUntilRenewal}d`;
  return `${Math.abs(daysUntilRenewal)}d overdue`;
}
