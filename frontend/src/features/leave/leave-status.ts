import {
  Baby,
  Briefcase,
  HeartPulse,
  Plane,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';
import type { LeaveRequest } from '../../types';
import type { BadgeProps } from '../../components/ui/badge';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export interface LeaveStatusMeta {
  /** Human friendly label used in badges and tables. */
  label: string;
  variant: BadgeVariant;
  /** Tailwind class for a small status dot. */
  dotClass: string;
}

const STATUS_META: Record<LeaveRequest['status'], LeaveStatusMeta> = {
  Pending: { label: 'Pending', variant: 'warning', dotClass: 'bg-amber-500' },
  'Pending Manager Approval': { label: 'Awaiting manager', variant: 'warning', dotClass: 'bg-amber-500' },
  'Pending HR Approval': { label: 'Awaiting HR', variant: 'info', dotClass: 'bg-sky-500' },
  Approved: { label: 'Approved', variant: 'success', dotClass: 'bg-emerald-500' },
  Rejected: { label: 'Rejected', variant: 'destructive', dotClass: 'bg-rose-500' },
  Cancelled: { label: 'Cancelled', variant: 'secondary', dotClass: 'bg-slate-400' },
};

export function leaveStatusMeta(status: LeaveRequest['status']): LeaveStatusMeta {
  return STATUS_META[status] ?? { label: status, variant: 'outline', dotClass: 'bg-slate-400' };
}

export interface LeaveTypeMeta {
  label: string;
  Icon: LucideIcon;
  iconClass: string;
  chipClass: string;
}

const TYPE_META: Record<LeaveRequest['leaveType'], LeaveTypeMeta> = {
  'Annual Leave': {
    label: 'Annual leave',
    Icon: Plane,
    iconClass: 'text-emerald-500',
    chipClass: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  'Sick Leave': {
    label: 'Sick leave',
    Icon: HeartPulse,
    iconClass: 'text-rose-500',
    chipClass: 'bg-rose-50 text-rose-700 border-rose-100',
  },
  'Casual Leave': {
    label: 'Casual leave',
    Icon: Umbrella,
    iconClass: 'text-blue-500',
    chipClass: 'bg-blue-50 text-blue-700 border-blue-100',
  },
  'Maternity/Paternity Leave': {
    label: 'Maternity / paternity',
    Icon: Baby,
    iconClass: 'text-violet-500',
    chipClass: 'bg-violet-50 text-violet-700 border-violet-100',
  },
  'Unpaid Leave': {
    label: 'Unpaid leave',
    Icon: Briefcase,
    iconClass: 'text-slate-500',
    chipClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function leaveTypeMeta(type: LeaveRequest['leaveType']): LeaveTypeMeta {
  return TYPE_META[type] ?? {
    label: type,
    Icon: Briefcase,
    iconClass: 'text-slate-500',
    chipClass: 'bg-slate-100 text-slate-600 border-slate-200',
  };
}

/** Inclusive calendar days between two YYYY-MM-DD strings. */
export function inclusiveDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Number.isFinite(diff) ? Math.max(1, diff + 1) : 0;
}

/**
 * Net deductible days when the backend calculated them, otherwise the raw
 * inclusive range. Keeps the number shown next to a request consistent with
 * the balance deduction.
 */
export function leaveDayCount(req: Pick<LeaveRequest, 'startDate' | 'endDate' | 'netDeductibleDays'>): number {
  if (typeof req.netDeductibleDays === 'number') return req.netDeductibleDays;
  return inclusiveDays(req.startDate, req.endDate);
}

export function formatDate(value: string): string {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateRange(start: string, end: string): string {
  if (!start || !end) return '';
  if (start === end) return formatDate(start);
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${start} – ${end}`;
  const sameYear = s.getFullYear() === e.getFullYear();
  const startLabel = s.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
  const endLabel = e.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

export function isPendingStatus(status: LeaveRequest['status']): boolean {
  return status === 'Pending' || status === 'Pending Manager Approval' || status === 'Pending HR Approval';
}

export type ApprovalStageState = 'approved' | 'rejected' | 'skipped' | 'pending' | 'queued' | 'not-reached';

/**
 * Stage 1 (line manager) state. Falls back to the overall status so legacy
 * records created before two-stage tracking still render correctly.
 */
export function managerStageState(req: LeaveRequest): ApprovalStageState {
  if (req.managerApproval?.status === 'SKIPPED') return 'skipped';
  if (req.managerApproval?.status === 'REJECTED') return 'rejected';
  if (req.managerApproval?.status === 'APPROVED') return 'approved';
  if (req.status === 'Approved' || req.status === 'Pending HR Approval') return 'approved';
  if (req.status === 'Rejected' && req.stage === 'STAGE_1_MANAGER') return 'rejected';
  return 'pending';
}

/** Stage 2 (HR) state. Falls back to the overall status for legacy records. */
export function hrStageState(req: LeaveRequest): ApprovalStageState {
  if (req.hrApproval?.status === 'REJECTED') return 'rejected';
  if (req.hrApproval?.status === 'APPROVED') return 'approved';
  if (req.status === 'Approved') return 'approved';
  if (req.status === 'Rejected') {
    if (req.stage === 'STAGE_2_HR' || managerStageState(req) === 'approved') return 'rejected';
    return 'not-reached';
  }
  if (req.status === 'Pending HR Approval' || req.stage === 'STAGE_2_HR') return 'pending';
  return 'queued';
}

/** Stage 1 (line manager) is still waiting for a decision. */
export function isStage1Pending(req: LeaveRequest): boolean {
  return req.status === 'Pending Manager Approval' || (req.status === 'Pending' && req.stage !== 'STAGE_2_HR');
}

/** Stage 2 (HR) is still waiting for a decision. */
export function isStage2Pending(req: LeaveRequest): boolean {
  return req.status === 'Pending HR Approval' || (req.status === 'Pending' && req.stage === 'STAGE_2_HR');
}

export function canActOnStage1(
  req: LeaveRequest,
  opts: { canApprove: boolean; currentEmployeeId?: string | null },
): boolean {
  if (!isStage1Pending(req)) return false;
  return opts.canApprove || Boolean(opts.currentEmployeeId && req.reportingManagerId === opts.currentEmployeeId);
}

export function canActOnStage2(req: LeaveRequest, canApprove: boolean): boolean {
  return isStage2Pending(req) && canApprove;
}

/** `Approved` leaves that have not already been cancelled through a correction. */
export function canRequestCorrection(req: LeaveRequest): boolean {
  return req.status === 'Approved' && req.correctionStatus !== 'PENDING' && req.correctionStatus !== 'APPROVED';
}
