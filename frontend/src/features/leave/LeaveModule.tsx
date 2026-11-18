import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Employee, LeaveRequest } from '../../types';
import {
  Calendar,
  Check,
  X,
  Plus,
  Clock,
  FileText,
  AlertTriangle,
  Umbrella,
  CalendarDays,
  UserCheck,
  Plane,
  HeartPulse,
  Briefcase,
  HelpCircle,
  FileCheck,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useServerList } from '../../hooks/useServerList';
import Pager from '../../components/list/Pager';
import * as leaveApi from '../../services/leave';
import { calculateLeaveDays, type LeaveCalculation } from '../../services/calendar';
import CalendarModule from './CalendarModule';

interface LeaveModuleProps {
  leaveRequests: LeaveRequest[];
  employees: Employee[];
  canApprove: boolean;
  currentEmployeeId?: string | null;
  currentUserId?: string | null;
  onAddLeaveRequest: (request: Omit<LeaveRequest, 'id' | 'createdAt' | 'status' | 'employeeName'>) => Promise<boolean>;
  onActionLeaveRequest: (id: string, status: 'Approved' | 'Rejected', notes: string) => void;
  onRequestLeaveCorrection: (id: string, reason: string) => Promise<boolean>;
  onActionLeaveCorrection: (id: string, decision: 'Approved' | 'Rejected', notes: string) => Promise<boolean>;
}

