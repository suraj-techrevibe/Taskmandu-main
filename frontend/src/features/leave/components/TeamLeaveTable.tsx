import { CalendarDays, Check, ChevronRight, RotateCcw } from 'lucide-react';
import type { Employee, LeaveRequest } from '../../../types';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Skeleton } from '../../../components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import ApprovalStepper from './ApprovalStepper';
import {
  canActOnStage1,
  canActOnStage2,
  formatDate,
  formatDateRange,
  isPendingStatus,
  leaveDayCount,
  leaveStatusMeta,
  leaveTypeMeta,
} from '../leave-status';

interface TeamLeaveTableProps {
  items: LeaveRequest[];
  loading: boolean;
  employees: Employee[];
  canApprove: boolean;
  currentEmployeeId?: string | null;
  onOpen: (id: string) => void;
  onAct: (id: string, decision: 'Approved' | 'Rejected') => void;
  onCorrectionAction: (id: string, decision: 'Approved' | 'Rejected') => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function EmployeeCell({ request, employees }: { request: LeaveRequest; employees: Employee[] }) {
  const employee = employees.find((e) => e.id === request.employeeId);
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700 shadow-2xs">
        {initials(request.employeeName)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-slate-900">{request.employeeName}</p>
        <p className="truncate text-[11px] font-medium text-slate-400">{employee?.designation || employee?.department || 'Staff'}</p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 px-4 text-center shadow-xs">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
        <CalendarDays className="h-6 w-6" />
      </span>
      <p className="mt-3 text-sm font-bold text-slate-800">No requests match this view</p>
      <p className="mt-1 text-xs text-slate-400 max-w-sm">
        Adjust the filters or select “All Requests” to see submissions across approval stages.
      </p>
    </div>
  );
}

function SkeletonRows() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((row) => (
        <TableRow key={row}>
          <TableCell>
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-3.5 w-28 rounded-md" />
                <Skeleton className="h-2.5 w-20 rounded-md" />
              </div>
            </div>
          </TableCell>
          <TableCell>
            <Skeleton className="h-3.5 w-24 rounded-md" />
            <Skeleton className="mt-1 h-2.5 w-16 rounded-md" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-3.5 w-32 rounded-md" />
            <Skeleton className="mt-1 h-2.5 w-20 rounded-md" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-5 w-40 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Skeleton className="ml-auto h-8 w-24 rounded-lg" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

export default function TeamLeaveTable({
  items,
  loading,
  employees,
  canApprove,
  currentEmployeeId,
  onOpen,
  onAct,
  onCorrectionAction,
}: TeamLeaveTableProps) {
  if (!loading && items.length === 0) return <EmptyState />;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Desktop table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Employee</TableHead>
              <TableHead className="w-[180px]">Leave Type</TableHead>
              <TableHead className="w-[200px]">Dates &amp; Duration</TableHead>
              <TableHead className="w-[240px]">Approval Workflow</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <SkeletonRows />
            ) : (
              items.map((request) => {
                const type = leaveTypeMeta(request.leaveType);
                const status = leaveStatusMeta(request.status);
                const stage1 = canActOnStage1(request, { canApprove, currentEmployeeId });
                const stage2 = canActOnStage2(request, canApprove);
                const correctionPending = request.correctionStatus === 'PENDING';
                const days = leaveDayCount(request);

                return (
                  <TableRow
                    key={request.id}
                    onClick={() => onOpen(request.id)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <EmployeeCell request={request} employees={employees} />
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <type.Icon className={`h-4 w-4 shrink-0 ${type.iconClass}`} />
                        <span className="font-bold text-slate-900">{type.label}</span>
                      </div>
                      {request.reason && (
                        <p className="mt-1 line-clamp-1 max-w-[220px] text-xs text-slate-500" title={request.reason}>
                          “{request.reason}”
                        </p>
                      )}
                    </TableCell>

                    <TableCell>
                      <p className="font-semibold text-slate-800">
                        {formatDateRange(request.startDate, request.endDate)}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {days} working day{days === 1 ? '' : 's'} · Sub: {formatDate(request.createdAt.slice(0, 10))}
                      </p>
                    </TableCell>

                    <TableCell>
                      <ApprovalStepper req={request} />
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <Badge variant={status.variant} className="rounded-full px-2.5 py-0.5 text-[10px] uppercase font-bold">
                          {status.label}
                        </Badge>
                        {correctionPending && (
                          <span className="rounded-full bg-amber-50 border border-amber-300 px-2 py-0.2 text-[9px] font-bold text-amber-900 uppercase">
                            Correction Pending
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div
                        className="inline-flex items-center justify-end gap-1.5"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {correctionPending && canApprove ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg gap-1 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                              onClick={() => onCorrectionAction(request.id, 'Approved')}
                            >
                              <RotateCcw className="h-3 w-3" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              onClick={() => onCorrectionAction(request.id, 'Rejected')}
                            >
                              Reject
                            </Button>
                          </>
                        ) : stage1 ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg gap-1 border-amber-300 bg-amber-50/80 px-3 text-xs font-bold text-amber-900 hover:bg-amber-100 shadow-2xs"
                              onClick={() => onAct(request.id, 'Approved')}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Pass to HR
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 rounded-lg px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              onClick={() => onAct(request.id, 'Rejected')}
                            >
                              Decline
                            </Button>
                          </>
                        ) : stage2 ? (
                          <>
                            <Button
                              size="sm"
                              className="h-8 rounded-lg gap-1 bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 shadow-2xs"
                              onClick={() => onAct(request.id, 'Approved')}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 rounded-lg px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              onClick={() => onAct(request.id, 'Rejected')}
                            >
                              Decline
                            </Button>
                          </>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">
                            {isPendingStatus(request.status) ? 'Awaiting review' : 'Actioned'}
                          </span>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700 ml-1"
                          onClick={() => onOpen(request.id)}
                          aria-label="View request details"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {loading
          ? [0, 1, 2].map((i) => (
              <div key={i} className="space-y-2 p-4">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-48 rounded-md" />
                <Skeleton className="h-5 w-40 rounded-full" />
              </div>
            ))
          : items.map((request) => {
              const type = leaveTypeMeta(request.leaveType);
              const status = leaveStatusMeta(request.status);
              const stage1 = canActOnStage1(request, { canApprove, currentEmployeeId });
              const stage2 = canActOnStage2(request, canApprove);
              const correctionPending = request.correctionStatus === 'PENDING';
              const days = leaveDayCount(request);

              return (
                <div key={request.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <EmployeeCell request={request} employees={employees} />
                    <Badge variant={status.variant} className="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                      {status.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <type.Icon className={`h-4 w-4 ${type.iconClass}`} />
                    {type.label} · {formatDateRange(request.startDate, request.endDate)} · {days}d
                  </div>
                  {request.reason && (
                    <p className="line-clamp-2 text-xs text-slate-500">“{request.reason}”</p>
                  )}
                  <div>
                    <ApprovalStepper req={request} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {correctionPending && canApprove ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-lg gap-1 px-3 text-xs text-indigo-700"
                          onClick={() => onCorrectionAction(request.id, 'Approved')}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-lg px-3 text-xs text-rose-700"
                          onClick={() => onCorrectionAction(request.id, 'Rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    ) : stage1 ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-lg gap-1 border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900"
                          onClick={() => onAct(request.id, 'Approved')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Pass to HR
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 rounded-lg px-2.5 text-xs font-semibold text-rose-600"
                          onClick={() => onAct(request.id, 'Rejected')}
                        >
                          Decline
                        </Button>
                      </>
                    ) : stage2 ? (
                      <>
                        <Button
                          size="sm"
                          className="h-8 rounded-lg gap-1 bg-emerald-600 px-3 text-xs font-bold text-white"
                          onClick={() => onAct(request.id, 'Approved')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 rounded-lg px-2.5 text-xs font-semibold text-rose-600"
                          onClick={() => onAct(request.id, 'Rejected')}
                        >
                          Decline
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">
                        {isPendingStatus(request.status) ? 'Awaiting review' : 'Actioned'}
                      </span>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto h-8 rounded-lg px-2.5 text-xs text-slate-600 gap-1"
                      onClick={() => onOpen(request.id)}
                    >
                      <span>Details</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
      </div>
    </div>
  );
}
