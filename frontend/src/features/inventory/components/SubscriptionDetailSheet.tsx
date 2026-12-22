import React from 'react';
import {
  AlertTriangle,
  BellRing,
  Building2,
  Calendar,
  CreditCard,
  Mail,
  Pencil,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type { SubscriptionItem } from '../../../types';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Separator } from '@/src/components/ui/separator';
import { cn } from '@/src/lib/utils';
import {
  RENEWAL_ALERT_CONFIG,
  SUBSCRIPTION_STATUS_CONFIG,
  formatCycleSuffix,
  formatRenewalCountdown,
  formatSubscriptionCost,
} from '../subscriptionConstants';

interface SubscriptionDetailSheetProps {
  subscription: SubscriptionItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (subscription: SubscriptionItem) => void;
  onDelete: (subscription: SubscriptionItem) => void;
}

export default function SubscriptionDetailSheet({
  subscription,
  open,
  onOpenChange,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: SubscriptionDetailSheetProps) {
  if (!subscription) return null;

  const statusConf = SUBSCRIPTION_STATUS_CONFIG[subscription.status];
  const alertState = subscription.renewalAlertState ?? 'healthy';
  const alertConf = RENEWAL_ALERT_CONFIG[alertState];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md w-full p-0 flex flex-col bg-white overflow-hidden sm:rounded-l-2xl border-l border-slate-200">
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={cn('text-[11px] font-semibold', statusConf.badgeClass)}>
              {statusConf.label}
            </Badge>
            <Badge variant="outline" className={cn('text-[11px] font-semibold', alertConf.badgeClass)}>
              {alertConf.label}
            </Badge>
            <Badge variant="outline" className="text-[11px] font-medium bg-slate-50 text-slate-600 border-slate-200">
              {subscription.category}
            </Badge>
          </div>
          <SheetTitle className="text-lg font-black text-slate-900 mt-2">
            {subscription.name}
          </SheetTitle>
          <SheetDescription className="text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{subscription.vendor}</span> · {subscription.plan}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {(alertState === 'expiring_soon' || alertState === 'expired') && (
            <div
              className={cn(
                'flex items-start gap-2.5 rounded-lg border p-3 text-xs',
                alertState === 'expired'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900',
              )}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {alertState === 'expired' ? 'Subscription renewal overdue / expired' : 'Upcoming renewal alert'}
                </p>
                <p className="mt-0.5 opacity-90">
                  Target date: {subscription.effectiveRenewalDate || 'N/A'} (
                  {formatRenewalCountdown(subscription.daysUntilRenewal)}). Alert threshold is{' '}
                  {subscription.renewalAlertDays} days.
                </p>
              </div>
            </div>
          )}

          {/* Billing summary grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Subscription Cost</span>
              </div>
              <p className="mt-1 text-base font-black text-slate-900 tabular-nums">
                {formatSubscriptionCost(subscription.cost, subscription.currency)}
                <span className="ml-1 text-xs font-medium text-slate-500">
                  {formatCycleSuffix(subscription.billingCycle)}
                </span>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <Users className="w-3.5 h-3.5" />
                <span>Seats / Licenses</span>
              </div>
              <p className="mt-1 text-base font-black text-slate-900 tabular-nums">
                {subscription.seats} {subscription.seats === 1 ? 'seat' : 'seats'}
              </p>
            </div>
          </div>

          <Separator />

          {/* Dates & Renewal configuration */}
          <div className="space-y-3 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
              Renewal &amp; Contract Dates
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 block">Start Date</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {subscription.startDate || 'Not set'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Next Renewal Date</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                  {subscription.renewalDate || 'Not set'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Expiry Date</span>
                <span className="font-semibold text-slate-800 block mt-0.5">
                  {subscription.expiryDate || 'Not set'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Alert Window</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <BellRing className="w-3.5 h-3.5 text-amber-500" />
                  {subscription.renewalAlertDays} days before
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500">Auto-Renew</span>
              <span className="font-semibold text-slate-800">
                {subscription.autoRenew ? 'Enabled' : 'Manual renewal'}
              </span>
            </div>
          </div>

          <Separator />

          {/* Ownership */}
          <div className="space-y-2.5 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
              Ownership &amp; Billing
            </h4>
            <div className="flex items-center gap-2 text-slate-700">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{subscription.assignedTo || 'Unassigned team'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{subscription.billingEmail || 'No billing email recorded'}</span>
            </div>
          </div>

          {subscription.notes && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                  Notes
                </h4>
                <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                  {subscription.notes}
                </p>
              </div>
            </>
          )}
        </div>

        {(canUpdate || canDelete) && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            {canDelete ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(subscription);
                }}
                className="h-9 text-xs font-semibold border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Delete
              </Button>
            ) : (
              <span />
            )}

            {canUpdate && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(subscription);
                }}
                className="h-9 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white"
              >
                <Pencil className="w-3.5 h-3.5 mr-1.5" />
                Edit Subscription
              </Button>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
