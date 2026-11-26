import { useMemo, useState } from 'react';
import { ChevronRight, RotateCcw, Umbrella } from 'lucide-react';
import type { LeaveRequest } from '../../../types';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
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
  canRequestCorrection,
  formatDate,
  formatDateRange,
  isPendingStatus,
  leaveDayCount,
  leaveStatusMeta,
  leaveTypeMeta,
} from '../leave-status';

type HistoryFilter = 'all' | 'pending' | 'approved' | 'rejected';

const FILTERS: Array<{ key: HistoryFilter; label: string }> = [
  { key: 'all', label: 'All Requests' },
  { key: 'pending', label: 'In Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

interface LeaveHistoryListProps {
  requests: LeaveRequest[];
  onOpen: (id: string) => void;
  onRequestCorrection: (id: string) => void;
}

function CorrectionHint({ request }: { request: LeaveRequest }) {
  if (request.correctionStatus === 'PENDING') {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
        Correction pending review
      </span>
    );
  }
  if (request.correctionStatus === 'APPROVED') {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
        Leave cancelled · balance restored
      </span>
    );
  }
  if (request.correctionStatus === 'REJECTED') {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
        Correction rejected{request.correctionNotes ? `: ${request.correctionNotes}` : ''}
      </span>
    );
  }
  return null;
}

export default function LeaveHistoryList({ requests, onOpen, onRequestCorrection }: LeaveHistoryListProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const counts = useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((r) => isPendingStatus(r.status) || r.correctionStatus === 'PENDING').length,
      approved: requests.filter((r) => r.status === 'Approved').length,
      rejected: requests.filter((r) => r.status === 'Rejected').length,
    }),
    [requests],
  );

  const visible = useMemo(() => {
    if (filter === 'all') return requests;
    if (filter === 'pending') {
      return requests.filter((r) => isPendingStatus(r.status) || r.correctionStatus === 'PENDING');
    }
    if (filter === 'approved') return requests.filter((r) => r.status === 'Approved');
    return requests.filter((r) => r.status === 'Rejected');
  }, [filter, requests]);

  return (
    <div className="space-y-3.5">
      {/* Top Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">My Absence History</h3>
          <p className="text-xs text-slate-500">Track all your submitted requests and their approval status.</p>
        </div>
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-slate-100 border border-slate-200/60">
          {FILTERS.map(({ key, label }) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-slate-100 text-slate-800' : 'bg-slate-200/60 text-slate-500'
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 px-4 text-center shadow-xs">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
            <Umbrella className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-bold text-slate-800">No requests in this view</p>
          <p className="mt-1 text-xs text-slate-400 max-w-sm">
            {filter === 'all'
              ? 'Click “Apply for leave” to submit an absence request.'
              : 'Select “All Requests” to see your full request history.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Leave Type</TableHead>
                  <TableHead className="w-[200px]">Dates &amp; Duration</TableHead>
                  <TableHead className="w-[220px]">Approval Workflow</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead>Reason / Notes</TableHead>
                  <TableHead className="text-right w-[110px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((request) => {
                  const type = leaveTypeMeta(request.leaveType);
                  const status = leaveStatusMeta(request.status);
                  const days = leaveDayCount(request);

                  return (
                    <TableRow
                      key={request.id}
                      onClick={() => onOpen(request.id)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className={`grid h-8 w-8 place-items-center rounded-xl border ${type.chipClass}`}>
                            <type.Icon className="h-4 w-4" />
                          </span>
                          <span className="font-bold text-slate-900">{type.label}</span>
                        </div>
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
                      </TableCell>

                      <TableCell>
                        <Badge variant={status.variant} className="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                          {status.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="max-w-[240px]">
                        <p className="line-clamp-2 text-xs text-slate-600" title={request.reason}>
                          {request.reason || '—'}
                        </p>
                        <div className="mt-1">
                          <CorrectionHint request={request} />
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canRequestCorrection(request) && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg gap-1 px-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                onRequestCorrection(request.id);
                              }}
                            >
                              <RotateCcw className="h-3 w-3" />
                              Cancel
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700"
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpen(request.id);
                            }}
                            aria-label="View details"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {visible.map((request) => {
              const type = leaveTypeMeta(request.leaveType);
              const status = leaveStatusMeta(request.status);
              const days = leaveDayCount(request);

              return (
                <div
                  key={request.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpen(request.id)}
                  className="p-4 space-y-3 cursor-pointer transition hover:bg-slate-50/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`grid h-8 w-8 place-items-center rounded-xl border ${type.chipClass}`}>
                        <type.Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{type.label}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDateRange(request.startDate, request.endDate)} · {days}d
                        </p>
                      </div>
                    </div>
                    <Badge variant={status.variant} className="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                      {status.label}
                    </Badge>
                  </div>

                  <div>
                    <ApprovalStepper req={request} />
                  </div>

                  {request.reason && (
                    <p className="line-clamp-2 text-xs text-slate-600">“{request.reason}”</p>
                  )}

                  <div>
                    <CorrectionHint request={request} />
                  </div>

                  {canRequestCorrection(request) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1 h-8 rounded-lg gap-1 px-3 text-xs text-indigo-700 hover:bg-indigo-50"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRequestCorrection(request.id);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Request cancellation
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
