import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Plus, Users } from 'lucide-react';
import type { Employee, LeaveRequest } from '../../types';
import { Button } from '../../components/ui/button';
import Pager from '../../components/list/Pager';
import { useServerList } from '../../hooks/useServerList';
import * as leaveApi from '../../services/leave';
import CalendarModule from './CalendarModule';
import BalanceCards from './components/BalanceCards';
import LeaveHistoryList from './components/LeaveHistoryList';
import LeaveRequestDialog from './components/LeaveRequestDialog';
import TeamLeaveMetrics, { type TeamLeaveCounts } from './components/TeamLeaveMetrics';
import TeamLeaveToolbar from './components/TeamLeaveToolbar';
import TeamLeaveTable from './components/TeamLeaveTable';
import LeaveDetailSheet from './components/LeaveDetailSheet';
import LeaveActionDialog from './components/LeaveActionDialog';
import { CorrectionRequestDialog, CorrectionReviewDialog } from './components/CorrectionDialogs';

type TabValue = 'my-leaves' | 'team' | 'calendar';

interface LeaveModuleProps {
  leaveRequests: LeaveRequest[];
  employees: Employee[];
  canApprove: boolean;
  canManageHolidayStatus?: boolean;
  currentEmployeeId?: string | null;
  currentUserId?: string | null;
  onAddLeaveRequest: (request: Omit<LeaveRequest, 'id' | 'createdAt' | 'status' | 'employeeName'>) => Promise<boolean>;
  onActionLeaveRequest: (id: string, status: 'Approved' | 'Rejected', notes: string) => void | Promise<void>;
  onRequestLeaveCorrection: (id: string, reason: string) => Promise<boolean>;
  onActionLeaveCorrection: (id: string, decision: 'Approved' | 'Rejected', notes: string) => Promise<boolean>;
}

const EMPTY_COUNTS: TeamLeaveCounts = { manager: 0, hr: 0, approved: 0, today: 0 };

