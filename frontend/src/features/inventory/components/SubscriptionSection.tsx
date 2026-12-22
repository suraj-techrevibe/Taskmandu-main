import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { SubscriptionItem, SubscriptionStats } from '../../../types';
import {
  createSubscription,
  deleteSubscription,
  getSubscriptions,
  updateSubscription,
} from '../../../services/inventory';
import { confirmDialog } from '../../../services/confirm';
import { toast } from '../../../services/toast';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { cn } from '@/src/lib/utils';
import {
  BILLING_CYCLES,
  RENEWAL_ALERT_CONFIG,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS_CONFIG,
  formatCycleSuffix,
  formatRenewalCountdown,
  formatSubscriptionCost,
} from '../subscriptionConstants';
import SubscriptionModal from './SubscriptionModal';
import SubscriptionDetailSheet from './SubscriptionDetailSheet';

interface SubscriptionSectionProps {
  stats: SubscriptionStats | null;
  statsLoading: boolean;
  onRefreshStats: () => Promise<void>;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialAlertFilter?: 'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION';
}

export default function SubscriptionSection({
  stats,
  statsLoading,
  onRefreshStats,
  canCreate,
  canUpdate,
  canDelete,
  initialAlertFilter = 'ALL',
}: SubscriptionSectionProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [billingCycle, setBillingCycle] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION'>(
    initialAlertFilter,
  );
  const [sortBy, setSortBy] = useState('renewalDate:asc');
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  const [items, setItems] = useState<SubscriptionItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<SubscriptionItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [viewingSubscription, setViewingSubscription] = useState<SubscriptionItem | null>(null);

  useEffect(() => {
    setAlertFilter(initialAlertFilter);
    setPage(1);
  }, [initialAlertFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const [field, order] = sortBy.split(':') as [string, 'asc' | 'desc'];
      const data = await getSubscriptions({
        search: debouncedSearch.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        billingCycle: billingCycle !== 'ALL' ? billingCycle : undefined,
        status: status !== 'ALL' ? status : undefined,
        alertFilter,
        sortBy: field || 'renewalDate',
        sortOrder: order || 'asc',
        page,
        limit,
      });
      setItems(data.items);
      setTotalPages(data.pagination.totalPages);
      setTotalItems(data.pagination.totalItems);
    } catch {
      toast.error('Failed to load subscription records');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, billingCycle, status, alertFilter, sortBy, page, limit]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('ALL');
    setBillingCycle('ALL');
    setStatus('ALL');
    setAlertFilter('ALL');
    setSortBy('renewalDate:asc');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      category !== 'ALL' ||
      billingCycle !== 'ALL' ||
      status !== 'ALL' ||
      alertFilter !== 'ALL',
  );

  const handleSaveSubscription = async (payload: Partial<SubscriptionItem>) => {
    if (editingSubscription) {
      const updated = await updateSubscription(editingSubscription.id, payload);
      toast.success(`Updated subscription ${updated.name}`);
      if (viewingSubscription?.id === updated.id) {
        setViewingSubscription(updated);
      }
    } else {
      const created = await createSubscription(payload);
      toast.success(`Added subscription ${created.name}`);
    }
    await Promise.all([fetchSubscriptions(), onRefreshStats()]);
  };

  const handleDeleteSubscription = async (sub: SubscriptionItem) => {
    const confirmed = await confirmDialog({
      title: 'Delete subscription?',
      description: `"${sub.name}" (${sub.vendor} · ${sub.plan}) will be permanently removed.`,
      confirmLabel: 'Delete subscription',
      tone: 'danger',
    });
    if (!confirmed) return;

    await deleteSubscription(sub.id);
    toast.success(`Deleted ${sub.name}`);
    if (viewingSubscription?.id === sub.id) {
      setDetailOpen(false);
      setViewingSubscription(null);
    }
    await Promise.all([fetchSubscriptions(), onRefreshStats()]);
  };

  const monthlySpendSummary = stats
    ? [
        stats.monthlySpendByCurrency.NPR > 0
          ? `NPR ${Math.round(stats.monthlySpendByCurrency.NPR).toLocaleString()}`
          : null,
        stats.monthlySpendByCurrency.USD > 0
          ? `USD ${Math.round(stats.monthlySpendByCurrency.USD).toLocaleString()}`
          : null,
      ]
        .filter(Boolean)
        .join(' + ') || 'NPR 0'
    : 'NPR 0';

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      {statsLoading || !stats ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-lg border border-slate-200/70 bg-slate-100/70 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <div
              onClick={handleResetFilters}
              className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs cursor-pointer hover:border-slate-300"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600">Subscriptions</span>
                <CreditCard className="h-4 w-4 text-slate-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {stats.totalSubscriptions}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{stats.totalSeats} total seats</p>
            </div>

            <div
              onClick={() => {
                setStatus(status === 'Active' ? 'ALL' : 'Active');
                setAlertFilter('ALL');
                setPage(1);
              }}
              className={cn(
                'rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs cursor-pointer hover:border-slate-300',
                status === 'Active' && 'border-slate-900 ring-1 ring-slate-900/10 bg-slate-50/60',
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600">Active Plans</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {stats.activeCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{stats.trialCount} in trial</p>
            </div>

            <div
              onClick={() => {
                setAlertFilter(alertFilter === 'DUE_SOON' ? 'ALL' : 'DUE_SOON');
                setPage(1);
              }}
              className={cn(
                'rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs cursor-pointer hover:border-slate-300',
                alertFilter === 'DUE_SOON' && 'border-amber-600 ring-1 ring-amber-600/20 bg-amber-50/30',
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600">Renewing Soon</span>
                <BellRing className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {stats.expiringSoonCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Within alert threshold</p>
            </div>

            <div
              onClick={() => {
                setAlertFilter(alertFilter === 'EXPIRED' ? 'ALL' : 'EXPIRED');
                setPage(1);
              }}
              className={cn(
                'rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs cursor-pointer hover:border-slate-300',
                alertFilter === 'EXPIRED' && 'border-rose-600 ring-1 ring-rose-600/20 bg-rose-50/30',
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600">Expired / Overdue</span>
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {stats.expiredCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Requires renewal action</p>
            </div>

            <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs col-span-2 md:col-span-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600">Monthly Recurring</span>
                <Clock className="h-4 w-4 text-teal-700" />
              </div>
              <p className="mt-2 text-base font-bold text-slate-900 tabular-nums truncate" title={monthlySpendSummary}>
                {monthlySpendSummary}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Normalized active spend</p>
            </div>
          </div>

          {/* Renewal Alert Banner */}
          {stats.attentionCount > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg text-xs text-amber-950">
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="h-4 w-4 text-amber-600 shrink-0" />
                <p className="truncate">
                  <span className="font-semibold">Renewal alerts:</span>{' '}
                  {stats.expiredCount > 0 && (
                    <span>
                      {stats.expiredCount} overdue/expired
                      {stats.expiringSoonCount > 0 ? ' and ' : '.'}
                    </span>
                  )}
                  {stats.expiringSoonCount > 0 && (
                    <span>
                      {stats.expiringSoonCount} renewing soon within alert window.
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAlertFilter(alertFilter === 'ATTENTION' ? 'ALL' : 'ATTENTION');
                  setPage(1);
                }}
                className="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/70 transition-colors cursor-pointer"
              >
                {alertFilter === 'ATTENTION' ? 'Show All' : 'Filter Alerts'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search subscriptions"
              placeholder="Search service, vendor, plan, team..."
              className="pl-9 pr-8 h-9 rounded-md border-slate-200 bg-slate-50 focus-visible:bg-white text-xs font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear subscription search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/60"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={billingCycle}
              onValueChange={(val) => {
                setBillingCycle(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[132px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
                <SelectValue placeholder="All Cycles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">All Cycles</SelectItem>
                {BILLING_CYCLES.map((cycle) => (
                  <SelectItem key={cycle} value={cycle} className="text-xs">
                    {cycle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status}
              onValueChange={(val) => {
                setStatus(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[124px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">All Status</SelectItem>
                {SUBSCRIPTION_STATUSES.map((st) => (
                  <SelectItem key={st} value={st} className="text-xs">
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={alertFilter}
              onValueChange={(val) => {
                setAlertFilter(val as 'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION');
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[142px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
                <SelectValue placeholder="All Alerts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">All Renewal States</SelectItem>
                <SelectItem value="ATTENTION" className="text-xs">All Alerts (Soon/Expired)</SelectItem>
                <SelectItem value="DUE_SOON" className="text-xs">Renewing Soon</SelectItem>
                <SelectItem value="EXPIRED" className="text-xs">Expired / Overdue</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[150px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="renewalDate:asc" className="text-xs">Renewal (Soonest)</SelectItem>
                <SelectItem value="renewalDate:desc" className="text-xs">Renewal (Latest)</SelectItem>
                <SelectItem value="cost:desc" className="text-xs">Cost (High-Low)</SelectItem>
                <SelectItem value="cost:asc" className="text-xs">Cost (Low-High)</SelectItem>
                <SelectItem value="name:asc" className="text-xs">Name (A-Z)</SelectItem>
              </SelectContent>
            </Select>

            {canCreate && (
              <Button
                type="button"
                onClick={() => {
                  setEditingSubscription(null);
                  setModalOpen(true);
                }}
                className="h-9 px-3.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Subscription</span>
              </Button>
            )}
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto py-0.5">
            <button
              type="button"
              onClick={() => {
                setCategory('ALL');
                setPage(1);
              }}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                category === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              All Categories
            </button>
            {SUBSCRIPTION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  category === cat
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="shrink-0 flex items-center gap-2 whitespace-nowrap">
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 px-2 rounded-md text-slate-500 hover:text-slate-900 text-xs font-medium gap-1 bg-slate-100 border border-slate-200/60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </Button>
            )}
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {totalItems} {totalItems === 1 ? 'subscription' : 'subscriptions'}
            </span>
          </div>
        </div>
      </div>

      {/* Subscription Table */}
      {loading ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100/70 rounded-md animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 bg-slate-100 rounded-md flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
            <CreditCard className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No subscriptions found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
            {hasActiveFilters
              ? 'No subscriptions matched your active filters. Try resetting your filters.'
              : 'Track software plans, vendors, recurring costs, and renewal alerts here.'}
          </p>
          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters} className="text-xs font-semibold">
              Clear All Filters
            </Button>
          ) : (
            canCreate && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditingSubscription(null);
                  setModalOpen(true);
                }}
                className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Subscription
              </Button>
            )
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200/90">
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 pl-4">
                    Subscription &amp; Plan
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                    Vendor &amp; Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                    Cost &amp; Cycle
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 text-center">
                    Seats
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                    Renewal / Expiry Alert
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 text-right pr-4">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((sub) => {
                  const statusConf = SUBSCRIPTION_STATUS_CONFIG[sub.status];
                  const alertState = sub.renewalAlertState ?? 'healthy';
                  const alertConf = RENEWAL_ALERT_CONFIG[alertState];

                  return (
                    <TableRow
                      key={sub.id}
                      data-testid={`subscription-row-${sub.id}`}
                      onClick={() => {
                        setViewingSubscription(sub);
                        setDetailOpen(true);
                      }}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer group border-b border-slate-100 last:border-b-0"
                    >
                      <TableCell className="py-2.5 pl-4">
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 text-xs sm:text-sm group-hover:text-teal-700 transition-colors block truncate">
                            {sub.name}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                            Plan: <span className="font-medium text-slate-700">{sub.plan}</span>
                            {sub.assignedTo ? ` · ${sub.assignedTo}` : ''}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-slate-800 block truncate">
                            {sub.vendor}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {sub.category}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5">
                        <div className="text-xs">
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatSubscriptionCost(sub.cost, sub.currency)}
                          </span>
                          <span className="text-slate-400 ml-1">
                            {formatCycleSuffix(sub.billingCycle)}
                          </span>
                          <span className="block text-[10.5px] text-slate-400 mt-0.5">
                            {sub.autoRenew ? 'Auto-renew' : 'Manual renewal'}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5 text-center">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {sub.seats}
                        </span>
                      </TableCell>

                      <TableCell className="py-2.5">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-xs font-medium text-slate-700 tabular-nums">
                            {sub.effectiveRenewalDate || 'No date'}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn('text-[10px] font-semibold px-1.5 py-0', alertConf.badgeClass)}
                          >
                            {alertState === 'expiring_soon' || alertState === 'expired'
                              ? `${alertConf.label} · ${formatRenewalCountdown(sub.daysUntilRenewal)}`
                              : formatRenewalCountdown(sub.daysUntilRenewal)}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', statusConf.dotClass)} />
                          <span>{statusConf.label}</span>
                        </div>
                      </TableCell>

                      <TableCell className="text-right pr-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label="View subscription details"
                                onClick={() => {
                                  setViewingSubscription(sub);
                                  setDetailOpen(true);
                                }}
                                className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent className="rounded-md">View details</TooltipContent>
                          </Tooltip>

                          {canUpdate && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label="Edit subscription"
                                  onClick={() => {
                                    setEditingSubscription(sub);
                                    setModalOpen(true);
                                  }}
                                  className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-teal-700 hover:bg-teal-50"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent className="rounded-md">Edit</TooltipContent>
                            </Tooltip>
                          )}

                          {canDelete && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label="Delete subscription"
                                  onClick={() => {
                                    void handleDeleteSubscription(sub);
                                  }}
                                  className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent className="rounded-md">Delete</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/40 text-xs text-slate-500">
              <span>
                Page <strong className="text-slate-800">{page}</strong> of{' '}
                <strong className="text-slate-800">{totalPages}</strong> ({totalItems} total)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <SubscriptionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        subscription={editingSubscription}
        onSave={handleSaveSubscription}
      />

      <SubscriptionDetailSheet
        subscription={viewingSubscription}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onEdit={(sub) => {
          setEditingSubscription(sub);
          setModalOpen(true);
        }}
        onDelete={(sub) => {
          void handleDeleteSubscription(sub);
        }}
      />
    </div>
  );
}
