import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  adToBs,
  bsMonthName,
  formatBs,
  toNepaliDigits,
  BS_MONTHS_NE,
  WEEKDAYS_SHORT_NE,
} from '@inicrea/bikram-sambat-core';
import {
  Building2,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  calculateLeaveDays,
  getCalendarEvents,
  quickToggleDateHoliday,
  toggleHolidayOfficeStatus,
  type CalendarEvent,
  type LeaveCalculation,
} from '../../services/calendar';
import { toast } from '../../services/toast';
import type { Employee } from '../../types';

interface CalendarModuleProps {
  onRequestLeave?: (startDate: string, endDate: string) => void;
  enableLeaveSelection?: boolean;
  canManageHolidayStatus?: boolean;
  canFilterByStaff?: boolean;
  employees?: Employee[];
  compact?: boolean;
  onOpenFullCalendar?: () => void;
}

const pad = (value: number) => String(value).padStart(2, '0');
const iso = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

function monthBounds(month: Date) {
  const first = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
  const start = addDays(first, -first.getUTCDay());
  const last = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
  const end = addDays(last, 6 - last.getUTCDay());
  return { start, end };
}

const WEEKDAY_HEADERS = [
  { en: 'Sun', ne: WEEKDAYS_SHORT_NE[0] ?? 'आइत', isWeeklyOff: false },
  { en: 'Mon', ne: WEEKDAYS_SHORT_NE[1] ?? 'सोम', isWeeklyOff: false },
  { en: 'Tue', ne: WEEKDAYS_SHORT_NE[2] ?? 'मङ्गल', isWeeklyOff: false },
  { en: 'Wed', ne: WEEKDAYS_SHORT_NE[3] ?? 'बुध', isWeeklyOff: false },
  { en: 'Thu', ne: WEEKDAYS_SHORT_NE[4] ?? 'बिहि', isWeeklyOff: false },
  { en: 'Fri', ne: WEEKDAYS_SHORT_NE[5] ?? 'शुक्र', isWeeklyOff: false },
  { en: 'Sat', ne: WEEKDAYS_SHORT_NE[6] ?? 'शनि', isWeeklyOff: true },
];

export const categoryMeta: Record<
  string,
  {
    chip: string;
    card: string;
    dot: string;
    label: string;
    badgeBg: string;
    textColor: string;
    icon: typeof CalendarIcon;
  }
> = {
  PUBLIC_HOLIDAY: {
    chip: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',
    card: 'border-red-200 bg-red-50/70 text-red-900',
    dot: 'bg-red-500',
    label: 'Public Holiday',
    badgeBg: 'bg-red-100 text-red-800',
    textColor: 'text-red-600',
    icon: CalendarDays,
  },
  NATIONAL_FESTIVAL: {
    chip: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    card: 'border-amber-200 bg-amber-50/70 text-amber-900',
    dot: 'bg-amber-500',
    label: 'Festival / Restricted',
    badgeBg: 'bg-amber-100 text-amber-800',
    textColor: 'text-amber-600',
    icon: CalendarDays,
  },
  COMPANY_EVENT: {
    chip: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
    card: 'border-indigo-200 bg-indigo-50/70 text-indigo-900',
    dot: 'bg-indigo-500',
    label: 'Company Event',
    badgeBg: 'bg-indigo-100 text-indigo-800',
    textColor: 'text-indigo-600',
    icon: CalendarIcon,
  },
  TEAM_MEETING: {
    chip: 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
    card: 'border-sky-200 bg-sky-50/70 text-sky-900',
    dot: 'bg-sky-500',
    label: 'Team Meeting',
    badgeBg: 'bg-sky-100 text-sky-800',
    textColor: 'text-sky-600',
    icon: Users,
  },
  ATTENDANCE: {
    chip: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
    card: 'border-teal-200 bg-teal-50/70 text-teal-900',
    dot: 'bg-teal-500',
    label: 'Attendance',
    badgeBg: 'bg-teal-100 text-teal-800',
    textColor: 'text-teal-600',
    icon: Clock3,
  },
  APPROVED_LEAVE: {
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    card: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    dot: 'bg-emerald-500',
    label: 'Approved Leave',
    badgeBg: 'bg-emerald-100 text-emerald-800',
    textColor: 'text-emerald-600',
    icon: CheckCircle2,
  },
  PENDING_LEAVE: {
    chip: 'bg-orange-50 text-orange-700 border-orange-200 border-dashed hover:bg-orange-100',
    card: 'border-orange-200 bg-orange-50/70 text-orange-900 border-dashed',
    dot: 'bg-orange-500',
    label: 'Pending Leave',
    badgeBg: 'bg-orange-100 text-orange-800',
    textColor: 'text-orange-600',
    icon: Clock3,
  },
  OFFICE_CLOSURE: {
    chip: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    card: 'border-purple-200 bg-purple-50/70 text-purple-900',
    dot: 'bg-purple-500',
    label: 'Office Closure',
    badgeBg: 'bg-purple-100 text-purple-800',
    textColor: 'text-purple-600',
    icon: CalendarIcon,
  },
};

function getCategoryConfig(category: string) {
  return (
    categoryMeta[category] ?? {
      chip: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
      card: 'border-slate-200 bg-slate-50 text-slate-700',
      dot: 'bg-slate-400',
      label: category.replaceAll('_', ' '),
      badgeBg: 'bg-slate-100 text-slate-700',
      textColor: 'text-slate-700',
      icon: CalendarIcon,
    }
  );
}

function formatBsDual(bs: { year: number; month: number; day: number }) {
  const enName = bsMonthName(bs.month);
  const neName = BS_MONTHS_NE[bs.month - 1] ?? enName;
  return {
    en: `${enName} ${bs.day}, ${bs.year} BS`,
    ne: `${toNepaliDigits(String(bs.day))} ${neName} ${toNepaliDigits(String(bs.year))}`,
  };
}

