import { useEffect, useMemo, useState } from 'react';
import { adToBs, bsMonthName, toNepaliDigits, BS_MONTHS_NE } from '@inicrea/bikram-sambat-core';
import {
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Loader2,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import type { HolidayRecord } from '../../../services/calendar';
import { getLeaveBalance, listLeavePage, type LeaveBalance } from '../../../services/leave';
import type { Employee, LeaveRequest } from '../../../types';
import { leaveStatusMeta, leaveTypeMeta } from '../leave-status';

interface StaffLeaveScheduleTabProps {
  employees: Employee[];
  holidays: HolidayRecord[];
  month: string; // YYYY-MM
  onMonthChange: (nextMonth: string) => void;
}

type StatusScope = 'approved' | 'active' | 'all';

interface ConsolidatedDayEntry {
  leaveId: string;
  leaveType: LeaveRequest['leaveType'];
  status: LeaveRequest['status'];
  reason: string;
}

interface ConsolidatedLeaveDay {
  adDate: string;
  bsDate: string;
  bsDayNe: string;
  bsShortLabel: string;
  weekdayShort: string;
  adDisplay: string;
  isSaturday: boolean;
  holidayTitle: string | null;
  entries: ConsolidatedDayEntry[];
}

interface StaffLeaveSummary {
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  days: ConsolidatedLeaveDay[];
  requests: LeaveRequest[];
}

const ACTIVE_STATUSES = new Set<LeaveRequest['status']>([
  'Approved',
  'Pending',
  'Pending Manager Approval',
  'Pending HR Approval',
]);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getMonthBoundsIso(monthStr: string): {
  year: number;
  monthIndex: number;
  startIso: string;
  endIso: string;
  daysInMonth: number;
} {
  const [y, m] = monthStr.split('-').map(Number);
  const now = new Date();
  const year = y || now.getUTCFullYear();
  const monthNum = m || now.getUTCMonth() + 1;
  const daysInMonth = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  return {
    year,
    monthIndex: monthNum - 1,
    startIso: `${year}-${pad2(monthNum)}-01`,
    endIso: `${year}-${pad2(monthNum)}-${pad2(daysInMonth)}`,
    daysInMonth,
  };
}

function shiftMonthString(monthStr: string, delta: number): string {
  const { year, monthIndex } = getMonthBoundsIso(monthStr);
  const shifted = new Date(Date.UTC(year, monthIndex + delta, 1));
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}`;
}

function eachIsoDateInRange(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  if (!startIso || !endIso || endIso < startIso) return out;
  const cursor = new Date(`${startIso}T00:00:00.000Z`);
  const end = new Date(`${endIso}T00:00:00.000Z`);
  while (cursor <= end) {
    out.push(
      `${cursor.getUTCFullYear()}-${pad2(cursor.getUTCMonth() + 1)}-${pad2(cursor.getUTCDate())}`,
    );
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return out;
}

export default function StaffLeaveScheduleTab({
  employees,
  holidays,
  month,
  onMonthChange,
}: StaffLeaveScheduleTabProps) {
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ALL');
  const [staffSearch, setStaffSearch] = useState('');
  const [statusScope, setStatusScope] = useState<StatusScope>('approved');
  const [excludeOffDays, setExcludeOffDays] = useState(true);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<LeaveBalance | null>(null);
  const [showSourceRequests, setShowSourceRequests] = useState(false);

  const bounds = useMemo(() => getMonthBoundsIso(month), [month]);

  const sortedEmployees = useMemo(
    () =>
      [...employees].sort((a, b) =>
        `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`),
      ),
    [employees],
  );

  const employeeById = useMemo(
    () => new Map(employees.map((emp) => [emp.id, emp])),
    [employees],
  );

  // Fetch all leaves overlapping the active month (across pages cleanly)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const fetchAllLeavesForMonth = async () => {
      const statusParam = statusScope === 'approved' ? 'Approved' : undefined;
      const first = await listLeavePage({
        page: 1,
        limit: 100,
        from: bounds.startIso,
        to: bounds.endIso,
        status: statusParam,
        employeeId: selectedStaffId !== 'ALL' ? selectedStaffId : undefined,
        sortBy: 'startDate',
        sortOrder: 'asc',
      });
      const collected = [...first.items];
      for (let p = 2; p <= first.pagination.totalPages; p += 1) {
        const next = await listLeavePage({
          page: p,
          limit: 100,
          from: bounds.startIso,
          to: bounds.endIso,
          status: statusParam,
          employeeId: selectedStaffId !== 'ALL' ? selectedStaffId : undefined,
          sortBy: 'startDate',
          sortOrder: 'asc',
        });
        collected.push(...next.items);
      }
      return collected;
    };

    void fetchAllLeavesForMonth()
      .then((rows) => {
        if (!cancelled) setLeaves(rows);
      })
      .catch(() => {
        if (!cancelled) setLeaves([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bounds.startIso, bounds.endIso, selectedStaffId, statusScope]);

  // Fetch remaining leave balance when a single staff member is chosen
  useEffect(() => {
    if (selectedStaffId === 'ALL') {
      setSelectedBalance(null);
      return;
    }
    let cancelled = false;
    void getLeaveBalance(selectedStaffId)
      .then((bal) => {
        if (!cancelled) setSelectedBalance(bal);
      })
      .catch(() => {
        if (!cancelled) setSelectedBalance(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedStaffId]);

  const closedHolidayByDate = useMemo(() => {
    const map = new Map<string, HolidayRecord>();
    holidays.forEach((holiday) => {
      if (holiday.isOfficeClosed === false) return;
      const end = holiday.endAdDate ?? holiday.adDate;
      for (const d of eachIsoDateInRange(holiday.adDate, end)) {
        map.set(d, holiday);
      }
    });
    return map;
  }, [holidays]);

  // Consolidate multiple/overlapping leaves of each staff member into unique leave dates
  const staffSummaries = useMemo<StaffLeaveSummary[]>(() => {
    const filteredRequests = leaves.filter((leave) => {
      if (statusScope === 'approved') return leave.status === 'Approved';
      if (statusScope === 'active') return ACTIVE_STATUSES.has(leave.status);
      return true;
    });

    const groupedByStaff = new Map<
      string,
      {
        employeeName: string;
        department: string;
        designation: string;
        dayMap: Map<string, ConsolidatedLeaveDay>;
        requests: LeaveRequest[];
      }
    >();

    for (const leave of filteredRequests) {
      const emp = employeeById.get(leave.employeeId);
      const staffName =
        (emp ? `${emp.firstName} ${emp.lastName}` : leave.employeeName) || 'Unknown Staff';
      const bucket = groupedByStaff.get(leave.employeeId) ?? {
        employeeName: staffName,
        department: emp?.department ?? '—',
        designation: emp?.designation ?? '',
        dayMap: new Map<string, ConsolidatedLeaveDay>(),
        requests: [],
      };
      bucket.requests.push(leave);

      const excludedDates = new Set((leave.excludedDays ?? []).map((item) => item.adDate));
      const clampedStart =
        leave.startDate > bounds.startIso ? leave.startDate : bounds.startIso;
      const clampedEnd = leave.endDate < bounds.endIso ? leave.endDate : bounds.endIso;

      for (const adDate of eachIsoDateInRange(clampedStart, clampedEnd)) {
        const dt = new Date(`${adDate}T00:00:00.000Z`);
        const isSaturday = dt.getUTCDay() === 6;
        const holiday = closedHolidayByDate.get(adDate) ?? null;
        const isExcluded = isSaturday || Boolean(holiday) || excludedDates.has(adDate);

        if (excludeOffDays && isExcluded) continue;

        const existingDay = bucket.dayMap.get(adDate);
        const entry: ConsolidatedDayEntry = {
          leaveId: leave.id,
          leaveType: leave.leaveType,
          status: leave.status,
          reason: leave.reason,
        };

        if (existingDay) {
          if (!existingDay.entries.some((e) => e.leaveId === leave.id)) {
            existingDay.entries.push(entry);
          }
        } else {
          const bs = adToBs(adDate);
          const bsMonthShort = BS_MONTHS_NE[bs.month - 1] ?? bsMonthName(bs.month);
          bucket.dayMap.set(adDate, {
            adDate,
            bsDate: `${bs.year}-${pad2(bs.month)}-${pad2(bs.day)}`,
            bsDayNe: toNepaliDigits(String(bs.day)),
            bsShortLabel: `${toNepaliDigits(String(bs.day))} ${bsMonthShort}`,
            weekdayShort: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
            adDisplay: dt.toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            }),
            isSaturday,
            holidayTitle: holiday?.titleEn ?? null,
            entries: [entry],
          });
        }
      }

      groupedByStaff.set(leave.employeeId, bucket);
    }

    const list: StaffLeaveSummary[] = [];
    for (const [employeeId, bucket] of groupedByStaff.entries()) {
      const days = Array.from(bucket.dayMap.values()).sort((a, b) =>
        a.adDate.localeCompare(b.adDate),
      );
      if (days.length === 0 && selectedStaffId === 'ALL') continue;
      list.push({
        employeeId,
        employeeName: bucket.employeeName,
        department: bucket.department,
        designation: bucket.designation,
        days,
        requests: bucket.requests.sort((a, b) => a.startDate.localeCompare(b.startDate)),
      });
    }

    return list.sort(
      (a, b) => b.days.length - a.days.length || a.employeeName.localeCompare(b.employeeName),
    );
  }, [
    leaves,
    statusScope,
    employeeById,
    bounds.startIso,
    bounds.endIso,
    closedHolidayByDate,
    excludeOffDays,
    selectedStaffId,
  ]);

  const visibleSummaries = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffSummaries;
    return staffSummaries.filter(
      (s) =>
        s.employeeName.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.designation.toLowerCase().includes(q),
    );
  }, [staffSummaries, staffSearch]);

  const totalUniqueLeaveDays = useMemo(
    () => visibleSummaries.reduce((acc, s) => acc + s.days.length, 0),
    [visibleSummaries],
  );
  const totalRequestsConsolidated = useMemo(
    () => visibleSummaries.reduce((acc, s) => acc + s.requests.length, 0),
    [visibleSummaries],
  );

  const dayCountByStaffId = useMemo(
    () => new Map(staffSummaries.map((s) => [s.employeeId, s.days.length])),
    [staffSummaries],
  );

  const selectedEmployee =
    selectedStaffId !== 'ALL' ? employeeById.get(selectedStaffId) ?? null : null;
  const focusedSummary =
    selectedStaffId !== 'ALL'
      ? staffSummaries.find((s) => s.employeeId === selectedStaffId) ?? {
          employeeId: selectedStaffId,
          employeeName: selectedEmployee
            ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}`
            : 'Selected Staff',
          department: selectedEmployee?.department ?? '—',
          designation: selectedEmployee?.designation ?? '',
          days: [],
          requests: [],
        }
      : null;

  const focusedDayMap = useMemo(
    () => new Map((focusedSummary?.days ?? []).map((day) => [day.adDate, day])),
    [focusedSummary],
  );

  const monthTitle = useMemo(
    () =>
      new Date(Date.UTC(bounds.year, bounds.monthIndex, 1)).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    [bounds.year, bounds.monthIndex],
  );

  // Calendar grid leading empty cells + month days
  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(bounds.year, bounds.monthIndex, 1)).getUTCDay();
    const cells: Array<{ adDate: string; dayNum: number; isSaturday: boolean } | null> = Array.from(
      { length: firstWeekday },
      () => null,
    );
    for (let d = 1; d <= bounds.daysInMonth; d += 1) {
      const adDate = `${bounds.year}-${pad2(bounds.monthIndex + 1)}-${pad2(d)}`;
      const isSaturday = new Date(`${adDate}T00:00:00.000Z`).getUTCDay() === 6;
      cells.push({ adDate, dayNum: d, isSaturday });
    }
    return cells;
  }, [bounds]);

  return (
    <div className="space-y-5">
      {/* Filter Controls Card */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CalendarCheck2 className="h-4 w-4 text-teal-700" />
                Staff Leave Days Schedule
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Filter by staff member to inspect exact unique days on leave—multiple or overlapping
                requests for the same staff member are merged cleanly.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-slate-200"
                onClick={() => onMonthChange(shiftMonthString(month, -1))}
                title="Previous month"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <input
                type="month"
                value={month}
                onChange={(e) => e.target.value && onMonthChange(e.target.value)}
                aria-label="Select month"
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-slate-200"
                onClick={() => onMonthChange(shiftMonthString(month, 1))}
                title="Next month"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {/* Staff Filter Dropdown */}
            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Users className="h-3 w-3 text-teal-700" />
                Filter by Staff
              </span>
              <select
                value={selectedStaffId}
                onChange={(e) => {
                  setSelectedStaffId(e.target.value);
                  setShowSourceRequests(false);
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
              >
                <option value="ALL">All Staff ({staffSummaries.length} on leave)</option>
                {sortedEmployees.map((emp) => {
                  const count = dayCountByStaffId.get(emp.id);
                  return (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName}
                      {emp.department ? ` · ${emp.department}` : ''}
                      {selectedStaffId === 'ALL' && count ? ` (${count}d)` : ''}
                    </option>
                  );
                })}
              </select>
            </label>

            {/* Quick Search (when All Staff) */}
            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Search className="h-3 w-3 text-slate-400" />
                Quick Staff Search
              </span>
              <div className="relative">
                <input
                  type="text"
                  value={staffSearch}
                  disabled={selectedStaffId !== 'ALL'}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder={
                    selectedStaffId === 'ALL' ? 'Search staff name or dept...' : 'Single staff active'
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 pr-7 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 disabled:bg-slate-50 disabled:text-slate-400"
                />
                {staffSearch && (
                  <button
                    type="button"
                    onClick={() => setStaffSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                    aria-label="Clear staff search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </label>

            {/* Status Filter */}
            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Filter className="h-3 w-3 text-slate-400" />
                Leave Status
              </span>
              <select
                value={statusScope}
                onChange={(e) => setStatusScope(e.target.value as StatusScope)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
              >
                <option value="approved">Approved leaves only</option>
                <option value="active">Approved &amp; pending requests</option>
                <option value="all">All statuses (incl. rejected)</option>
              </select>
            </label>

            {/* Off-day filtering toggle */}
            <div className="flex items-end">
              <label className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={excludeOffDays}
                  onChange={(e) => setExcludeOffDays(e.target.checked)}
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span className="truncate">Exclude Sat &amp; closed holidays</span>
              </label>
            </div>
          </div>

          {/* Selected staff quick clear bar + stats */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
                {monthTitle}
              </Badge>
              <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-800">
                {visibleSummaries.length} {visibleSummaries.length === 1 ? 'staff' : 'staff members'}
              </Badge>
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">
                {totalUniqueLeaveDays} unique leave {totalUniqueLeaveDays === 1 ? 'day' : 'days'}
              </Badge>
              {totalRequestsConsolidated > visibleSummaries.length && (
                <span className="text-[11px] font-medium text-slate-500">
                  ({totalRequestsConsolidated} leave requests consolidated)
                </span>
              )}
            </div>

            {selectedStaffId !== 'ALL' && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedStaffId('ALL')}
                className="h-7 gap-1 px-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
              >
                <X className="h-3.5 w-3.5" />
                Show all staff
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      {loading ? (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
            <p className="text-xs font-semibold">Loading consolidated staff leave days…</p>
          </CardContent>
        </Card>
      ) : focusedSummary ? (
        /* Focused Single-Staff View */
        <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Mini Leave Calendar Matrix */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <UserCheck className="h-4 w-4 text-teal-700" />
                    {focusedSummary.employeeName}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    {focusedSummary.department}
                    {focusedSummary.designation ? ` · ${focusedSummary.designation}` : ''}
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                  {focusedSummary.days.length} {focusedSummary.days.length === 1 ? 'day' : 'days'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {selectedBalance && (
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-center">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Annual</p>
                    <p className="text-xs font-bold text-slate-800">
                      {selectedBalance.remainingAnnualLeave} left
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Sick</p>
                    <p className="text-xs font-bold text-slate-800">
                      {selectedBalance.remainingSickLeave} left
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Casual</p>
                    <p className="text-xs font-bold text-slate-800">
                      {selectedBalance.remainingCasualLeave} left
                    </p>
                  </div>
                </div>
              )}

              <div>
                <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-bold uppercase text-slate-400">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w, idx) => (
                    <span key={w} className={idx === 6 ? 'text-rose-500' : ''}>
                      {w}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} className="h-10" />;
                    const leaveDay = focusedDayMap.get(cell.adDate);
                    const holiday = closedHolidayByDate.get(cell.adDate);
                    const bs = adToBs(cell.adDate);
                    const hasApproved = leaveDay?.entries.some((e) => e.status === 'Approved');
                    const hasPending =
                      leaveDay &&
                      !hasApproved &&
                      leaveDay.entries.some((e) => ACTIVE_STATUSES.has(e.status));

                    return (
                      <div
                        key={cell.adDate}
                        title={
                          leaveDay
                            ? `${leaveDay.adDisplay} (${leaveDay.bsShortLabel}): ${leaveDay.entries
                                .map((e) => `${e.leaveType} [${e.status}]`)
                                .join(', ')}`
                            : holiday
                            ? `${holiday.titleEn} (Office Closed)`
                            : cell.adDate
                        }
                        className={`flex h-10 flex-col items-center justify-center rounded-lg border text-center transition ${
                          hasApproved
                            ? 'border-emerald-500 bg-emerald-600 text-white shadow-2xs'
                            : hasPending
                            ? 'border-amber-400 border-dashed bg-amber-50 text-amber-900'
                            : leaveDay
                            ? 'border-slate-300 bg-slate-200 text-slate-800'
                            : holiday || cell.isSaturday
                            ? 'border-rose-100 bg-rose-50/70 text-rose-500'
                            : 'border-slate-100 bg-white text-slate-700'
                        }`}
                      >
                        <span className="text-xs font-bold leading-none">{cell.dayNum}</span>
                        <span
                          className={`mt-0.5 text-[9px] leading-none ${
                            hasApproved ? 'text-emerald-100' : 'opacity-65'
                          }`}
                        >
                          {toNepaliDigits(String(bs.day))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-[10px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Approved leave
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs border border-amber-500 bg-amber-100" />
                  Pending
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-100 border border-rose-200" />
                  Sat / Holiday
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Deduplicated Daily Leave Breakdown */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">
                    Days on Leave in {monthTitle} ({focusedSummary.days.length})
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    {focusedSummary.requests.length === 0
                      ? 'No leave requests recorded in this month.'
                      : `${focusedSummary.requests.length} ${
                          focusedSummary.requests.length === 1 ? 'leave request' : 'leave requests'
                        } consolidated into ${focusedSummary.days.length} unique ${
                          focusedSummary.days.length === 1 ? 'day' : 'days'
                        }.`}
                  </CardDescription>
                </div>

                {focusedSummary.requests.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSourceRequests((prev) => !prev)}
                    className="h-7 gap-1 px-2.5 text-[11px] font-semibold"
                  >
                    {showSourceRequests ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Hide requests ({focusedSummary.requests.length})
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        Source requests ({focusedSummary.requests.length})
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {focusedSummary.days.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs font-medium text-slate-400">
                  {focusedSummary.employeeName} has no matching days on leave in {monthTitle}.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {focusedSummary.days.map((day) => (
                    <div
                      key={day.adDate}
                      className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-teal-50 text-teal-900">
                          <span className="text-xs font-black leading-none">
                            {day.adDate.slice(8, 10)}
                          </span>
                          <span className="text-[9px] font-semibold uppercase text-teal-700">
                            {day.weekdayShort}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {day.adDisplay}, {day.adDate.slice(0, 4)}
                          </p>
                          <p className="text-[11px] font-medium text-slate-500">
                            {day.bsShortLabel} ({day.bsDate} BS)
                            {day.holidayTitle ? ` · ${day.holidayTitle}` : ''}
                            {day.isSaturday ? ' · Saturday' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {day.entries.map((entry) => {
                          const tMeta = leaveTypeMeta(entry.leaveType);
                          const sMeta = leaveStatusMeta(entry.status);
                          const IconComp = tMeta.Icon;
                          return (
                            <div
                              key={`${day.adDate}-${entry.leaveId}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2 py-1 text-[11px]"
                            >
                              <IconComp className={`h-3.5 w-3.5 ${tMeta.iconClass}`} />
                              <span className="font-semibold text-slate-800">{tMeta.label}</span>
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                                  entry.status === 'Approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : entry.status === 'Rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${sMeta.dotClass}`} />
                                {sMeta.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {showSourceRequests && focusedSummary.requests.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Underlying Leave Requests ({focusedSummary.requests.length})
                  </p>
                  <div className="space-y-2">
                    {focusedSummary.requests.map((req) => {
                      const sMeta = leaveStatusMeta(req.status);
                      return (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{req.leaveType}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="font-medium text-slate-600">
                              {req.startDate} to {req.endDate}
                            </span>
                            {req.reason && (
                              <p className="mt-0.5 text-[11px] text-slate-500">{req.reason}</p>
                            )}
                          </div>
                          <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : visibleSummaries.length === 0 ? (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <CalendarDays className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No staff leave days in {monthTitle}</p>
            <p className="max-w-sm text-xs text-slate-400">
              Try switching to a different month, changing the leave status filter, or clearing the
              staff search.
            </p>
          </CardContent>
        </Card>
      ) : (
        /* Consolidated All-Staff Cards */
        <div className="space-y-3">
          {visibleSummaries.map((staff) => {
            const initials =
              staff.employeeName
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((n) => n[0]?.toUpperCase() ?? '')
                .join('') || 'U';
            return (
              <Card
                key={staff.employeeId}
                className="border-slate-200/90 shadow-xs transition hover:border-teal-200"
              >
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-800 ring-1 ring-teal-200/70">
                        {initials}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{staff.employeeName}</h4>
                          <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                            {staff.days.length} {staff.days.length === 1 ? 'day' : 'days'} on leave
                          </Badge>
                          {staff.requests.length > 1 && (
                            <span className="text-[11px] font-medium text-slate-500">
                              merged from {staff.requests.length} requests
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {staff.department}
                          {staff.designation ? ` · ${staff.designation}` : ''}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedStaffId(staff.employeeId)}
                      className="h-8 shrink-0 gap-1.5 border-teal-200 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Inspect calendar
                    </Button>
                  </div>

                  {/* Consolidated unique leave day chips */}
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {staff.days.map((day) => {
                      const hasPendingOnly = day.entries.every((e) => e.status !== 'Approved');
                      const typeSummary = Array.from(
                        new Set(day.entries.map((e) => leaveTypeMeta(e.leaveType).label)),
                      ).join(' + ');
                      return (
                        <span
                          key={`${staff.employeeId}-${day.adDate}`}
                          title={`${day.adDisplay} (${day.bsShortLabel}) · ${typeSummary}`}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            hasPendingOnly
                              ? 'border-amber-200 border-dashed bg-amber-50 text-amber-800'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          }`}
                        >
                          <span>{day.adDisplay}</span>
                          <span className="text-[10px] font-normal opacity-75">
                            ({day.bsDayNe})
                          </span>
                          <span className="text-[10px] opacity-60">·</span>
                          <span className="text-[10px] font-medium opacity-90">{typeSummary}</span>
                        </span>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