export default function LeaveModule({
  leaveRequests,
  employees,
  canApprove,
  currentEmployeeId,
  currentUserId,
  onAddLeaveRequest,
  onActionLeaveRequest,
  onRequestLeaveCorrection,
  onActionLeaveCorrection,
}: LeaveModuleProps) {
  const navigate = useNavigate();
  // Real current date (local timezone) used for date inputs and the calendar
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // Tabs for managing views
  const [activeSubTab, setActiveSubTab] = useState<'my-leaves' | 'manager-review'>('my-leaves');

  // Manager approvals table — server-driven (status, employee, leave type, pagination)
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
  
  // Submit leave request form state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState<'Sick Leave' | 'Casual Leave' | 'Annual Leave' | 'Maternity/Paternity Leave' | 'Unpaid Leave'>('Annual Leave');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [leaveBalance, setLeaveBalance] = useState<leaveApi.LeaveBalance | null>(null);
  const [leavePreview, setLeavePreview] = useState<LeaveCalculation | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [correctionRequestId, setCorrectionRequestId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionAction, setCorrectionAction] = useState<{ id: string; decision: 'Approved' | 'Rejected' } | null>(null);
  const [correctionNotes, setCorrectionNotes] = useState('');
  const [correctionBusy, setCorrectionBusy] = useState(false);

  // Manager action state
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [managerActionType, setManagerActionType] = useState<'Approved' | 'Rejected' | null>(null);
  const [managerNotesInput, setManagerNotesInput] = useState('');

  // Logged-in employee (linked employeeId from the API)
  const currentUserEmployeeId = currentEmployeeId ?? '';
  // Own requests: match by linked employee id, or by user id for self-registered accounts
  const ownRequestIds = new Set([currentUserEmployeeId, currentUserId].filter(Boolean) as string[]);
  const isOwnRequest = (r: LeaveRequest) => ownRequestIds.has(r.employeeId);

  // Derive leave requests based on roles and filters
  const myRequests = leaveRequests.filter(isOwnRequest);
  const balanceOwnerId = currentEmployeeId ?? currentUserId ?? '';

  useEffect(() => {
    if (!balanceOwnerId) {
      setLeaveBalance(null);
      return;
    }
    let cancelled = false;
    setBalanceLoading(true);
    void leaveApi.getLeaveBalance(balanceOwnerId)
      .then((value) => { if (!cancelled) setLeaveBalance(value); })
      .catch(() => { if (!cancelled) setLeaveBalance(null); })
      .finally(() => { if (!cancelled) setBalanceLoading(false); });
    return () => { cancelled = true; };
  }, [balanceOwnerId, leaveRequests]);

  useEffect(() => {
    if (!startDate || !endDate || endDate < startDate || !balanceOwnerId) {
      setLeavePreview(null);
      return;
    }
    let cancelled = false;
    void calculateLeaveDays(startDate, endDate)
      .then((value) => { if (!cancelled) setLeavePreview(value); })
      .catch(() => { if (!cancelled) setLeavePreview(null); });
    return () => { cancelled = true; };
  }, [startDate, endDate, balanceOwnerId]);

  const selectedRemainingBalance = !leaveBalance ? null
    : leaveType === 'Annual Leave' ? leaveBalance.remainingAnnualLeave
    : leaveType === 'Sick Leave' ? leaveBalance.remainingSickLeave
    : leaveType === 'Casual Leave' ? leaveBalance.remainingCasualLeave
    : null;
  const exceedsBalance = selectedRemainingBalance !== null && leavePreview !== null
    && leavePreview.netDeductibleDays > selectedRemainingBalance;


  function getDaysBetween(start: string, end: string): number {
    if (!start || !end) return 0;
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive
    return isNaN(diffDays) ? 0 : diffDays;
  }

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!startDate || !endDate) {
      setFormError('Please select both start and end dates.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setFormError('Start date cannot be after the end date.');
      return;
    }

    if (!reason.trim()) {
      setFormError('Please state a reason for your leave request.');
      return;
    }

    if (exceedsBalance) {
      setFormError('This request exceeds your available leave balance.');
      return;
    }

    // Call submit leave handler
    const submitted = await onAddLeaveRequest({
      employeeId: currentUserEmployeeId,
      startDate,
      endDate,
      leaveType,
      reason
    });

    if (!submitted) return;
    setFormSuccess('Leave request submitted successfully for approval!');
    setStartDate('');
    setEndDate('');
    setReason('');
    
    // Automatically fade success alert after 4 seconds
    setTimeout(() => {
      setFormSuccess('');
    }, 4000);
  };

  const submitCorrectionRequest = async () => {
    if (!correctionRequestId || correctionReason.trim().length < 3 || correctionBusy) return;
    setCorrectionBusy(true);
    const saved = await onRequestLeaveCorrection(correctionRequestId, correctionReason.trim());
    setCorrectionBusy(false);
    if (!saved) return;
    setCorrectionRequestId(null);
    setCorrectionReason('');
  };

  const submitCorrectionAction = async () => {
    if (!correctionAction || correctionBusy) return;
    setCorrectionBusy(true);
    const saved = await onActionLeaveCorrection(correctionAction.id, correctionAction.decision, correctionNotes.trim());
    setCorrectionBusy(false);
    if (!saved) return;
    review.refresh();
    setCorrectionAction(null);
    setCorrectionNotes('');
  };

  const handleOpenActionModal = (id: string, action: 'Approved' | 'Rejected') => {
    setSelectedRequestId(id);
    setManagerActionType(action);
    setManagerNotesInput('');
  };

  const handleConfirmAction = () => {
    if (!selectedRequestId || !managerActionType) return;
    onActionLeaveRequest(selectedRequestId, managerActionType, managerNotesInput);
    review.refresh();
    setSelectedRequestId(null);
    setManagerActionType(null);
    setManagerNotesInput('');
  };

  const getLeaveIcon = (type: string) => {
    switch (type) {
      case 'Sick Leave':
        return <HeartPulse className="w-4 h-4 text-rose-500" />;
      case 'Annual Leave':
        return <Plane className="w-4 h-4 text-emerald-500" />;
      case 'Casual Leave':
        return <Umbrella className="w-4 h-4 text-blue-500" />;
      default:
        return <Briefcase className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Intro Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Leave & Absences</h2>
            <p className="text-xs text-slate-500">
              Submit planned absences, track your remaining balances, and review team schedules.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveSubTab('my-leaves')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                activeSubTab === 'my-leaves'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              My Leaves
            </button>
            {canApprove && (
              <button
                onClick={() => setActiveSubTab('manager-review')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer relative ${
                  activeSubTab === 'manager-review'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Leave Requests
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-white">
                  {leaveRequests.filter(r => r.status === 'Pending' || r.correctionStatus === 'PENDING').length}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {activeSubTab === 'my-leaves' ? (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">My Leave Balances</h3><p className="mt-1 text-[11px] text-slate-400">Approved net leave days are deducted automatically. Holidays and Saturdays are excluded.</p></div>
              {balanceLoading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />}
            </div>
            {leaveBalance ? <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {([
                ['Annual Leave', leaveBalance.remainingAnnualLeave, leaveBalance.annualLeave, leaveBalance.usedAnnualLeave, 'bg-emerald-50 text-emerald-700'],
                ['Sick Leave', leaveBalance.remainingSickLeave, leaveBalance.sickLeave, leaveBalance.usedSickLeave, 'bg-rose-50 text-rose-700'],
                ['Casual Leave', leaveBalance.remainingCasualLeave, leaveBalance.casualLeave, leaveBalance.usedCasualLeave, 'bg-blue-50 text-blue-700'],
              ] as const).map(([label, remaining, allocated, used, color]) => <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><p className="text-xs font-bold text-slate-800">{label}</p><span className={`rounded px-2 py-1 text-[10px] font-extrabold ${color}`}>{remaining} left</span></div><p className="mt-2 text-[10px] text-slate-500">{used} used of {allocated} allocated</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${allocated > 0 ? Math.min(100, (used / allocated) * 100) : 0}%` }} /></div></div>)}
            </div> : !balanceLoading && <p className="mt-4 text-xs text-slate-500">No employee leave balance is available for this account.</p>}
          </section>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Employee Leave balances & request form (Col Span 1) */}
          <div className="space-y-6">
            {/* Leave Submission Form */}
            <div className="h-full bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">File Leave Request</h3>

              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-150 rounded-lg flex items-start gap-2 text-rose-800 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-lg flex items-start gap-2 text-emerald-800 text-xs font-medium">
                  <FileCheck className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitLeave} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Leave Category</label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Annual Leave" disabled={leaveBalance?.remainingAnnualLeave === 0}>Annual Leave{leaveBalance ? ` (${leaveBalance.remainingAnnualLeave} days left)` : ''}</option>
                    <option value="Sick Leave" disabled={leaveBalance?.remainingSickLeave === 0}>Sick Leave{leaveBalance ? ` (${leaveBalance.remainingSickLeave} days left)` : ''}</option>
                    <option value="Casual Leave" disabled={leaveBalance?.remainingCasualLeave === 0}>Casual Leave{leaveBalance ? ` (${leaveBalance.remainingCasualLeave} days left)` : ''}</option>
                    <option value="Maternity/Paternity Leave">Maternity / Paternity Leave</option>
                    <option value="Unpaid Leave">Unpaid Leave</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      min={todayStr}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      min={startDate || todayStr}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {startDate && endDate && <div className={`rounded-lg border p-3 text-[10px] ${exceedsBalance ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-indigo-100 bg-indigo-50 text-indigo-800'}`}>{leavePreview ? <><p><strong>{leavePreview.totalSelectedDays}</strong> selected · <strong>{leavePreview.excludedHolidays.length}</strong> public holidays · <strong>{leavePreview.weeklyOffs}</strong> Saturdays</p><p className="mt-1 font-bold">Net balance deduction: {leavePreview.netDeductibleDays} day(s){selectedRemainingBalance !== null ? ` · ${selectedRemainingBalance} available` : ''}</p>{exceedsBalance && <p className="mt-1 font-semibold">This request exceeds your available balance.</p>}</> : <p>Calculating deductible leave days…</p>}</div>}

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Reason / Description</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Provide details about your absence request..."
                    rows={3}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={exceedsBalance}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  Submit Absence Request
                </button>
              </form>
            </div>
          </div>

          {/* Leave History List (Col Span 2) */}
          <div className="lg:col-span-2">
            <div className="h-full bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Absence History</h3>
                <span className="text-[10px] bg-slate-100 text-slate-600 font-extrabold px-2 py-1 rounded">
                  {myRequests.length} Requests
                </span>
              </div>

              {myRequests.length === 0 ? (
                <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
                  <Umbrella className="w-8 h-8 text-slate-300" />
                  <p className="text-xs font-semibold">No leave requests found.</p>
                  <p className="text-[10px]">Use the submission form to create your first absence request.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150">
                        <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Type</th>
                        <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Dates</th>
                        <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Reason</th>
                        <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Status</th>
                        <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myRequests.map((req) => {
                        const daysCount = getDaysBetween(req.startDate, req.endDate);
                        return (
                          <tr key={req.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                            <td className="py-3.5 px-2">
                              <div className="flex items-center gap-2">
                                {getLeaveIcon(req.leaveType)}
                                <span className="font-bold text-slate-800">{req.leaveType}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-2">
                              <div className="space-y-0.5">
                                <p className="font-bold text-slate-800">
                                  {req.startDate === req.endDate ? req.startDate : `${req.startDate} to ${req.endDate}`}
                                </p>
                                <p className="text-[10px] text-slate-400 font-medium">{daysCount} selected{req.netDeductibleDays !== undefined ? ` · ${req.netDeductibleDays} deducted` : ''}</p>
                              </div>
                            </td>
                            <td className="py-3.5 px-2 max-w-[200px] truncate" title={req.reason}>
                              <span className="text-slate-600 font-medium">{req.reason}</span>
                            </td>
                            <td className="py-3.5 px-2">
                              <span
                                className={`px-2 py-1 rounded text-[10px] font-extrabold uppercase ${
                                  req.status === 'Approved'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : req.status === 'Rejected'
                                    ? 'bg-rose-50 text-rose-700'
                                    : req.status === 'Cancelled'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {req.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-2">
                              {req.managerNotes ? (
                                <div className="p-2 bg-slate-50 border border-slate-100 rounded text-[10px] leading-relaxed text-slate-500 max-w-[150px]">
                                  <span className="font-bold text-slate-700 block">Manager Notes:</span>
                                  {req.managerNotes}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">No notes</span>
                              )}
                              {req.status === 'Approved' && req.correctionStatus !== 'PENDING' && req.correctionStatus !== 'APPROVED' && <button type="button" onClick={() => { setCorrectionRequestId(req.id); setCorrectionReason(''); }} className="mt-2 inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"><RotateCcw className="h-3 w-3" />Request correction</button>}
                              {req.correctionStatus === 'PENDING' && <p className="mt-2 text-[10px] font-bold text-amber-700">Correction pending</p>}
                              {req.correctionStatus === 'APPROVED' && <p className="mt-2 text-[10px] font-bold text-slate-600">Leave cancelled · balance restored</p>}
                              {req.correctionStatus === 'REJECTED' && <p className="mt-2 text-[10px] text-rose-600">Correction rejected{req.correctionNotes ? `: ${req.correctionNotes}` : ''}</p>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
          </div>
          <CalendarModule
            compact
            enableLeaveSelection={Boolean(currentEmployeeId)}
            onOpenFullCalendar={() => navigate('/calendar')}
          />
        </div>
      ) : (
        /* Manager Approvals View */
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Awaiting Decision</p>
                <p className="text-xl font-extrabold text-slate-800">
                  {leaveRequests.filter(r => r.status === 'Pending').length}
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Approved Absences</p>
                <p className="text-xl font-extrabold text-slate-800">
                  {leaveRequests.filter(r => r.status === 'Approved').length}
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Currently On Leave Today</p>
                <p className="text-xl font-extrabold text-indigo-600">
                  {leaveRequests.filter(r => r.status === 'Approved' && todayStr >= r.startDate && todayStr <= r.endDate).length}
                </p>
              </div>
            </div>
          </div>

          {/* Leave List Review Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Review Team Leave Requests</h3>

              {/* Filter controls */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                <select
                  value={review.filters.employeeId ?? ''}
                  onChange={(e) => review.setFilter('employeeId', e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  title="Filter by employee"
                >
                  <option value="">All employees</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>

                <select
                  value={review.filters.leaveType ?? ''}
                  onChange={(e) => review.setFilter('leaveType', e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  title="Filter by leave type"
                >
                  <option value="">All leave types</option>
                  <option>Sick Leave</option>
                  <option>Casual Leave</option>
                  <option>Annual Leave</option>
                  <option>Maternity/Paternity Leave</option>
                  <option>Unpaid Leave</option>
                </select>

                <div className="flex gap-1">
                  {['all', 'pending', 'approved', 'rejected', 'cancelled'].map((status) => (
                    <button
                      key={status}
                      onClick={() => review.setFilter('status', status === 'all' ? '' : status.charAt(0).toUpperCase() + status.slice(1))}
                      className={`px-3 py-1 rounded text-xs font-semibold capitalize border cursor-pointer transition ${
                        (status === 'all' && !review.filters.status) || review.filters.status?.toLowerCase() === status
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {review.loading ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin opacity-60" />
                <p className="text-xs font-semibold">Loading leave requests…</p>
              </div>
            ) : review.items.length === 0 ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
                <CalendarDays className="w-8 h-8 text-slate-300" />
                <p className="text-xs font-semibold">No leave requests found matching this filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150">
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Employee</th>
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Leave Type</th>
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Duration</th>
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Reason</th>
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Status</th>
                      <th className="py-3 px-2 font-extrabold text-slate-400 uppercase text-[9px] tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {review.items.map((req) => {
                      const emp = employees.find(e => e.id === req.employeeId);
                      const daysCount = getDaysBetween(req.startDate, req.endDate);

                      return (
                        <tr key={req.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                          <td className="py-3.5 px-2">
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-slate-200 font-extrabold text-slate-800 flex items-center justify-center text-[10px]">
                                {emp ? `${emp.firstName[0]}${emp.lastName[0]}` : '??'}
                              </div>
                              <div>
                                <p className="font-bold text-slate-800">{req.employeeName}</p>
                                <p className="text-[10px] text-slate-400">{emp?.designation || 'Staff'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-2">
                            <div className="flex items-center gap-1.5">
                              {getLeaveIcon(req.leaveType)}
                              <span className="font-semibold text-slate-700">{req.leaveType}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-2">
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-800">
                                {req.startDate === req.endDate ? req.startDate : `${req.startDate} to ${req.endDate}`}
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium">{daysCount} selected{req.netDeductibleDays !== undefined ? ` · ${req.netDeductibleDays} deducted` : ''}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-2 max-w-[200px]">
                            <div className="space-y-1">
                              <p className="text-slate-600 font-medium italic">"{req.reason}"</p>
                              {req.correctionStatus === 'PENDING' && <p className="rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">Correction: {req.correctionReason}</p>}
                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Submitted: {new Date(req.createdAt).toLocaleDateString()}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-2">
                            <span
                              className={`px-2 py-1 rounded text-[10px] font-extrabold uppercase ${
                                req.status === 'Approved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : req.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : req.status === 'Cancelled'
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {req.status}
                            </span>
                            {req.managerNotes && (
                              <p className="text-[10px] text-slate-400 italic mt-1 block max-w-[150px] truncate">
                                Notes: {req.managerNotes}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-2 text-right">
                            {req.correctionStatus === 'PENDING' && canApprove ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button onClick={() => { setCorrectionAction({ id: req.id, decision: 'Approved' }); setCorrectionNotes(''); }} className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200" title="Approve correction and restore balance"><RotateCcw className="h-4 w-4" /></button>
                                <button onClick={() => { setCorrectionAction({ id: req.id, decision: 'Rejected' }); setCorrectionNotes(''); }} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200" title="Reject correction"><X className="h-4 w-4" /></button>
                              </div>
                            ) : req.status === 'Pending' && canApprove ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleOpenActionModal(req.id, 'Approved')}
                                  className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg border border-emerald-200 cursor-pointer transition"
                                  title="Approve Leave"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleOpenActionModal(req.id, 'Rejected')}
                                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer transition"
                                  title="Reject Leave"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">
                                {req.status === 'Pending' ? 'Awaiting approval' : 'Actioned'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pager pagination={review.pagination} page={review.page} onPageChange={review.setPage} />
          </div>
        </div>
      )}

      {correctionRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4"><div><h4 className="text-sm font-bold text-slate-900">Request leave correction</h4><p className="mt-1 text-[11px] text-slate-500">Use this when approved leave was not taken. An authorized reviewer must approve the correction before your balance is restored.</p></div><button type="button" onClick={() => setCorrectionRequestId(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <textarea value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} rows={4} placeholder="Explain why this approved leave should be cancelled or corrected…" className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500" />
            <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setCorrectionRequestId(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="button" onClick={() => void submitCorrectionRequest()} disabled={correctionBusy || correctionReason.trim().length < 3} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{correctionBusy ? 'Submitting…' : 'Submit correction'}</button></div>
          </div>
        </div>
      )}

      {correctionAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4"><div><h4 className="text-sm font-bold text-slate-900">{correctionAction.decision} leave correction</h4><p className="mt-1 text-[11px] text-slate-500">Approving cancels the approved leave, restores its deducted balance, clears leave attendance placeholders, and restores affected roster assignments when available.</p></div><button type="button" onClick={() => setCorrectionAction(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <textarea value={correctionNotes} onChange={(event) => setCorrectionNotes(event.target.value)} rows={3} placeholder="Reviewer notes (optional)…" className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500" />
            <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setCorrectionAction(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="button" onClick={() => void submitCorrectionAction()} disabled={correctionBusy} className={`rounded-lg px-4 py-2 text-xs font-bold text-white disabled:opacity-50 ${correctionAction.decision === 'Approved' ? 'bg-indigo-600' : 'bg-rose-600'}`}>{correctionBusy ? 'Saving…' : `Confirm ${correctionAction.decision}`}</button></div>
          </div>
        </div>
      )}

      {/* Decision comment modal */}
      {selectedRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl w-full max-w-md space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  {managerActionType === 'Approved' ? 'Confirm Leave Approval' : 'Decline Leave Request'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  You are about to transition this leave request to <strong className={managerActionType === 'Approved' ? 'text-emerald-600' : 'text-rose-600'}>{managerActionType}</strong>.
                </p>
              </div>
              <button
                onClick={() => setSelectedRequestId(null)}
                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Decision Notes / Feedback</label>
              <textarea
                value={managerNotesInput}
                onChange={(e) => setManagerNotesInput(e.target.value)}
                placeholder="Enter notes or explanation for this decision..."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 placeholder:text-slate-400"
              />
              <p className="text-[10px] text-slate-400">
                {managerActionType === 'Approved'
                  ? 'Note: Approving leave will automatically insert leave slots into the employee attendance log and free them from any assigned rosters for those dates.'
                  : 'Note: Declining leave will retain their scheduled shifts.'}
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setSelectedRequestId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-transparent transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg transition shadow-xs cursor-pointer ${
                  managerActionType === 'Approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirm {managerActionType}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
