import React, { useEffect, useState } from 'react';
import { BellRing, Calendar, CreditCard, Loader2, RefreshCw } from 'lucide-react';
import type {
  BillingCycle,
  SubscriptionCategory,
  SubscriptionCurrency,
  SubscriptionItem,
  SubscriptionStatus,
} from '../../../types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Textarea } from '@/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  SUBSCRIPTION_STATUSES,
} from '../subscriptionConstants';

interface SubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: SubscriptionItem | null;
  onSave: (data: Partial<SubscriptionItem>) => Promise<void>;
}

export default function SubscriptionModal({
  open,
  onOpenChange,
  subscription,
  onSave,
}: SubscriptionModalProps) {
  const isEditing = Boolean(subscription);

  const [name, setName] = useState('');
  const [vendor, setVendor] = useState('');
  const [plan, setPlan] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('SaaS');
  const [cost, setCost] = useState<number | ''>('');
  const [currency, setCurrency] = useState<SubscriptionCurrency>('NPR');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Monthly');
  const [seats, setSeats] = useState<number>(1);
  const [status, setStatus] = useState<SubscriptionStatus>('Active');
  const [startDate, setStartDate] = useState('');
  const [renewalDate, setRenewalDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [renewalAlertDays, setRenewalAlertDays] = useState<number>(14);
  const [autoRenew, setAutoRenew] = useState(true);
  const [assignedTo, setAssignedTo] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (subscription) {
      setName(subscription.name || '');
      setVendor(subscription.vendor || '');
      setPlan(subscription.plan || '');
      setCategory(subscription.category || 'SaaS');
      setCost(subscription.cost ?? 0);
      setCurrency(subscription.currency || 'NPR');
      setBillingCycle(subscription.billingCycle || 'Monthly');
      setSeats(subscription.seats ?? 1);
      setStatus(subscription.status || 'Active');
      setStartDate(subscription.startDate || '');
      setRenewalDate(subscription.renewalDate || '');
      setExpiryDate(subscription.expiryDate || '');
      setRenewalAlertDays(subscription.renewalAlertDays ?? 14);
      setAutoRenew(subscription.autoRenew ?? true);
      setAssignedTo(subscription.assignedTo || '');
      setBillingEmail(subscription.billingEmail || '');
      setNotes(subscription.notes || '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const nextMonth = new Date();
      nextMonth.setUTCDate(nextMonth.getUTCDate() + 30);

      setName('');
      setVendor('');
      setPlan('');
      setCategory('SaaS');
      setCost(0);
      setCurrency('NPR');
      setBillingCycle('Monthly');
      setSeats(5);
      setStatus('Active');
      setStartDate(today);
      setRenewalDate(nextMonth.toISOString().slice(0, 10));
      setExpiryDate('');
      setRenewalAlertDays(14);
      setAutoRenew(true);
      setAssignedTo('');
      setBillingEmail('');
      setNotes('');
    }
    setErrors({});
  }, [subscription, open]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Subscription name is required (min 2 characters)';
    if (!vendor.trim()) errs.vendor = 'Vendor is required';
    if (!plan.trim()) errs.plan = 'Plan is required';
    if (cost !== '' && Number(cost) < 0) errs.cost = 'Cost cannot be negative';
    if (seats < 1) errs.seats = 'Seats must be at least 1';
    if (renewalAlertDays < 0 || renewalAlertDays > 365) {
      errs.renewalAlertDays = 'Alert window must be between 0 and 365 days';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        vendor: vendor.trim(),
        plan: plan.trim(),
        category,
        cost: cost === '' ? 0 : Number(cost),
        currency,
        billingCycle,
        seats: Number(seats) || 1,
        status,
        startDate: startDate || null,
        renewalDate: renewalDate || null,
        expiryDate: expiryDate || null,
        renewalAlertDays: Number(renewalAlertDays) || 0,
        autoRenew,
        assignedTo: assignedTo.trim(),
        billingEmail: billingEmail.trim(),
        notes: notes.trim(),
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto rounded-xl border-slate-200 bg-white p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-700 shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">
                {isEditing ? 'Edit Subscription' : 'Add New Subscription'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Track software plan, vendor, billing cost, renewal or expiry date, and renewal alerts.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="sub-name" className="text-xs font-bold text-slate-700">
                Service / Software Name *
              </Label>
              <Input
                id="sub-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Figma Organization"
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
              {errors.name && <p className="text-[11px] text-rose-600">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-vendor" className="text-xs font-bold text-slate-700">
                Vendor *
              </Label>
              <Input
                id="sub-vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. Figma Inc."
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
              {errors.vendor && <p className="text-[11px] text-rose-600">{errors.vendor}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-plan" className="text-xs font-bold text-slate-700">
                Plan / Tier *
              </Label>
              <Input
                id="sub-plan"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                placeholder="e.g. Enterprise Annual"
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
              {errors.plan && <p className="text-[11px] text-rose-600">{errors.plan}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as SubscriptionCategory)}
              >
                <SelectTrigger className="h-9 text-xs rounded-md border-slate-200 bg-slate-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Pricing & Licenses */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-cost" className="text-xs font-bold text-slate-700">
                Cost
              </Label>
              <Input
                id="sub-cost"
                type="number"
                min={0}
                step="any"
                value={cost}
                onChange={(e) =>
                  setCost(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
              {errors.cost && <p className="text-[11px] text-rose-600">{errors.cost}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Currency</Label>
              <Select
                value={currency}
                onValueChange={(v) => setCurrency(v as SubscriptionCurrency)}
              >
                <SelectTrigger className="h-9 text-xs rounded-md border-slate-200 bg-slate-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_CURRENCIES.map((cur) => (
                    <SelectItem key={cur} value={cur} className="text-xs">
                      {cur}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Billing Cycle</Label>
              <Select
                value={billingCycle}
                onValueChange={(v) => setBillingCycle(v as BillingCycle)}
              >
                <SelectTrigger className="h-9 text-xs rounded-md border-slate-200 bg-slate-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BILLING_CYCLES.map((cycle) => (
                    <SelectItem key={cycle} value={cycle} className="text-xs">
                      {cycle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-seats" className="text-xs font-bold text-slate-700">
                Seats / Licenses
              </Label>
              <Input
                id="sub-seats"
                type="number"
                min={1}
                value={seats}
                onChange={(e) => setSeats(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
              {errors.seats && <p className="text-[11px] text-rose-600">{errors.seats}</p>}
            </div>
          </div>

          {/* Dates & Renewal Alerts */}
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-teal-700" />
              <span>Renewal &amp; Expiry Schedule</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="sub-start-date" className="text-[11px] font-semibold text-slate-600">
                  Start Date
                </Label>
                <Input
                  id="sub-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 text-xs rounded-md border-slate-200 bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="sub-renewal-date" className="text-[11px] font-semibold text-slate-600">
                  Next Renewal Date
                </Label>
                <Input
                  id="sub-renewal-date"
                  type="date"
                  value={renewalDate}
                  onChange={(e) => setRenewalDate(e.target.value)}
                  className="h-9 text-xs rounded-md border-slate-200 bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="sub-expiry-date" className="text-[11px] font-semibold text-slate-600">
                  Expiry Date
                </Label>
                <Input
                  id="sub-expiry-date"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="h-9 text-xs rounded-md border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 items-center">
              <div className="space-y-1">
                <Label htmlFor="sub-alert-days" className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <BellRing className="w-3 h-3 text-amber-600" />
                  Renewal Alert (days before)
                </Label>
                <Input
                  id="sub-alert-days"
                  type="number"
                  min={0}
                  max={365}
                  value={renewalAlertDays}
                  onChange={(e) =>
                    setRenewalAlertDays(Math.max(0, Math.min(365, parseInt(e.target.value, 10) || 0)))
                  }
                  className="h-9 text-xs rounded-md border-slate-200 bg-white"
                />
                {errors.renewalAlertDays && (
                  <p className="text-[11px] text-rose-600">{errors.renewalAlertDays}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-slate-600">Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as SubscriptionStatus)}
                >
                  <SelectTrigger className="h-9 text-xs rounded-md border-slate-200 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBSCRIPTION_STATUSES.map((st) => (
                      <SelectItem key={st} value={st} className="text-xs">
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 h-9 sm:mt-5">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                  Auto-renew
                </span>
                <Switch
                  checked={autoRenew}
                  onCheckedChange={setAutoRenew}
                  aria-label="Toggle auto-renew"
                />
              </div>
            </div>
          </div>

          {/* Ownership & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="sub-owner" className="text-xs font-bold text-slate-700">
                Owner / Team
              </Label>
              <Input
                id="sub-owner"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                placeholder="e.g. Engineering & DevOps"
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-billing-email" className="text-xs font-bold text-slate-700">
                Billing Contact Email
              </Label>
              <Input
                id="sub-billing-email"
                type="email"
                value={billingEmail}
                onChange={(e) => setBillingEmail(e.target.value)}
                placeholder="e.g. finance@company.com"
                className="h-9 text-xs rounded-md border-slate-200 bg-slate-50"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sub-notes" className="text-xs font-bold text-slate-700">
              Notes
            </Label>
            <Textarea
              id="sub-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contract details, license scope, cancellation reminders..."
              className="text-xs rounded-md border-slate-200 bg-slate-50"
            />
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-md text-xs font-semibold border-slate-200"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="h-9 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Subscription'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