function EventCardList({
  events,
  emptyText = 'No events scheduled for this date.',
}: {
  events: CalendarEvent[];
  emptyText?: string;
}) {
  if (events.length === 0) {
    return <p className="text-xs text-slate-400 py-2">{emptyText}</p>;
  }

  return (
    <div className="space-y-2">
      {events.map((ev) => {
        const isOpenGovtHoliday = ev.source === 'HOLIDAY' && ev.isOfficeClosed === false;
        const cat = getCategoryConfig(ev.category);
        const IconComp = cat.icon;
        const cardStyle = isOpenGovtHoliday
          ? 'border-amber-200 bg-amber-50/70 text-amber-950'
          : cat.card;
        return (
          <div key={ev.id} className={`rounded-lg border p-2.5 transition-colors ${cardStyle}`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                <IconComp className="h-3 w-3" />
                {isOpenGovtHoliday ? 'BS Govt Holiday · Office Open' : cat.label}
              </span>
              {ev.source === 'HOLIDAY' ? (
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                    isOpenGovtHoliday
                      ? 'bg-slate-900 text-white'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  {isOpenGovtHoliday ? 'Office Open' : 'Office Closed'}
                </span>
              ) : (
                ev.isAllDay && (
                  <span className="rounded bg-white/70 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                    All day
                  </span>
                )
              )}
            </div>
            <p className="mt-1 text-xs font-bold text-slate-900 leading-snug">{ev.title}</p>
            {ev.titleNp && ev.titleNp !== ev.title && (
              <p className="mt-0.5 text-[11px] text-slate-600 font-medium">{ev.titleNp}</p>
            )}
            {ev.description && (
              <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{ev.description}</p>
            )}
            {(ev.startTime || ev.endTime) && (
              <p className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-600 font-medium">
                <Clock3 className="h-3 w-3 text-slate-400" />
                {ev.startTime}
                {ev.endTime ? ` – ${ev.endTime}` : ''}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function CalendarModule({
  onRequestLeave,
  enableLeaveSelection = true,
  canManageHolidayStatus = false,
  canFilterByStaff = false,
  employees = [],
  compact = false,
  onOpenFullCalendar,
}: CalendarModuleProps) {
  // Primary navigation is Gregorian (AD Month & Year, e.g. November 2026)
  const [month, setMonth] = useState(
    () => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)),
  );
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [activeTab, setActiveTab] = useState<'events' | 'leave'>(
    enableLeaveSelection ? 'leave' : 'events',
  );
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [leaveStaffFilter, setLeaveStaffFilter] = useState('ALL');
  const [leaveTimeScope, setLeaveTimeScope] = useState<'upcoming' | 'all' | 'past'>('upcoming');
  const [leaveSearchInput, setLeaveSearchInput] = useState('');
  const [debouncedLeaveSearch, setDebouncedLeaveSearch] = useState('');
  const [focusedCalendarDate, setFocusedCalendarDate] = useState<string | null>(null);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const [calculation, setCalculation] = useState<LeaveCalculation | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [togglingHolidayId, setTogglingHolidayId] = useState<string | null>(null);
  const [notifyStaffOnToggle, setNotifyStaffOnToggle] = useState(false);
  const [quickTitleEn, setQuickTitleEn] = useState('');
  const [quickIsGovtHoliday, setQuickIsGovtHoliday] = useState(true);
  const [quickIsOfficeClosed, setQuickIsOfficeClosed] = useState(true);
  const [quickSaving, setQuickSaving] = useState(false);

  const bounds = useMemo(() => monthBounds(month), [month]);

  const today = useMemo(() => {
    const now = new Date();
    return iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  }, []);

  const days = useMemo(() => {
    const output: Date[] = [];
    for (let cursor = bounds.start; cursor <= bounds.end; cursor = addDays(cursor, 1)) {
      output.push(cursor);
    }
    return output;
  }, [bounds]);

  const startAd = iso(bounds.start);
  const endAd = iso(bounds.end);

  // Primary AD month label (e.g. November 2026)
  const adMonthLabel = month.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // Secondary BS month span covering the active AD month
  const bsMonthRangeLabel = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
    const lastOfMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
    const bsFirst = adToBs(iso(firstOfMonth));
    const bsLast = adToBs(iso(lastOfMonth));
    const m1En = bsMonthName(bsFirst.month);
    const m2En = bsMonthName(bsLast.month);
    const m1Ne = BS_MONTHS_NE[bsFirst.month - 1] ?? m1En;
    const m2Ne = BS_MONTHS_NE[bsLast.month - 1] ?? m2En;

    if (bsFirst.month === bsLast.month && bsFirst.year === bsLast.year) {
      return `${m1En} ${bsFirst.year} BS (${m1Ne} ${toNepaliDigits(String(bsFirst.year))})`;
    }
    if (bsFirst.year === bsLast.year) {
      return `${m1En} / ${m2En} ${bsFirst.year} BS (${m1Ne} / ${m2Ne} ${toNepaliDigits(String(bsFirst.year))})`;
    }
    return `${m1En} ${bsFirst.year} / ${m2En} ${bsLast.year} BS`;
  }, [month]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      setEvents(await getCalendarEvents(startAd, endAd, selectedStaffId || undefined));
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const refreshLeaveCalculation = () => {
    if (!enableLeaveSelection || !selectedStart || !selectedEnd) return;
    void calculateLeaveDays(selectedStart, selectedEnd)
      .then((result) => setCalculation(result))
      .catch(() => setCalculation(null));
  };

  const handleToggleHolidayStatus = async (holidayId: string, nextOfficeClosed: boolean) => {
    if (!canManageHolidayStatus || togglingHolidayId) return;
    setTogglingHolidayId(holidayId);
    try {
      const updated = await toggleHolidayOfficeStatus(holidayId, nextOfficeClosed, notifyStaffOnToggle);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.holidayId === holidayId
            ? {
                ...ev,
                isOfficeClosed: updated.isOfficeClosed,
                isGovernmentHoliday: updated.isGovernmentHoliday,
                color: updated.isOfficeClosed ? '#ef4444' : '#f59e0b',
              }
            : ev,
        ),
      );
      toast.success(
        updated.isOfficeClosed
          ? `${updated.titleEn}: Office marked Closed (AD & BS Red)`
          : `${updated.titleEn}: Office marked Running (AD Black · BS Red)`,
      );
      refreshLeaveCalculation();
    } catch {
      // Global toast handles API error
    } finally {
      setTogglingHolidayId(null);
    }
  };

  const handleQuickSaveHoliday = async () => {
    if (!canManageHolidayStatus || !detailDate || quickSaving) return;
    setQuickSaving(true);
    try {
      const created = await quickToggleDateHoliday({
        adDate: detailDate,
        titleEn: quickTitleEn.trim() || (quickIsGovtHoliday ? 'Nepal Govt Holiday' : 'Office Holiday'),
        isGovernmentHoliday: quickIsGovtHoliday,
        isOfficeClosed: quickIsOfficeClosed,
        notifyEmployees: notifyStaffOnToggle,
      });
      toast.success(`Saved holiday schedule for ${created.adDate}`);
      setQuickTitleEn('');
      await loadEvents();
      refreshLeaveCalculation();
    } catch {
      // Global toast handles API error
    } finally {
      setQuickSaving(false);
    }
  };

  useEffect(() => {
    void loadEvents();
  }, [startAd, endAd, selectedStaffId]);

  // Throttle/debounce search input in Leaves panel
  useEffect(() => {
    const trimmed = leaveSearchInput.trim().toLowerCase();
    if (!trimmed) {
      setDebouncedLeaveSearch('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedLeaveSearch(trimmed);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [leaveSearchInput]);

  useEffect(() => {
    if (!enableLeaveSelection || !selectedStart || !selectedEnd) {
      setCalculation(null);
      return;
    }
    let cancelled = false;
    setCalculating(true);
    void calculateLeaveDays(selectedStart, selectedEnd)
      .then((result) => {
        if (!cancelled) setCalculation(result);
      })
      .catch(() => {
        if (!cancelled) setCalculation(null);
      })
      .finally(() => {
        if (!cancelled) setCalculating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enableLeaveSelection, selectedStart, selectedEnd]);

  // Unfiltered-by-staff map of all events/leaves for this period
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const closedHolidayDates = new Set<string>();

    events.forEach((event) => {
      if (event.source === 'LEAVE') return;
      for (
        let cursor = new Date(`${event.startDateAd}T00:00:00.000Z`);
        cursor <= new Date(`${event.endDateAd}T00:00:00.000Z`);
        cursor = addDays(cursor, 1)
      ) {
        const key = iso(cursor);
        if (event.source === 'HOLIDAY' && event.isOfficeClosed !== false) {
          closedHolidayDates.add(key);
        }
        map.set(key, [...(map.get(key) ?? []), event]);
      }
    });

    events.forEach((event) => {
      if (event.source !== 'LEAVE') return;
      const excluded = new Set(event.excludedDates ?? []);
      const staffKey = event.employeeId || event.employeeName || event.title;
      const staffLabel = event.employeeName?.trim() || '';
      const rawLeaveType = event.leaveType?.trim() || event.title;

      for (
        let cursor = new Date(`${event.startDateAd}T00:00:00.000Z`);
        cursor <= new Date(`${event.endDateAd}T00:00:00.000Z`);
        cursor = addDays(cursor, 1)
      ) {
        if (cursor.getUTCDay() === 6) continue;
        const key = iso(cursor);
        if (closedHolidayDates.has(key) || excluded.has(key)) continue;

        const dayList = map.get(key) ?? [];
        const existingIdx = dayList.findIndex(
          (item) =>
            item.source === 'LEAVE' &&
            (item.employeeId || item.employeeName || item.title) === staffKey,
        );

        if (existingIdx >= 0) {
          const existing = dayList[existingIdx];
          const mergedType = Array.from(
            new Set([existing.leaveType, rawLeaveType].filter((v): v is string => Boolean(v))),
          ).join(' + ');
          const nextList = [...dayList];
          nextList[existingIdx] = {
            ...existing,
            category:
              existing.category === 'APPROVED_LEAVE' || event.category === 'APPROVED_LEAVE'
                ? 'APPROVED_LEAVE'
                : 'PENDING_LEAVE',
            leaveType: mergedType,
            title: staffLabel ? `${staffLabel} · ${mergedType}` : mergedType,
          };
          map.set(key, nextList);
        } else {
          map.set(key, [...dayList, event]);
        }
      }
    });

    return map;
  }, [events]);

  // Staff-scoped map used by the grid & detail modal when a staff filter is active
  const visibleEventsByDate = useMemo(() => {
    const activeStaffKey = selectedStaffId || (leaveStaffFilter !== 'ALL' ? leaveStaffFilter : '');
    if (!activeStaffKey) return eventsByDate;
    const scoped = new Map<string, CalendarEvent[]>();
    eventsByDate.forEach((list, dateKey) => {
      scoped.set(
        dateKey,
        list.filter((ev) => {
          if (ev.source !== 'LEAVE') return true;
          const staffKey = ev.employeeId || ev.employeeName || ev.title;
          return staffKey === activeStaffKey;
        }),
      );
    });
    return scoped;
  }, [eventsByDate, selectedStaffId, leaveStaffFilter]);

  const selectDate = (adDate: string) => {
    if (!enableLeaveSelection) return;
    setActiveTab('leave');
    if (!selectedStart || (selectedStart && selectedEnd)) {
      setSelectedStart(adDate);
      setSelectedEnd(null);
      return;
    }
    if (adDate < selectedStart) {
      setSelectedEnd(selectedStart);
      setSelectedStart(adDate);
    } else {
      setSelectedEnd(adDate);
    }
  };

  const isSelected = (adDate: string) =>
    Boolean(selectedStart && adDate >= selectedStart && (!selectedEnd || adDate <= selectedEnd));

  // Chronological events & holidays ONLY (no leaves) for This Month's Events
  const currentMonthEvents = useMemo(() => {
    const activeMonth = month.getUTCMonth();
    const activeYear = month.getUTCFullYear();
    const seen = new Set<string>();
    const list: Array<{
      event: CalendarEvent;
      adDate: string;
      dayObj: Date;
      bs: { year: number; month: number; day: number };
    }> = [];

    days.forEach((d) => {
      if (d.getUTCMonth() !== activeMonth || d.getUTCFullYear() !== activeYear) return;
      const adDate = iso(d);
      const dayEvs = eventsByDate.get(adDate) ?? [];
      if (dayEvs.length === 0) return;
      const bs = adToBs(adDate);
      dayEvs.forEach((ev) => {
        if (ev.category === 'ATTENDANCE' || ev.source === 'LEAVE') return;
        const key = `${adDate}-${ev.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ event: ev, adDate, dayObj: d, bs });
        }
      });
    });

    return list;
  }, [days, month, eventsByDate]);

  // Leaves this month grouped cleanly by staff with time scope + search throttle
  const currentMonthStaffLeaves = useMemo(() => {
    const activeMonth = month.getUTCMonth();
    const activeYear = month.getUTCFullYear();
    const byStaff = new Map<
      string,
      {
        staffKey: string;
        employeeId?: string;
        staffName: string;
        allDays: Array<{
          adDate: string;
          dayObj: Date;
          leaveLabel: string;
          isPending: boolean;
        }>;
      }
    >();

    days.forEach((d) => {
      if (d.getUTCMonth() !== activeMonth || d.getUTCFullYear() !== activeYear) return;
      const adDate = iso(d);
      const dayEvs = eventsByDate.get(adDate) ?? [];
      dayEvs.forEach((ev) => {
        if (ev.source !== 'LEAVE') return;
        const staffKey = ev.employeeId || ev.employeeName || ev.title;
        const staffName =
          ev.employeeName?.trim() || ev.title.split(' · ')[0]?.trim() || 'Staff Member';
        const leaveLabel = ev.leaveType?.trim() || ev.title;
        const isPending = ev.category === 'PENDING_LEAVE';
        const bucket = byStaff.get(staffKey) ?? {
          staffKey,
          employeeId: ev.employeeId,
          staffName,
          allDays: [],
        };
        if (!bucket.allDays.some((item) => item.adDate === adDate)) {
          bucket.allDays.push({ adDate, dayObj: d, leaveLabel, isPending });
        }
        byStaff.set(staffKey, bucket);
      });
    });

    return Array.from(byStaff.values()).sort((a, b) => a.staffName.localeCompare(b.staffName));
  }, [days, month, eventsByDate]);

  const leaveCountsByScope = useMemo(() => {
    let upcomingStaff = 0;
    let pastStaff = 0;
    let upcomingDays = 0;
    let pastDays = 0;
    for (const s of currentMonthStaffLeaves) {
      const u = s.allDays.filter((d) => d.adDate >= today).length;
      const p = s.allDays.filter((d) => d.adDate < today).length;
      if (u > 0) upcomingStaff += 1;
      if (p > 0) pastStaff += 1;
      upcomingDays += u;
      pastDays += p;
    }
    return { upcomingStaff, pastStaff, upcomingDays, pastDays, allStaff: currentMonthStaffLeaves.length };
  }, [currentMonthStaffLeaves, today]);

  const filteredMonthStaffLeaves = useMemo(() => {
    return currentMonthStaffLeaves
      .filter((s) => leaveStaffFilter === 'ALL' || s.staffKey === leaveStaffFilter)
      .map((s) => {
        const scopedDays = s.allDays.filter((d) => {
          if (leaveTimeScope === 'upcoming') return d.adDate >= today;
          if (leaveTimeScope === 'past') return d.adDate < today;
          return true;
        });
        return { ...s, days: scopedDays };
      })
      .filter((s) => s.days.length > 0)
      .filter((s) => {
        if (!debouncedLeaveSearch) return true;
        if (s.staffName.toLowerCase().includes(debouncedLeaveSearch)) return true;
        return s.days.some(
          (d) =>
            d.leaveLabel.toLowerCase().includes(debouncedLeaveSearch) ||
            d.adDate.includes(debouncedLeaveSearch),
        );
      });
  }, [currentMonthStaffLeaves, leaveStaffFilter, leaveTimeScope, today, debouncedLeaveSearch]);

  // Today card data (AD primary, BS secondary)
  const todayInfo = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const todayBsDate = adToBs(today);
    const bsDual = formatBsDual(todayBsDate);
    return {
      adFormatted: todayUtc.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      bsFormatted: `${bsDual.en} (${bsDual.ne})`,
      events: (visibleEventsByDate.get(today) ?? []).filter(
        (ev) => ev.category !== 'ATTENDANCE' && ev.source !== 'LEAVE',
      ),
    };
  }, [today, visibleEventsByDate]);

  const detailEvents = detailDate ? visibleEventsByDate.get(detailDate) ?? [] : [];
  const detailBs = detailDate ? adToBs(detailDate) : null;
  const detailBsDual = detailBs ? formatBsDual(detailBs) : null;
  const detailDateObj = detailDate ? new Date(`${detailDate}T00:00:00.000Z`) : null;

  return (
    <div className="space-y-4">
      {/* Header Bar (AD Primary, BS Secondary) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">{adMonthLabel}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {bsMonthRangeLabel}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {compact ? 'Leave Calendar · ' : ''}Gregorian (AD) & Bikram Sambat (BS) dual calendar · Public holidays, festivals, and leave sync.
          </p>
        </div>

        {/* Navigation & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {canFilterByStaff && employees.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                aria-label="Filter calendar by staff"
                className="h-8 max-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600"
              >
                <option value="">All Staff Calendar</option>
                {[...employees]
                  .sort((a, b) =>
                    `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`),
                  )
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
              </select>
              {selectedStaffId && (
                <button
                  type="button"
                  onClick={() => setSelectedStaffId('')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  title="Clear staff filter"
                  aria-label="Clear staff filter"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              setMonth(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)))
            }
            className="rounded-md bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-red-800 transition active:scale-95"
          >
            Today
          </button>

          <button
            type="button"
            onClick={() =>
              setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)))
            }
            className="h-8 w-8 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition"
            aria-label="Previous month"
            title="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)))
            }
            className="h-8 w-8 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition"
            aria-label="Next month"
            title="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void loadEvents()}
            className="h-8 w-8 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition"
            aria-label="Refresh calendar"
            title="Refresh calendar"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-red-600' : ''}`} />
          </button>

          {onOpenFullCalendar && (
            <button
              type="button"
              onClick={onOpenFullCalendar}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-2xs"
            >
              <ExternalLink className="h-3 w-3" />
              Full view
            </button>
          )}
        </div>
      </div>

      {/* Main Calendar + Right Sidebar Layout */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Calendar Grid Container */}
        <section className="relative rounded-xl border border-slate-200 bg-white shadow-2xs overflow-visible">
          {/* Dual-Calendar Legend (AD = Office Schedule · BS = Nepal Govt Calendar) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2 text-[11px] text-slate-600 rounded-t-xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-flex items-center gap-0.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                  AD · BS
                </span>
                <span>Office Closed Holiday</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">
                  <span className="text-slate-900">AD</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-red-600">BS</span>
                </span>
                <span>Govt BS Holiday (Office Open)</span>
              </span>
            </div>
            {canManageHolidayStatus && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Management: click a date or holiday to toggle office closure
              </span>
            )}
          </div>

          {/* Weekday Labels Header (AD Primary, BS Secondary, Saturday Weekly Off Highlighted) */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs py-2">
            {WEEKDAY_HEADERS.map((day) => (
              <div
                key={day.en}
                className={`flex flex-col items-center justify-center py-1 ${day.isWeeklyOff ? 'text-red-600 font-black' : 'text-slate-800 font-bold'
                  }`}
              >
                <span className="text-sm uppercase tracking-wide">{day.en}</span>
                <span className="text-[10px] font-medium opacity-65">{day.ne}</span>
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 relative">
            {days.map((day, index) => {
              const adDate = iso(day);
              const bs = adToBs(adDate);
              const dayEvents = visibleEventsByDate.get(adDate) ?? [];
              const holidayEvents = dayEvents.filter(
                (e) => e.category === 'PUBLIC_HOLIDAY' || e.category === 'NATIONAL_FESTIVAL',
              );
              const isOutside = day.getUTCMonth() !== month.getUTCMonth();
              const isTodayCell = adDate === today;
              const isFocusedLeaveCell = focusedCalendarDate === adDate;
              const isSaturday = day.getUTCDay() === 6;
              const hasClosedHoliday = holidayEvents.some((e) => e.isOfficeClosed !== false);
              const hasBsHoliday = holidayEvents.some((e) => e.isGovernmentHoliday !== false);
              const isOfficeClosedDay = hasClosedHoliday || isSaturday;
              const isBsHighlightedDay = hasBsHoliday || isSaturday;
              const isDateSelected = isSelected(adDate);
              const isRangeStart = adDate === selectedStart;
              const isRangeEnd = adDate === selectedEnd;

              // Grid Coordinates for Smart Popover (Prevents lower rows & right columns from cutting off)
              const rowIndex = Math.floor(index / 7);
              const colIndex = index % 7;
              const isBottomHalf = rowIndex >= 3;
              const isRightHalf = colIndex >= 4;

              const popoverVerticalPos = isBottomHalf ? 'bottom-full mb-2' : 'top-full mt-2';
              const popoverHorizontalPos = isRightHalf ? 'right-0' : 'left-0';

              const isHovered = hoveredDate === adDate;
              const bsDual = formatBsDual(bs);

              return (
                <button
                  key={adDate}
                  type="button"
                  onClick={() => {
                    if (enableLeaveSelection) {
                      selectDate(adDate);
                    } else {
                      setDetailDate(adDate);
                    }
                  }}
                  onMouseEnter={() => setHoveredDate(adDate)}
                  onMouseLeave={() => setHoveredDate(null)}
                  className={`group relative flex flex-col text-left transition-colors border-b border-r border-slate-200 p-2 ${compact ? 'min-h-[104px]' : 'min-h-[124px]'
                    } ${isTodayCell
                      ? 'bg-[#15803d] hover:bg-[#166534] text-white shadow-inner z-10'
                      : isFocusedLeaveCell
                        ? 'z-20 bg-emerald-50 ring-2 ring-inset ring-emerald-600'
                      : isRangeStart || isRangeEnd
                        ? 'z-20 bg-indigo-100 ring-2 ring-inset ring-indigo-600'
                        : isDateSelected
                          ? 'z-10 bg-indigo-50/70'
                          : isHovered
                            ? 'z-30 bg-slate-100/80 shadow-xs'
                            : isOutside
                              ? 'opacity-40 bg-slate-50/50'
                              : isSaturday
                                ? 'bg-rose-50/25 hover:bg-rose-50/60'
                                : hasClosedHoliday
                                  ? 'bg-red-50/25 hover:bg-red-50/50'
                                  : 'bg-white hover:bg-slate-50'
                    }`}
                >
                  {/* Top Row: Optional Today / BS Month Transition Tag (Left) + Secondary BS Day (Right) */}
                  <div className="flex items-center justify-between gap-1 leading-none w-full">
                    <div className="min-w-0">
                      {isTodayCell ? (
                        <span className="inline-block rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                          Today
                        </span>
                      ) : bs.day === 1 ? (
                        <span
                          className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600"
                          title={bsDual.en}
                        >
                          {bsMonthName(bs.month)} 1
                        </span>
                      ) : null}
                    </div>

                    {/* Secondary BS Day in top right (Red on Nepal govt BS holiday or Saturday) */}
                    <span
                      title={bsDual.en}
                      className={`text-xs shrink-0 ${isTodayCell
                          ? isBsHighlightedDay
                            ? 'rounded bg-red-600 px-1 py-0.5 font-bold text-white'
                            : 'font-semibold text-white/90'
                          : isOutside
                            ? isBsHighlightedDay
                              ? 'font-semibold text-red-400'
                              : 'font-semibold text-slate-400'
                            : isBsHighlightedDay
                              ? 'font-bold text-red-600'
                              : isRangeStart || isRangeEnd
                                ? 'font-semibold text-indigo-900'
                                : 'font-semibold text-slate-400 group-hover:text-slate-600'
                        }`}
                    >
                      {toNepaliDigits(String(bs.day))}
                    </span>
                  </div>

                  {/* Center: Large Primary Gregorian AD Day Number (Red when Office Closed, Black when BS Govt Holiday Only) */}
                  <div className="my-1 flex items-baseline justify-center w-full">
                    <span
                      className={`text-2xl font-black tracking-tight ${isTodayCell
                          ? 'text-white'
                          : isOutside
                            ? 'text-slate-400'
                            : isOfficeClosedDay
                              ? 'text-red-600'
                              : hasBsHoliday
                                ? 'text-slate-950'
                                : 'text-slate-800'
                        }`}
                    >
                      {day.getUTCDate()}
                    </span>
                  </div>

                  {/* Bottom Area: English-First Event & Leave Pills directly below date */}
                  <div className="mt-auto w-full space-y-1 pt-1">
                    {dayEvents.slice(0, 2).map((ev) => {
                      const isOpenGovtHoliday = ev.source === 'HOLIDAY' && ev.isOfficeClosed === false;
                      const cat = getCategoryConfig(ev.category);
                      return (
                        <div
                          key={`${adDate}-${ev.id}`}
                          title={`${ev.title}${ev.titleNp ? ` · ${ev.titleNp}` : ''}${
                            ev.source === 'HOLIDAY'
                              ? isOpenGovtHoliday
                                ? ' (Office Open)'
                                : ' (Office Closed)'
                              : ''
                          }`}
                          className={`flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${isTodayCell
                              ? 'border-white/30 bg-white/20 text-white backdrop-blur-2xs'
                              : isOpenGovtHoliday
                                ? 'border-amber-200 bg-amber-50 text-amber-900'
                                : cat.chip
                            }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full shrink-0 ${isTodayCell
                                ? 'bg-white'
                                : isOpenGovtHoliday
                                  ? 'bg-red-500'
                                  : cat.dot
                              }`}
                          />
                          <span className="truncate">{ev.title}</span>
                          {isOpenGovtHoliday && !isTodayCell && (
                            <span className="ml-auto shrink-0 rounded bg-slate-900/10 px-1 text-[8px] font-bold text-slate-700">
                              Open
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {dayEvents.length > 2 && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailDate(adDate);
                        }}
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-bold cursor-pointer transition ${isTodayCell
                            ? 'bg-white/20 text-white hover:bg-white/30'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                      >
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>

                  {/* Smart Directional Hover Popover (AD Primary, BS Secondary) */}
                  {isHovered && dayEvents.length > 0 && (
                    <div
                      className={`absolute ${popoverVerticalPos} ${popoverHorizontalPos} z-40 hidden w-76 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-2xl pointer-events-none md:block animate-in fade-in zoom-in-95 duration-100`}
                    >
                      <div className="mb-2.5 pb-2 border-b border-slate-100 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">
                            {day.toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              timeZone: 'UTC',
                            })}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {bsDual.en} · {bsDual.ne}
                          </p>
                        </div>
                        <span className="rounded-full bg-red-50 text-red-700 px-2 py-0.5 text-[10px] font-bold shrink-0">
                          {dayEvents.length} {dayEvents.length === 1 ? 'event' : 'events'}
                        </span>
                      </div>

                      <EventCardList events={dayEvents} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Sidebar (AD Primary, BS Secondary) */}
        <aside className="space-y-4">
          {/* Top Tabs */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${activeTab === 'events'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Events & Holidays ({currentMonthEvents.length})
            </button>
            {enableLeaveSelection && (
              <button
                type="button"
                onClick={() => setActiveTab('leave')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${activeTab === 'leave'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Leave Calculator
              </button>
            )}
          </div>

          {/* Today Banner */}
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded bg-red-700 px-2 py-0.5 text-[10px] font-bold text-white">
                Today
              </span>
              <span className="text-[11px] font-semibold text-slate-600">
                {todayInfo.bsFormatted}
              </span>
            </div>
            <p className="mt-2 text-sm font-black text-slate-900">{todayInfo.adFormatted}</p>
            {todayInfo.events.length > 0 ? (
              <div className="mt-1.5 space-y-1">
                {todayInfo.events.map((e) => (
                  <p key={e.id} className="text-xs font-bold text-red-700">
                    • {e.title}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                No public holidays or events scheduled for today.
              </p>
            )}
          </div>

          {/* Tab 1: Chronological Events Only + Separate Leaves Section */}
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  This Month&apos;s Events
                </h3>

                {currentMonthEvents.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">
                    No public holidays or events scheduled for {adMonthLabel}.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {currentMonthEvents.map(({ event, adDate, dayObj, bs }) => {
                    const cat = getCategoryConfig(event.category);
                    const bsNeMonth = BS_MONTHS_NE[bs.month - 1] ?? bsMonthName(bs.month);
                    const isHolidayEvent = event.source === 'HOLIDAY' && Boolean(event.holidayId);
                    const isOpenGovtHoliday = isHolidayEvent && event.isOfficeClosed === false;
                    return (
                      <div
                        key={`sidebar-${adDate}-${event.id}`}
                        onClick={() => setDetailDate(adDate)}
                        className="group cursor-pointer rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 hover:bg-slate-100/80 hover:border-slate-300 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                isOpenGovtHoliday ? 'bg-red-500' : cat.dot
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate group-hover:text-red-700 transition">
                                {event.title}
                              </p>
                              {event.titleNp && event.titleNp !== event.title && (
                                <p className="text-[10px] text-slate-500 truncate">
                                  {event.titleNp}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p
                              className={`text-xs font-black ${
                                isHolidayEvent
                                  ? isOpenGovtHoliday
                                    ? 'text-slate-900'
                                    : 'text-red-600'
                                  : 'text-slate-800'
                              }`}
                            >
                              {dayObj.getUTCDate()}{' '}
                              {dayObj.toLocaleDateString('en-US', {
                                month: 'short',
                                timeZone: 'UTC',
                              })}
                            </p>
                            <p
                              className={`text-[10px] ${
                                isHolidayEvent && event.isGovernmentHoliday !== false
                                  ? 'font-semibold text-red-600'
                                  : 'text-slate-400'
                              }`}
                            >
                              {toNepaliDigits(String(bs.day))} {bsNeMonth}
                            </p>
                          </div>
                        </div>

                        {isHolidayEvent && (
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                isOpenGovtHoliday
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {isOpenGovtHoliday ? 'Office Open (AD Black)' : 'Office Closed (AD & BS Red)'}
                            </span>

                            {canManageHolidayStatus && event.holidayId && (
                              <button
                                type="button"
                                disabled={togglingHolidayId === event.holidayId}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleToggleHolidayStatus(
                                    event.holidayId!,
                                    isOpenGovtHoliday,
                                  );
                                }}
                                className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50"
                              >
                                {togglingHolidayId === event.holidayId
                                  ? 'Saving…'
                                  : isOpenGovtHoliday
                                    ? 'Close Office'
                                    : 'Keep Office Open'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  </div>
                )}
              </div>

              {/* Production Leaves This Month card with Upcoming/Past/All tabs, throttled search, and staff filter */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Leaves ({filteredMonthStaffLeaves.length})
                    </h3>
                    <p className="text-[10px] font-medium text-slate-400">
                      Click a staff member to filter grid · click a day to inspect
                    </p>
                  </div>
                  {(leaveStaffFilter !== 'ALL' || leaveSearchInput || focusedCalendarDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeaveStaffFilter('ALL');
                        setLeaveSearchInput('');
                        setDebouncedLeaveSearch('');
                        setFocusedCalendarDate(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                    >
                      <X className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                </div>

                {/* Upcoming / All / Past filter tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                  {(
                    [
                      { id: 'upcoming', label: `Upcoming (${leaveCountsByScope.upcomingDays})` },
                      { id: 'all', label: `All (${leaveCountsByScope.upcomingDays + leaveCountsByScope.pastDays})` },
                      { id: 'past', label: `Past (${leaveCountsByScope.pastDays})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLeaveTimeScope(tab.id)}
                      className={`cursor-pointer rounded-md py-1 text-center transition ${
                        leaveTimeScope === tab.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Throttled search + Staff dropdown */}
                {currentMonthStaffLeaves.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_130px]">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={leaveSearchInput}
                        onChange={(e) => setLeaveSearchInput(e.target.value)}
                        placeholder="Search staff or leave type..."
                        aria-label="Search staff leave"
                        className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-[11px] font-medium text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white"
                      />
                      {leaveSearchInput && (
                        <button
                          type="button"
                          onClick={() => {
                            setLeaveSearchInput('');
                            setDebouncedLeaveSearch('');
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                          aria-label="Clear leave search"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <select
                      value={leaveStaffFilter}
                      onChange={(e) => {
                        setLeaveStaffFilter(e.target.value);
                        setFocusedCalendarDate(null);
                      }}
                      aria-label="Filter leaves by staff"
                      className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-semibold text-slate-700 outline-none focus:border-teal-600 focus:bg-white"
                    >
                      <option value="ALL">All Staff ({currentMonthStaffLeaves.length})</option>
                      {currentMonthStaffLeaves.map((s) => (
                        <option key={s.staffKey} value={s.staffKey}>
                          {s.staffName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filteredMonthStaffLeaves.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 py-5 px-3 text-center">
                    <p className="text-xs font-medium text-slate-500">
                      {leaveTimeScope === 'upcoming' && leaveCountsByScope.pastDays > 0
                        ? `No upcoming leaves remaining in ${adMonthLabel}.`
                        : `No matching leaves in ${adMonthLabel}.`}
                    </p>
                    {leaveTimeScope === 'upcoming' && leaveCountsByScope.pastDays > 0 && (
                      <button
                        type="button"
                        onClick={() => setLeaveTimeScope('all')}
                        className="mt-1.5 cursor-pointer text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        Show all ({leaveCountsByScope.pastDays} past leave days)
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="max-h-[320px] space-y-2.5 overflow-y-auto pr-1">
                    {filteredMonthStaffLeaves.map((staff) => {
                      const isSelectedStaff = leaveStaffFilter === staff.staffKey;
                      return (
                        <div
                          key={staff.staffKey}
                          onClick={() => {
                            setLeaveStaffFilter((prev) =>
                              prev === staff.staffKey ? 'ALL' : staff.staffKey,
                            );
                            setFocusedCalendarDate(null);
                          }}
                          className={`cursor-pointer rounded-xl border p-2.5 transition ${
                            isSelectedStaff
                              ? 'border-teal-400 bg-teal-50/60 ring-1 ring-teal-200'
                              : 'border-slate-100 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {staff.staffName}
                            </p>
                            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              {staff.days.length} {staff.days.length === 1 ? 'day' : 'days'}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {staff.days.map((item) => {
                              const isPastDay = item.adDate < today;
                              const isFocusedChip = focusedCalendarDate === item.adDate;
                              return (
                                <button
                                  key={`${staff.staffKey}-${item.adDate}`}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLeaveStaffFilter(staff.staffKey);
                                    setFocusedCalendarDate(item.adDate);
                                    setDetailDate(item.adDate);
                                  }}
                                  title={`${item.adDate} · ${item.leaveLabel}${isPastDay ? ' (Past)' : ''}`}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                    isFocusedChip
                                      ? 'border-teal-600 bg-teal-700 text-white shadow-2xs'
                                      : item.isPending
                                      ? 'border-amber-200 border-dashed bg-amber-50 text-amber-800 hover:bg-amber-100'
                                      : isPastDay
                                      ? 'border-slate-200 bg-white/80 text-slate-500 hover:bg-slate-100'
                                      : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                                  }`}
                                >
                                  <span>
                                    {item.dayObj.getUTCDate()}{' '}
                                    {item.dayObj.toLocaleDateString('en-US', {
                                      month: 'short',
                                      timeZone: 'UTC',
                                    })}
                                  </span>
                                  <span className={isFocusedChip ? 'opacity-90' : 'opacity-70'}>
                                    · {item.leaveLabel}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Leave Calculator */}
          {activeTab === 'leave' && enableLeaveSelection && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Leave Range Calculator
                </h3>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="text-[11px] font-semibold text-slate-500">Selected Range</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {selectedStart ? (
                    selectedEnd ? (
                      `${selectedStart} → ${selectedEnd}`
                    ) : (
                      `${selectedStart} → Select end date`
                    )
                  ) : (
                    <span className="font-normal text-slate-400">
                      Click calendar dates to choose start & end
                    </span>
                  )}
                </p>
              </div>

              {calculating && (
                <p className="flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Calculating deductible days...
                </p>
              )}

              {calculation && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-2xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Total calendar days</span>
                    <strong className="text-slate-800">{calculation.totalSelectedDays} days</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Public holidays (excluded)</span>
                    <strong className="text-red-600">
                      -{calculation.excludedHolidays.length} days
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Saturdays (weekly off)</span>
                    <strong className="text-amber-600">-{calculation.weeklyOffs} days</strong>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-emerald-700">
                    <span className="font-bold">Net deductible days</span>
                    <strong className="text-sm font-extrabold">
                      {calculation.netDeductibleDays} days
                    </strong>
                  </div>

                  {calculation.conflicts.length > 0 && (
                    <div className="mt-2 rounded-md bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-800">
                      Overlaps {calculation.conflicts.length} existing leave request(s).
                    </div>
                  )}
                </div>
              )}

              {selectedStart && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStart(null);
                      setSelectedEnd(null);
                      setCalculation(null);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                  >
                    Clear
                  </button>
                  {selectedEnd && onRequestLeave && (
                    <button
                      type="button"
                      onClick={() => onRequestLeave(selectedStart, selectedEnd)}
                      className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-2xs transition"
                    >
                      Request leave
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Nepal Gazette Information Notice */}
          <div className="rounded-xl border border-red-100 bg-red-50/50 p-3 text-xs text-red-950">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-900">Nepal Gazette Holiday Sync</p>
                <p className="mt-0.5 text-[11px] text-red-800 leading-relaxed">
                  Official Nepal Rajpatra public holidays and Saturdays are automatically excluded
                  from employee leave deductions.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Day Details Modal */}
      {detailDate && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailDate(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-event-details-title"
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
                  <CalendarDays className="h-3 w-3" />
                  Date Details
                </span>
                <h2
                  id="calendar-event-details-title"
                  className="mt-1.5 text-lg font-black text-slate-900"
                >
                  {detailDateObj?.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    timeZone: 'UTC',
                  })}
                </h2>
                {detailBsDual && (
                  <p className="text-xs font-semibold text-slate-500">
                    Bikram Sambat: {detailBsDual.en} · {detailBsDual.ne} (
                    {detailBs ? formatBs(detailBs, 'YYYY-MM-DD') : ''})
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailDate(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                aria-label="Close calendar details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Events &amp; Observations ({detailEvents.length})
              </h3>
              <EventCardList events={detailEvents} />
            </div>

            {canManageHolidayStatus && (
              <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-900">
                    <Building2 className="h-4 w-4 text-teal-700" />
                    Management Holiday Office Control
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyStaffOnToggle}
                      onChange={(e) => setNotifyStaffOnToggle(e.target.checked)}
                    />
                    Notify staff
                  </label>
                </div>

                {detailEvents.some((ev) => ev.source === 'HOLIDAY' && ev.holidayId) ? (
                  <div className="space-y-2">
                    {detailEvents
                      .filter((ev) => ev.source === 'HOLIDAY' && ev.holidayId)
                      .map((ev) => {
                        const isClosed = ev.isOfficeClosed !== false;
                        const busy = togglingHolidayId === ev.holidayId;
                        return (
                          <div
                            key={`toggle-${ev.holidayId}`}
                            className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2"
                          >
                            <p className="text-xs font-bold text-slate-900">{ev.title}</p>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={busy || isClosed}
                                onClick={() => void handleToggleHolidayStatus(ev.holidayId!, true)}
                                className={`rounded-lg px-2.5 py-2 text-xs font-bold border transition ${
                                  isClosed
                                    ? 'border-red-600 bg-red-600 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700'
                                }`}
                              >
                                Office Closed (AD &amp; BS Red)
                              </button>
                              <button
                                type="button"
                                disabled={busy || !isClosed}
                                onClick={() => void handleToggleHolidayStatus(ev.holidayId!, false)}
                                className={`rounded-lg px-2.5 py-2 text-xs font-bold border transition ${
                                  !isClosed
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                                }`}
                              >
                                Office Open (AD Black · BS Red)
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
                    <p className="text-[11px] font-semibold text-slate-600">
                      No holiday on this date yet. Trigger a holiday / office closure rule:
                    </p>
                    <input
                      type="text"
                      value={quickTitleEn}
                      onChange={(e) => setQuickTitleEn(e.target.value)}
                      placeholder="Holiday title (e.g. Ghode Jatra / Company Holiday)"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-600"
                    />
                    <div className="flex flex-wrap gap-3 text-[11px] font-medium text-slate-700">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={quickIsGovtHoliday}
                          onChange={(e) => setQuickIsGovtHoliday(e.target.checked)}
                        />
                        BS Govt Holiday (BS Red)
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={quickIsOfficeClosed}
                          onChange={(e) => setQuickIsOfficeClosed(e.target.checked)}
                        />
                        Close Office (AD Red)
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={quickSaving}
                      onClick={() => void handleQuickSaveHoliday()}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {quickSaving ? 'Saving…' : 'Save Holiday Schedule'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {enableLeaveSelection && (
              <div className="mt-6 border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    selectDate(detailDate);
                    setDetailDate(null);
                  }}
                  className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition shadow-2xs"
                >
                  Select this date for leave
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
