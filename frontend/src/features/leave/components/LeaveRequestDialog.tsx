import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarRange, CheckCircle2, Loader2, Plane } from 'lucide-react';
import type { LeaveRequest } from '../../../types';
import { calculateLeaveDays, type LeaveCalculation } from '../../../services/calendar';
import type { LeaveBalance, LeaveType } from '../../../services/leave';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Button } from '../../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { Textarea } from '../../../components/ui/textarea';
import { inclusiveDays } from '../leave-status';

const LEAVE_TYPES: LeaveType[] = [
  'Annual Leave',
  'Sick Leave',
  'Casual Leave',
  'Maternity/Paternity Leave',
  'Unpaid Leave',
];

interface LeaveRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaveBalance: LeaveBalance | null;
  todayStr: string;
  submitting: boolean;
  onSubmit: (input: { startDate: string; endDate: string; leaveType: LeaveType; reason: string }) => Promise<boolean>;
}

export default function LeaveRequestDialog({
  open,
  onOpenChange,
  leaveBalance,
  todayStr,
  submitting,
  onSubmit,
}: LeaveRequestDialogProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('Annual Leave');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<LeaveCalculation | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (open) return;
    setStartDate('');
    setEndDate('');
    setLeaveType('Annual Leave');
    setReason('');
    setError('');
    setPreview(null);
  }, [open]);

  useEffect(() => {
    if (!startDate || !endDate || endDate < startDate) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    void calculateLeaveDays(startDate, endDate)
      .then((value) => {
        if (!cancelled) setPreview(value);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate]);

  const remainingForType = !leaveBalance
    ? null
    : leaveType === 'Annual Leave'
    ? leaveBalance.remainingAnnualLeave
    : leaveType === 'Sick Leave'
    ? leaveBalance.remainingSickLeave
    : leaveType === 'Casual Leave'
    ? leaveBalance.remainingCasualLeave
    : null;

  const exceedsBalance =
    remainingForType !== null && preview !== null && preview.netDeductibleDays > remainingForType;

  const handleSubmit = async () => {
    setError('');
    if (!startDate || !endDate) {
      setError('Select both a start and an end date.');
      return;
    }
    if (endDate < startDate) {
      setError('The end date must be on or after the start date.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a reason so your manager and HR can review the request.');
      return;
    }
    if (exceedsBalance) {
      setError('This request exceeds your available balance for the selected leave type.');
      return;
    }
    const ok = await onSubmit({ startDate, endDate, leaveType, reason: reason.trim() });
    if (ok) onOpenChange(false);
  };

  const selectedDays = startDate && endDate && endDate >= startDate ? inclusiveDays(startDate, endDate) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-2xs">
              <Plane className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">Apply for Leave</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Submit an absence request for Line Manager &amp; HR review.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Leave Type Selector */}
          <div className="space-y-1.5">
            <Label htmlFor="leave-type" className="text-xs font-semibold text-slate-700">Leave Category</Label>
            <Select value={leaveType} onValueChange={(value) => setLeaveType(value as LeaveType)}>
              <SelectTrigger id="leave-type" className="h-10 rounded-xl text-xs border-slate-200">
                <SelectValue placeholder="Select leave category" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {LEAVE_TYPES.map((type) => {
                  const remaining =
                    !leaveBalance
                      ? null
                      : type === 'Annual Leave'
                      ? leaveBalance.remainingAnnualLeave
                      : type === 'Sick Leave'
                      ? leaveBalance.remainingSickLeave
                      : type === 'Casual Leave'
                      ? leaveBalance.remainingCasualLeave
                      : null;
                  return (
                    <SelectItem key={type} value={type} disabled={remaining === 0} className="text-xs rounded-lg">
                      <span>{type}</span>
                      {remaining !== null && (
                        <span className="ml-1 text-slate-400 font-medium">({remaining} days left)</span>
                      )}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Date Range Selection */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="leave-start" className="text-xs font-semibold text-slate-700">Start Date</Label>
              <Input
                id="leave-start"
                type="date"
                value={startDate}
                min={todayStr}
                onChange={(event) => setStartDate(event.target.value)}
                className="h-10 rounded-xl text-xs border-slate-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="leave-end" className="text-xs font-semibold text-slate-700">End Date</Label>
              <Input
                id="leave-end"
                type="date"
                value={endDate}
                min={startDate || todayStr}
                onChange={(event) => setEndDate(event.target.value)}
                className="h-10 rounded-xl text-xs border-slate-200"
              />
            </div>
          </div>

          {/* Live Deduction Calculation Widget */}
          {startDate && endDate && endDate >= startDate && (
            <div
              className={`rounded-xl border p-4 text-xs transition-colors ${
                exceedsBalance
                  ? 'border-rose-200 bg-rose-50/70 text-rose-900'
                  : 'border-slate-200 bg-slate-50/70 text-slate-800'
              }`}
            >
              {preview ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <CalendarRange className="h-4 w-4 text-slate-400" />
                      <span>{preview.totalSelectedDays} calendar days</span>
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Excluded: {preview.excludedHolidays.length} holiday, {preview.weeklyOffs} weekend
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Net Deductible:
                    </span>
                    <span className="text-base font-extrabold text-slate-900 tabular-nums">
                      {preview.netDeductibleDays} working day{preview.netDeductibleDays === 1 ? '' : 's'}
                    </span>
                  </div>

                  {remainingForType !== null && (
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
                      <span>Available balance: <b>{remainingForType} days</b></span>
                      <span>
                        Balance after: <b className={exceedsBalance ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                          {remainingForType - preview.netDeductibleDays} days
                        </b>
                      </span>
                    </div>
                  )}

                  {exceedsBalance && (
                    <p className="flex items-center gap-1 font-bold text-rose-700 text-xs pt-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Exceeds your available {leaveType} balance.</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="font-medium text-slate-500 text-xs">
                  {previewLoading ? 'Calculating deductible working days…' : `${selectedDays} day(s) selected`}
                </p>
              )}
            </div>
          )}

          {/* Reason Textarea */}
          <div className="space-y-1.5">
            <Label htmlFor="leave-reason" className="text-xs font-semibold text-slate-700">Reason</Label>
            <Textarea
              id="leave-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g., Annual family trip, medical consultation, personal appointment…"
              className="resize-none rounded-xl text-xs border-slate-200"
            />
          </div>

          {error && (
            <Alert variant="destructive" className="rounded-xl py-2.5">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting} className="h-10 rounded-xl text-xs font-semibold">
            Cancel
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={submitting || exceedsBalance}
            className="h-10 rounded-xl gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {submitting ? 'Submitting…' : 'Submit Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
