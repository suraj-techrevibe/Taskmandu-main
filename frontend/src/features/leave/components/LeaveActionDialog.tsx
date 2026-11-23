import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Info, Loader2 } from 'lucide-react';
import type { LeaveRequest } from '../../../types';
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
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { formatDateRange, isStage1Pending, leaveDayCount, leaveTypeMeta } from '../leave-status';

interface LeaveActionDialogProps {
  request: LeaveRequest | null;
  decision: 'Approved' | 'Rejected' | null;
  notes: string;
  onNotesChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}

export default function LeaveActionDialog({
  request,
  decision,
  notes,
  onNotesChange,
  onCancel,
  onConfirm,
  busy = false,
}: LeaveActionDialogProps) {
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!request) setTouched(false);
  }, [request]);

  const open = Boolean(request && decision);
  if (!request || !decision) {
    return <Dialog open={false} onOpenChange={() => undefined} />;
  }

  const stage1 = isStage1Pending(request);
  const type = leaveTypeMeta(request.leaveType);
  const approving = decision === 'Approved';
  const requiresNote = decision === 'Rejected';
  const noteMissing = requiresNote && notes.trim().length < 3;

  const title = stage1
    ? approving
      ? 'Pass to HR (Stage 1)'
      : 'Decline request (Stage 1)'
    : approving
    ? 'Final HR approval (Stage 2)'
    : 'Decline request (Stage 2)';

  const description = stage1
    ? approving
      ? 'The request moves to HR for final sign-off. Attendance and rosters stay untouched until then.'
      : 'This immediately rejects the request. No leave is deducted.'
    : approving
    ? 'This is the final step: leave balance is deducted, attendance is marked, and the employee is freed from rosters.'
    : 'This rejects the request after manager review. No leave is deducted.';

  const confirmLabel = approving ? (stage1 ? 'Pass to HR' : 'Confirm final approval') : 'Confirm decline';
  const confirmClass = approving
    ? stage1
      ? 'bg-amber-500 hover:bg-amber-600'
      : 'bg-emerald-600 hover:bg-emerald-700'
    : 'bg-rose-600 hover:bg-rose-700';

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onCancel() : undefined)}>
      <DialogContent className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900">{title}</DialogTitle>
          <DialogDescription className="text-xs text-slate-500">{description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-sm font-bold text-slate-900">{request.employeeName}</p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600">
            <type.Icon className={`h-4 w-4 ${type.iconClass}`} />
            {type.label}
            <span className="text-slate-300">•</span>
            {formatDateRange(request.startDate, request.endDate)}
            <span className="text-slate-300">•</span>
            {leaveDayCount(request)} day{leaveDayCount(request) === 1 ? '' : 's'}
          </p>
          {request.reason && <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">“{request.reason}”</p>}
        </div>

        {!stage1 && (request.managerApproval?.notes || request.managerNotes) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
              Manager review (Stage 1)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              “{request.managerApproval?.notes || request.managerNotes}”
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="leave-action-notes" className="text-xs font-semibold">
            {stage1 ? 'Manager notes' : 'HR review notes'}
            {requiresNote && <span className="ml-1 text-rose-600">*</span>}
          </Label>
          <Textarea
            id="leave-action-notes"
            rows={3}
            value={notes}
            onChange={(event) => {
              setTouched(true);
              onNotesChange(event.target.value);
            }}
            onBlur={() => setTouched(true)}
            placeholder={
              approving
                ? stage1
                  ? 'e.g. Team coverage confirmed, forwarding to HR…'
                  : 'e.g. Balance verified, approved…'
                : 'Give a short reason for declining this request…'
            }
            aria-invalid={touched && noteMissing}
            className="rounded-xl resize-none text-xs"
          />
          {touched && noteMissing && (
            <p className="text-xs font-semibold text-rose-600">
              A short reason is required when declining a request.
            </p>
          )}
        </div>

        <Alert variant={approving && !stage1 ? 'warning' : 'info'} className="rounded-xl">
          {approving && !stage1 ? <AlertTriangle className="h-4 w-4" /> : <Info className="h-4 w-4" />}
          <AlertDescription className="text-xs">
            {stage1
              ? 'Stage 1 does not change balances, attendance, or rosters.'
              : approving
              ? 'Final approval writes attendance leave rows and removes the employee from affected rosters.'
              : 'Declining keeps the employee’s existing shifts and balance intact.'}
          </AlertDescription>
        </Alert>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={busy} className="rounded-xl h-10 text-xs">
            Cancel
          </Button>
          <Button
            className={`rounded-xl h-10 gap-1.5 text-xs font-bold text-white shadow-xs ${confirmClass}`}
            onClick={onConfirm}
            disabled={busy || noteMissing}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {busy ? 'Saving…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
