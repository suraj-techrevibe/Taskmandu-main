import { CalendarDays, Check, Clock3, RotateCcw, X } from 'lucide-react';
import type { Employee, LeaveRequest } from '../../../types';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Separator } from '../../../components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../../../components/ui/sheet';
import ApprovalStepper from './ApprovalStepper';
import {
  canActOnStage1,
  canActOnStage2,
  canRequestCorrection,
  formatDate,
  formatDateRange,
  leaveDayCount,
  leaveStatusMeta,
  leaveTypeMeta,
} from '../leave-status';

interface LeaveDetailSheetProps {
  request: LeaveRequest | null;
  employees: Employee[];
  canApprove: boolean;
  currentEmployeeId?: string | null;
  currentUserId?: string | null;
  onClose: () => void;
  onAct: (id: string, decision: 'Approved' | 'Rejected') => void;
  onRequestCorrection: (id: string) => void;
  onCorrectionAction: (id: string, decision: 'Approved' | 'Rejected') => void;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 shadow-2xs">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-xs font-bold text-slate-800">{value}</p>
    </div>
  );
}

function ApprovalRow({
  icon,
  title,
  subtitle,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  tone: 'done' | 'pending' | 'rejected' | 'skipped';
}) {
  const toneClass =
    tone === 'done'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : tone === 'rejected'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : tone === 'pending'
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : 'border-slate-200 bg-slate-100 text-slate-500';

  return (
    <div className="flex items-start gap-2.5">
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${toneClass}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-800">{title}</p>
        {subtitle && <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function LeaveDetailSheet({
  request,
  employees,
  canApprove,
  currentEmployeeId,
  currentUserId,
  onClose,
  onAct,
  onRequestCorrection,
  onCorrectionAction,
}: LeaveDetailSheetProps) {
  const employee = request ? employees.find((e) => e.id === request.employeeId) : undefined;
  const type = request ? leaveTypeMeta(request.leaveType) : null;
  const status = request ? leaveStatusMeta(request.status) : null;
  const stage1 = request ? canActOnStage1(request, { canApprove, currentEmployeeId }) : false;
  const stage2 = request ? canActOnStage2(request, canApprove) : false;
  const correctionPending = request?.correctionStatus === 'PENDING';
  const ownIds = new Set([currentEmployeeId, currentUserId].filter(Boolean) as string[]);
  const isOwn = Boolean(request && ownIds.has(request.employeeId));

  return (
    <Sheet open={Boolean(request)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md border-l border-slate-200 bg-white">
        {request && status && type && (
          <div className="flex h-full flex-col overflow-y-auto">
            <SheetHeader className="border-b border-slate-100 p-5 pr-12 bg-slate-50/50">
              <SheetTitle className="text-base font-bold text-slate-900">{request.employeeName}</SheetTitle>
              <SheetDescription className="text-xs text-slate-500">
                {employee?.designation || employee?.department || 'Staff'}
              </SheetDescription>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <Badge variant={status.variant}>{status.label}</Badge>
                <Badge variant="outline" className="gap-1.5">
                  <type.Icon className={`h-3 w-3 ${type.iconClass}`} />
                  {type.label}
                </Badge>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-5 p-5">
              <div className="grid grid-cols-2 gap-2.5">
                <Fact label="Dates" value={formatDateRange(request.startDate, request.endDate)} />
                <Fact
                  label="Deducted"
                  value={`${leaveDayCount(request)} day${leaveDayCount(request) === 1 ? '' : 's'}`}
                />
                <Fact label="Submitted" value={formatDate(request.createdAt.slice(0, 10))} />
                <Fact label="Request ID" value={`#${request.id.slice(-6)}`} />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Reason</p>
                <p className="mt-1 rounded-xl border border-slate-200 bg-slate-50/30 p-3.5 text-xs leading-relaxed text-slate-700">
                  {request.reason || 'No reason provided.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Approval Timeline (2-Stage)
                </p>
                <div className="space-y-3">
                  <ApprovalRow
                    icon={
                      request.managerApproval?.status === 'APPROVED' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : request.managerApproval?.status === 'SKIPPED' ? (
                        <X className="h-3.5 w-3.5" />
                      ) : (
                        <Clock3 className="h-3.5 w-3.5" />
                      )
                    }
                    title="Stage 1 · Line manager recommendation"
                    subtitle={
                      request.managerApproval?.status === 'SKIPPED'
                        ? 'Skipped — no reporting manager assigned'
                        : request.managerApproval?.status === 'APPROVED'
                        ? `Approved by ${request.managerApproval.actionedByName || 'manager'}${
                            request.managerApproval.notes ? ` — "${request.managerApproval.notes}"` : ''
                          }`
                        : request.managerApproval?.status === 'REJECTED'
                        ? `Rejected by ${request.managerApproval.actionedByName || 'manager'}${
                            request.managerApproval.notes ? ` — "${request.managerApproval.notes}"` : ''
                          }`
                        : 'Awaiting line manager review'
                    }
                    tone={
                      request.managerApproval?.status === 'APPROVED'
                        ? 'done'
                        : request.managerApproval?.status === 'REJECTED'
                        ? 'rejected'
                        : request.managerApproval?.status === 'SKIPPED'
                        ? 'skipped'
                        : 'pending'
                    }
                  />
                  <ApprovalRow
                    icon={
                      request.hrApproval?.status === 'APPROVED' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : request.hrApproval?.status === 'REJECTED' ? (
                        <X className="h-3.5 w-3.5" />
                      ) : (
                        <Clock3 className="h-3.5 w-3.5" />
                      )
                    }
                    title="Stage 2 · HR final sign-off"
                    subtitle={
                      request.hrApproval?.status === 'APPROVED'
                        ? `Approved by ${request.hrApproval.actionedByName || 'HR'}${
                            request.hrApproval.notes ? ` — "${request.hrApproval.notes}"` : ''
                          }`
                        : request.hrApproval?.status === 'REJECTED'
                        ? `Rejected by ${request.hrApproval.actionedByName || 'HR'}${
                            request.hrApproval.notes ? ` — "${request.hrApproval.notes}"` : ''
                          }`
                        : 'Awaiting HR final approval'
                    }
                    tone={
                      request.hrApproval?.status === 'APPROVED'
                        ? 'done'
                        : request.hrApproval?.status === 'REJECTED'
                        ? 'rejected'
                        : 'pending'
                    }
                  />
                </div>
                <div className="pt-2 border-t border-slate-200/80">
                  <ApprovalStepper req={request} size="md" />
                </div>
              </div>

              {request.correctionStatus && request.correctionStatus !== 'NONE' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Correction request
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    Status: {request.correctionStatus.toLowerCase()}
                  </p>
                  {request.correctionReason && (
                    <p className="mt-1 text-xs text-slate-600">“{request.correctionReason}”</p>
                  )}
                  {request.correctionNotes && (
                    <p className="mt-1 text-xs text-slate-500">Reviewer: {request.correctionNotes}</p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-4 bg-slate-50/50">
              {correctionPending && canApprove ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl h-10 text-xs text-rose-700 hover:bg-rose-50"
                    onClick={() => onCorrectionAction(request.id, 'Rejected')}
                  >
                    Reject correction
                  </Button>
                  <Button className="flex-1 rounded-xl h-10 text-xs bg-indigo-600 hover:bg-indigo-700" onClick={() => onCorrectionAction(request.id, 'Approved')}>
                    Approve correction
                  </Button>
                </div>
              ) : stage1 ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl h-10 text-xs text-rose-700 hover:bg-rose-50"
                    onClick={() => onAct(request.id, 'Rejected')}
                  >
                    <X className="h-4 w-4" />
                    Decline
                  </Button>
                  <Button
                    className="flex-1 rounded-xl h-10 text-xs bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                    onClick={() => onAct(request.id, 'Approved')}
                  >
                    <Check className="h-4 w-4" />
                    Pass to HR
                  </Button>
                </div>
              ) : stage2 ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl h-10 text-xs text-rose-700 hover:bg-rose-50"
                    onClick={() => onAct(request.id, 'Rejected')}
                  >
                    <X className="h-4 w-4" />
                    Decline
                  </Button>
                  <Button
                    className="flex-1 rounded-xl h-10 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    onClick={() => onAct(request.id, 'Approved')}
                  >
                    <Check className="h-4 w-4" />
                    Final approve
                  </Button>
                </div>
              ) : isOwn && canRequestCorrection(request) ? (
                <Button
                  variant="outline"
                  className="w-full rounded-xl h-10 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                  onClick={() => onRequestCorrection(request.id)}
                >
                  <RotateCcw className="h-4 w-4" />
                  Request cancellation / correction
                </Button>
              ) : (
                <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {request.status === 'Approved'
                    ? 'Approved — no further action needed'
                    : request.status === 'Rejected'
                    ? 'Rejected — request closed'
                    : 'Waiting for the next reviewer'}
                </p>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
