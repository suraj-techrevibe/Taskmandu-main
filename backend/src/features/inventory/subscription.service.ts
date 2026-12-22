import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../../utils/ApiError';
import {
  Subscription,
  type BillingCycle,
  type SubscriptionCategory,
  type SubscriptionCurrency,
  type SubscriptionStatus,
} from './subscription.model';

export type RenewalAlertState = 'healthy' | 'expiring_soon' | 'expired' | 'inactive';
export type SubscriptionAlertFilter = 'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION';

export interface ListSubscriptionsParams {
  search?: string;
  category?: SubscriptionCategory;
  billingCycle?: BillingCycle;
  status?: SubscriptionStatus;
  alertFilter?: SubscriptionAlertFilter;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function diffIsoDays(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00.000Z`);
  const toMs = Date.parse(`${toIso}T00:00:00.000Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function enrichSubscription<
  T extends {
    _id: { toString(): string };
    status: SubscriptionStatus;
    renewalDate?: string | null;
    expiryDate?: string | null;
    renewalAlertDays?: number;
  },
>(doc: T, todayIso: string) {
  const effectiveDate = doc.renewalDate || doc.expiryDate || null;
  const trackable = doc.status === 'Active' || doc.status === 'Trial';
  const alertWindow = doc.renewalAlertDays ?? 14;

  let daysUntilRenewal: number | null = null;
  let renewalAlertState: RenewalAlertState = 'inactive';

  if (trackable) {
    if (!effectiveDate) {
      renewalAlertState = 'healthy';
    } else {
      daysUntilRenewal = diffIsoDays(todayIso, effectiveDate);
      if (daysUntilRenewal < 0) {
        renewalAlertState = 'expired';
      } else if (daysUntilRenewal <= alertWindow) {
        renewalAlertState = 'expiring_soon';
      } else {
        renewalAlertState = 'healthy';
      }
    }
  }

  return {
    ...doc,
    id: doc._id.toString(),
    effectiveRenewalDate: effectiveDate,
    daysUntilRenewal,
    renewalAlertState,
  };
}

function normalizeMonthlyCost(cost: number, cycle: BillingCycle): number {
  if (!cost || cost <= 0) return 0;
  switch (cycle) {
    case 'Monthly':
      return cost;
    case 'Quarterly':
      return cost / 3;
    case 'Yearly':
      return cost / 12;
    case 'One-Time':
    default:
      return 0;
  }
}

export async function listSubscriptions(params: ListSubscriptionsParams) {
  const {
    search,
    category,
    billingCycle,
    status,
    alertFilter = 'ALL',
    sortBy = 'renewalDate',
    sortOrder = 'asc',
    page = 1,
    limit = 20,
  } = params;

  const query: Record<string, unknown> = {};

  if (category) {
    query.category = category;
  }
  if (billingCycle) {
    query.billingCycle = billingCycle;
  }
  if (status) {
    query.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { name: regex },
      { vendor: regex },
      { plan: regex },
      { assignedTo: regex },
      { billingEmail: regex },
    ];
  }

  const todayIso = getTodayIsoDate();
  const docs = await Subscription.find(query).lean();
  let enriched = docs.map((doc) => enrichSubscription(doc, todayIso));

  if (alertFilter === 'DUE_SOON') {
    enriched = enriched.filter((item) => item.renewalAlertState === 'expiring_soon');
  } else if (alertFilter === 'EXPIRED') {
    enriched = enriched.filter((item) => item.renewalAlertState === 'expired');
  } else if (alertFilter === 'ATTENTION') {
    enriched = enriched.filter(
      (item) => item.renewalAlertState === 'expiring_soon' || item.renewalAlertState === 'expired',
    );
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  enriched.sort((a, b) => {
    const aRecord = a as Record<string, unknown>;
    const bRecord = b as Record<string, unknown>;
    const av = aRecord[sortBy];
    const bv = bRecord[sortBy];

    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;

    if (typeof av === 'number' && typeof bv === 'number') {
      return (av - bv) * direction;
    }

    return String(av).localeCompare(String(bv)) * direction;
  });

  const totalItems = enriched.length;
  const totalPages = Math.ceil(totalItems / limit) || 1;
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const pagedItems = enriched.slice(start, start + limit);

  return {
    items: pagedItems,
    pagination: {
      totalItems,
      totalPages,
      currentPage: safePage,
      limit,
    },
  };
}

export async function getSubscriptionStats() {
  const todayIso = getTodayIsoDate();
  const docs = await Subscription.find().lean();
  const enriched = docs.map((doc) => enrichSubscription(doc, todayIso));

  const monthlySpendByCurrency: Record<SubscriptionCurrency, number> = {
    NPR: 0,
    USD: 0,
  };

  let activeCount = 0;
  let trialCount = 0;
  let pausedCount = 0;
  let cancelledCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let totalSeats = 0;

  for (const item of enriched) {
    if (item.status === 'Active') {
      activeCount += 1;
      totalSeats += item.seats ?? 1;
      const currency = (item.currency ?? 'NPR') as SubscriptionCurrency;
      monthlySpendByCurrency[currency] =
        (monthlySpendByCurrency[currency] ?? 0) +
        normalizeMonthlyCost(item.cost ?? 0, item.billingCycle);
    } else if (item.status === 'Trial') {
      trialCount += 1;
      totalSeats += item.seats ?? 1;
    } else if (item.status === 'Paused') {
      pausedCount += 1;
    } else if (item.status === 'Cancelled') {
      cancelledCount += 1;
    }

    if (item.renewalAlertState === 'expiring_soon') {
      expiringSoonCount += 1;
    } else if (item.renewalAlertState === 'expired') {
      expiredCount += 1;
    }
  }

  monthlySpendByCurrency.NPR = Math.round(monthlySpendByCurrency.NPR * 100) / 100;
  monthlySpendByCurrency.USD = Math.round(monthlySpendByCurrency.USD * 100) / 100;

  const upcomingAlerts = enriched
    .filter(
      (item) => item.renewalAlertState === 'expiring_soon' || item.renewalAlertState === 'expired',
    )
    .sort((a, b) => (a.daysUntilRenewal ?? 9999) - (b.daysUntilRenewal ?? 9999))
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      name: item.name,
      vendor: item.vendor,
      plan: item.plan,
      effectiveRenewalDate: item.effectiveRenewalDate,
      daysUntilRenewal: item.daysUntilRenewal,
      renewalAlertState: item.renewalAlertState,
      autoRenew: item.autoRenew,
    }));

  return {
    totalSubscriptions: enriched.length,
    activeCount,
    trialCount,
    pausedCount,
    cancelledCount,
    expiringSoonCount,
    expiredCount,
    attentionCount: expiringSoonCount + expiredCount,
    totalSeats,
    monthlySpendByCurrency,
    upcomingAlerts,
  };
}

export async function getSubscriptionById(id: string) {
  const doc = await Subscription.findById(id).lean();
  if (!doc) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Subscription not found');
  }
  return enrichSubscription(doc, getTodayIsoDate());
}

export async function createSubscription(data: Record<string, unknown>, userId?: string) {
  const created = await Subscription.create({
    ...data,
    createdBy: userId ?? null,
  });
  return enrichSubscription(created.toObject(), getTodayIsoDate());
}

export async function updateSubscription(id: string, data: Record<string, unknown>) {
  const updated = await Subscription.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true, runValidators: true },
  ).lean();

  if (!updated) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Subscription not found');
  }
  return enrichSubscription(updated, getTodayIsoDate());
}

export async function deleteSubscription(id: string) {
  const deleted = await Subscription.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Subscription not found');
  }
}