export default function LeaveModule({
  leaveRequests,
  employees,
  canApprove,
  canManageHolidayStatus = false,
  currentEmployeeId,
  currentUserId,
  onAddLeaveRequest,
  onActionLeaveRequest,
  onRequestLeaveCorrection,
  onActionLeaveCorrection,
}: LeaveModuleProps) {
  const navigate = useNavigate();

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;

  const [activeTab, setActiveTab] = useState<TabValue>('my-leaves');

  const review = useServerList({
    fetcher: ({ page, limit, sortBy, sortOrder, filters }) =>
      leaveApi.listLeavePage({
        page,
        limit,
        sortBy,
        sortOrder,
        status: filters.status || undefined,
        employeeId: filters.employeeId || undefined,
        leaveType: filters.leaveType || undefined,
      }),
    defaultLimit: 10,
    defaultSortBy: 'createdAt',
    defaultSortOrder: 'desc',
  });

  const currentUserEmployeeId = currentEmployeeId ?? '';
  const isManager = Boolean(
    currentUserEmployeeId && employees.some((employee) => employee.reportingManagerId === currentUserEmployeeId),
  );
  const canReview = canApprove || isManager;

  // ── Balances ────────────────────────────────────────────────────────────────
  const [leaveBalance, setLeaveBalance] = useState<leaveApi.LeaveBalance | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const balanceOwnerId = currentEmployeeId ?? currentUserId ?? '';

  useEffect(() => {
    if (!balanceOwnerId) {
      setLeaveBalance(null);
      return;
    }
    let cancelled = false;
    setBalanceLoading(true);
    void leaveApi
      .getLeaveBalance(balanceOwnerId)
      .then((value) => {
        if (!cancelled) setLeaveBalance(value);
      })
      .catch(() => {
        if (!cancelled) setLeaveBalance(null);
      })
      .finally(() => {
        if (!cancelled) setBalanceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [balanceOwnerId, leaveRequests]);

  // ── Team metrics (server-side counts) ───────────────────────────────────────
  const [counts, setCounts] = useState<TeamLeaveCounts>(EMPTY_COUNTS);
  const [countsLoading, setCountsLoading] = useState(false);

  const loadCounts = useCallback(async () => {
    setCountsLoading(true);
    try {
      const [manager, hr, approved, today] = await Promise.all([
        leaveApi.listLeavePage({ page: 1, limit: 1, status: 'Pending Manager Approval' }),
        leaveApi.listLeavePage({ page: 1, limit: 1, status: 'Pending HR Approval' }),
        leaveApi.listLeavePage({ page: 1, limit: 1, status: 'Approved' }),
        leaveApi.listLeavePage({ page: 1, limit: 1, status: 'Approved', from: todayStr, to: todayStr }),
      ]);
      setCounts({
        manager: manager.pagination.totalItems,
        hr: hr.pagination.totalItems,
        approved: approved.pagination.totalItems,
        today: today.pagination.totalItems,
      });
    } catch {
      // Error toast is surfaced by the HTTP layer
    } finally {
      setCountsLoading(false);
    }
  }, [todayStr]);

  useEffect(() => {
    if (!canReview) return;
    void loadCounts();
  }, [canReview, loadCounts, leaveRequests]);

  // ── Dialogs / sheets ────────────────────────────────────────────────────────
  const [requestOpen, setRequestOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<{ id: string; decision: 'Approved' | 'Rejected' } | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [correctionRequestId, setCorrectionRequestId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionAction, setCorrectionAction] = useState<{ id: string; decision: 'Approved' | 'Rejected' } | null>(
    null,
  );
  const [correctionNotes, setCorrectionNotes] = useState('');
  const [correctionBusy, setCorrectionBusy] = useState(false);

  const ownRequestIds = useMemo(
    () => new Set([currentUserEmployeeId, currentUserId].filter(Boolean) as string[]),
    [currentUserEmployeeId, currentUserId],
  );
  const myRequests = useMemo(
    () => leaveRequests.filter((request) => ownRequestIds.has(request.employeeId)),
    [leaveRequests, ownRequestIds],
  );

  const knownRequests = useMemo(() => {
    const map = new Map<string, LeaveRequest>();
    for (const request of leaveRequests) map.set(request.id, request);
    for (const request of review.items) map.set(request.id, request);
    return map;
  }, [leaveRequests, review.items]);

  const detailRequest = detailId ? knownRequests.get(detailId) ?? null : null;
  const actionRequest = actionTarget ? knownRequests.get(actionTarget.id) ?? null : null;

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleSubmitLeave = async (input: {
    startDate: string;
    endDate: string;
    leaveType: LeaveRequest['leaveType'];
    reason: string;
  }): Promise<boolean> => {
    setSubmitting(true);
    const ok = await onAddLeaveRequest({ employeeId: currentUserEmployeeId, ...input });
    setSubmitting(false);
    return ok;
  };

  const openAction = (id: string, decision: 'Approved' | 'Rejected') => {
    setDetailId(null);
    setActionTarget({ id, decision });
    setActionNotes('');
  };

  const confirmAction = async () => {
    if (!actionTarget) return;
    await onActionLeaveRequest(actionTarget.id, actionTarget.decision, actionNotes.trim());
    setActionTarget(null);
    setActionNotes('');
    review.refresh();
  };

  const openCorrectionRequest = (id: string) => {
    setDetailId(null);
    setCorrectionRequestId(id);
    setCorrectionReason('');
  };

  const submitCorrectionRequest = async () => {
    if (!correctionRequestId || correctionReason.trim().length < 3 || correctionBusy) return;
    setCorrectionBusy(true);
    const ok = await onRequestLeaveCorrection(correctionRequestId, correctionReason.trim());
    setCorrectionBusy(false);
    if (!ok) return;
    setCorrectionRequestId(null);
    setCorrectionReason('');
    review.refresh();
  };

  const openCorrectionAction = (id: string, decision: 'Approved' | 'Rejected') => {
    setDetailId(null);
    setCorrectionAction({ id, decision });
    setCorrectionNotes('');
  };

  const submitCorrectionAction = async () => {
    if (!correctionAction || correctionBusy) return;
    setCorrectionBusy(true);
    const ok = await onActionLeaveCorrection(correctionAction.id, correctionAction.decision, correctionNotes.trim());
    setCorrectionBusy(false);
    if (!ok) return;
    setCorrectionAction(null);
    setCorrectionNotes('');
    review.refresh();
  };

  const pendingBadgeCount = counts.manager + counts.hr;

  return (
    <div className="space-y-5">
      {/* Modern Page Header */}
      <div className="flex flex-col gap-4 pb-4 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Human Resources</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-600">Time Off &amp; Absences</span>
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Leave &amp; Absences</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Submit planned time off, check allowance balances, and review multi-stage approvals.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs self-start sm:self-auto px-4"
          onClick={() => setRequestOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Apply for leave
        </Button>
      </div>

      {/* Modern Shadcn Rounded Segmented Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/60 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('my-leaves')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'my-leaves'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          My Absences
        </button>
        {canReview && (
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'team'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Team Requests</span>
            {pendingBadgeCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {pendingBadgeCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('calendar')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'calendar'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Company Calendar</span>
        </button>
      </div>

      {/* Tab 1: My Absences */}
      {activeTab === 'my-leaves' && (
        <div className="space-y-5">
          <BalanceCards balance={leaveBalance} loading={balanceLoading} />

          <LeaveHistoryList
            requests={myRequests}
            onOpen={(id) => setDetailId(id)}
            onRequestCorrection={openCorrectionRequest}
          />
        </div>
      )}

      {/* Tab 2: Team Requests (Managers & HR) */}
      {activeTab === 'team' && canReview && (
        <div className="space-y-4">
          <TeamLeaveMetrics counts={counts} loading={countsLoading} />

          <TeamLeaveToolbar
            employees={employees}
            filters={review.filters}
            onFilterChange={review.setFilter}
            onClear={() => review.setFilters({})}
            total={review.pagination.totalItems}
            loading={review.loading}
          />

          <TeamLeaveTable
            items={review.items}
            loading={review.loading}
            employees={employees}
            canApprove={canApprove}
            currentEmployeeId={currentEmployeeId}
            onOpen={(id) => setDetailId(id)}
            onAct={openAction}
            onCorrectionAction={openCorrectionAction}
          />

          <Pager pagination={review.pagination} page={review.page} onPageChange={review.setPage} />
        </div>
      )}

      {/* Tab 3: Company Calendar */}
      {activeTab === 'calendar' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <CalendarModule
            compact={false}
            enableLeaveSelection={Boolean(currentEmployeeId)}
            canManageHolidayStatus={canManageHolidayStatus}
            onOpenFullCalendar={() => navigate('/calendar')}
          />
        </div>
      )}

      <LeaveRequestDialog
        open={requestOpen}
        onOpenChange={setRequestOpen}
        leaveBalance={leaveBalance}
        todayStr={todayStr}
        submitting={submitting}
        onSubmit={handleSubmitLeave}
      />

      <LeaveDetailSheet
        request={detailRequest}
        employees={employees}
        canApprove={canApprove}
        currentEmployeeId={currentEmployeeId}
        currentUserId={currentUserId}
        onClose={() => setDetailId(null)}
        onAct={openAction}
        onRequestCorrection={openCorrectionRequest}
        onCorrectionAction={openCorrectionAction}
      />

      <LeaveActionDialog
        request={actionRequest}
        decision={actionTarget?.decision ?? null}
        notes={actionNotes}
        onNotesChange={setActionNotes}
        onCancel={() => {
          setActionTarget(null);
          setActionNotes('');
        }}
        onConfirm={() => void confirmAction()}
      />

      <CorrectionRequestDialog
        open={Boolean(correctionRequestId)}
        reason={correctionReason}
        busy={correctionBusy}
        onReasonChange={setCorrectionReason}
        onCancel={() => {
          setCorrectionRequestId(null);
          setCorrectionReason('');
        }}
        onSubmit={() => void submitCorrectionRequest()}
      />

      <CorrectionReviewDialog
        decision={correctionAction?.decision ?? null}
        notes={correctionNotes}
        busy={correctionBusy}
        onNotesChange={setCorrectionNotes}
        onCancel={() => {
          setCorrectionAction(null);
          setCorrectionNotes('');
        }}
        onSubmit={() => void submitCorrectionAction()}
      />
    </div>
  );
}
