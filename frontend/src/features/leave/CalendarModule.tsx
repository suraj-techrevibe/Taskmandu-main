import { useEffect, useMemo, useState } from 'react';
import {
  adToBs,
  formatBs,
  getBsMonthCalendar,
  toNepaliDigits,
  todayBs,
  addBsMonths,
  BS_MONTHS_NE,
  WEEKDAYS_NE,
} from '@inicrea/bikram-sambat-core';
import {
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
  Users,
  X,
} from 'lucide-react';
import {
  calculateLeaveDays,
  getCalendarEvents,
  type CalendarEvent,
  type LeaveCalculation,
} from '../../services/calendar';

interface CalendarModuleProps {
  onRequestLeave?: (startDate: string, endDate: string) => void;
  enableLeaveSelection?: boolean;
  compact?: boolean;
  onOpenFullCalendar?: () => void;
}

const WEEKDAY_HEADERS = [
  { ne: 'आइतवार', en: 'Sun', isWeekend: true },
  { ne: 'सोमवार', en: 'Mon', isWeekend: false },
  { ne: 'मंगलवार', en: 'Tue', isWeekend: false },
  { ne: 'बुधवार', en: 'Wed', isWeekend: false },
  { ne: 'बिहिवार', en: 'Thu', isWeekend: false },
  { ne: 'शुक्रवार', en: 'Fri', isWeekend: false },
  { ne: 'शनिवार', en: 'Sat', isWeekend: true },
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
    label: 'सार्वजनिक बिदा (Public Holiday)',
    badgeBg: 'bg-red-100 text-red-800',
    textColor: 'text-red-600',
    icon: CalendarDays,
  },
  NATIONAL_FESTIVAL: {
    chip: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    card: 'border-amber-200 bg-amber-50/70 text-amber-900',
    dot: 'bg-amber-500',
    label: 'पर्व / उत्सव (Festival)',
    badgeBg: 'bg-amber-100 text-amber-800',
    textColor: 'text-amber-600',
    icon: CalendarDays,
  },
  COMPANY_EVENT: {
    chip: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
    card: 'border-indigo-200 bg-indigo-50/70 text-indigo-900',
    dot: 'bg-indigo-500',
    label: 'कम्पनी कार्यक्रम (Company Event)',
    badgeBg: 'bg-indigo-100 text-indigo-800',
    textColor: 'text-indigo-600',
    icon: CalendarIcon,
  },
  TEAM_MEETING: {
    chip: 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
    card: 'border-sky-200 bg-sky-50/70 text-sky-900',
    dot: 'bg-sky-500',
    label: 'बैठक (Meeting)',
    badgeBg: 'bg-sky-100 text-sky-800',
    textColor: 'text-sky-600',
    icon: Users,
  },
  ATTENDANCE: {
    chip: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
    card: 'border-teal-200 bg-teal-50/70 text-teal-900',
    dot: 'bg-teal-500',
    label: 'हाजिरी (Attendance)',
    badgeBg: 'bg-teal-100 text-teal-800',
    textColor: 'text-teal-600',
    icon: Clock3,
  },
  APPROVED_LEAVE: {
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    card: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    dot: 'bg-emerald-500',
    label: 'स्वीकृत बिदा (Approved Leave)',
    badgeBg: 'bg-emerald-100 text-emerald-800',
    textColor: 'text-emerald-600',
    icon: CheckCircle2,
  },
  PENDING_LEAVE: {
    chip: 'bg-orange-50 text-orange-700 border-orange-200 border-dashed hover:bg-orange-100',
    card: 'border-orange-200 bg-orange-50/70 text-orange-900 border-dashed',
    dot: 'bg-orange-500',
    label: 'प्रक्रियाधीन बिदा (Pending Leave)',
    badgeBg: 'bg-orange-100 text-orange-800',
    textColor: 'text-orange-600',
    icon: Clock3,
  },
  OFFICE_CLOSURE: {
    chip: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    card: 'border-purple-200 bg-purple-50/70 text-purple-900',
    dot: 'bg-purple-500',
    label: 'कार्यालय बन्द (Office Closure)',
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

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

const pad = (value: number) => String(value).padStart(2, '0');
const iso = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

export default function CalendarModule({
  onRequestLeave,
  enableLeaveSelection = true,
  compact = false,
  onOpenFullCalendar,
}: CalendarModuleProps) {
  // Primary navigation is Bikram Sambat (BS Month & Year, e.g. 2083 Mangsir)
  const [bsDate, setBsDate] = useState(() => {
    const nowBs = todayBs();
    return { year: nowBs.year, month: nowBs.month };
  });

  const [activeTab, setActiveTab] = useState<'events' | 'leave'>(
    enableLeaveSelection ? 'leave' : 'events',
  );
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const [calculation, setCalculation] = useState<LeaveCalculation | null>(null);
  const [calculating, setCalculating] = useState(false);

  // Hamro Patro calendar grid data for the selected BS month
  const calendar = useMemo(
    () => getBsMonthCalendar(bsDate.year, bsDate.month),
    [bsDate.year, bsDate.month],
  );

  // Flattened array of all 35 or 42 grid cells (Sunday to Saturday)
  const allGridDays = useMemo(() => calendar.weeks.flat(), [calendar]);

  const startAd = allGridDays[0]?.ad ?? '';
  const endAd = allGridDays[allGridDays.length - 1]?.ad ?? '';

  // English month range label (e.g. Nov / Dec 2026)
  const adMonthRangeLabel = useMemo(() => {
    const firstDay = calendar.days.find((d) => d.day === 1);
    const lastDay = calendar.days.find((d) => d.day === calendar.daysInMonth);
    if (!firstDay || !lastDay) return '';
    const d1 = new Date(`${firstDay.ad}T00:00:00.000Z`);
    const d2 = new Date(`${lastDay.ad}T00:00:00.000Z`);
    const m1 = d1.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const m2 = d2.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const y1 = d1.getUTCFullYear();
    const y2 = d2.getUTCFullYear();
    if (m1 === m2 && y1 === y2) {
      return `${m1} ${y1}`;
    }
    if (y1 === y2) {
      return `${m1}/${m2} ${y1}`;
    }
    return `${m1} ${y1} / ${m2} ${y2}`;
  }, [calendar]);

  const loadEvents = async () => {
    if (!startAd || !endAd) return;
    setLoading(true);
    try {
      setEvents(await getCalendarEvents(startAd, endAd));
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents();
  }, [startAd, endAd]);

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

  // Index events by AD Date (YYYY-MM-DD)
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => {
      for (
        let cursor = new Date(`${event.startDateAd}T00:00:00.000Z`);
        cursor <= new Date(`${event.endDateAd}T00:00:00.000Z`);
        cursor = addDays(cursor, 1)
      ) {
        const key = iso(cursor);
        map.set(key, [...(map.get(key) ?? []), event]);
      }
    });
    return map;
  }, [events]);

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

  // Current BS month events for sidebar feed (chronologically ordered)
  const currentMonthEvents = useMemo(() => {
    const list: Array<{
      event: CalendarEvent;
      adDate: string;
      bsDay: number;
      bsMonth: number;
      weekday: number;
    }> = [];
    const seen = new Set<string>();

    calendar.days.forEach((d) => {
      const dayEvs = eventsByDate.get(d.ad) ?? [];
      dayEvs.forEach((ev) => {
        const key = `${d.ad}-${ev.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            event: ev,
            adDate: d.ad,
            bsDay: d.day,
            bsMonth: d.month,
            weekday: d.weekday,
          });
        }
      });
    });

    return list;
  }, [calendar, eventsByDate]);

  // Today details for sidebar banner
  const todayInfo = useMemo(() => {
    const nowBs = todayBs();
    const nowAd = new Date();
    const todayAdIso = `${nowAd.getFullYear()}-${pad(nowAd.getMonth() + 1)}-${pad(nowAd.getDate())}`;
    const todayEvents = eventsByDate.get(todayAdIso) ?? [];
    return {
      bsFormatted: `${toNepaliDigits(String(nowBs.day))} ${BS_MONTHS_NE[nowBs.month - 1]} ${toNepaliDigits(String(nowBs.year))}`,
      adFormatted: nowAd.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      weekdayNe: WEEKDAY_HEADERS[nowAd.getDay()]?.ne ?? '',
      events: todayEvents,
    };
  }, [eventsByDate]);

  const detailEvents = detailDate ? eventsByDate.get(detailDate) ?? [] : [];
  const detailBs = detailDate ? adToBs(detailDate) : null;
  const detailDateObj = detailDate ? new Date(`${detailDate}T00:00:00.000Z`) : null;

  return (
    <div className="space-y-4">
      {/* Hamro Patro Style Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        {/* Month & Year Title */}
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                {BS_MONTHS_NE[bsDate.month - 1]} {toNepaliDigits(String(bsDate.year))}
              </h2>
              <span className="text-sm font-medium text-slate-500">
                {calendar.monthName} · {adMonthRangeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              नेपाली पात्रो (Bikram Sambat) र इस्वी संवत् (Gregorian AD) · सार्वजनिक बिदा तथा पर्वहरू
            </p>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="flex items-center gap-2">
          {/* "आज" (Today) Red Button */}
          <button
            type="button"
            onClick={() => {
              const now = todayBs();
              setBsDate({ year: now.year, month: now.month });
            }}
            className="rounded-md bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-red-800 transition active:scale-95"
          >
            आज
          </button>

          {/* Navigation Arrows */}
          <button
            type="button"
            onClick={() => {
              const prev = addBsMonths({ year: bsDate.year, month: bsDate.month, day: 1 }, -1);
              setBsDate({ year: prev.year, month: prev.month });
            }}
            className="h-8 w-8 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition"
            aria-label="Previous BS Month"
            title="Previous BS Month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = addBsMonths({ year: bsDate.year, month: bsDate.month, day: 1 }, 1);
              setBsDate({ year: next.year, month: next.month });
            }}
            className="h-8 w-8 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition"
            aria-label="Next BS Month"
            title="Next BS Month"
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
        {/* Calendar Section */}
        <section className="relative rounded-xl border border-slate-200 bg-white shadow-2xs overflow-visible">
          {/* Weekday Labels Header (Hamro Patro Style with Red Sunday & Saturday) */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs py-2">
            {WEEKDAY_HEADERS.map((day) => (
              <div
                key={day.ne}
                className={`flex flex-col items-center justify-center py-1 ${
                  day.isWeekend ? 'text-red-600 font-black' : 'text-slate-800 font-bold'
                }`}
              >
                <span className="text-sm tracking-tight">{day.ne}</span>
                <span className="text-[10px] font-medium opacity-65 uppercase">{day.en}</span>
              </div>
            ))}
          </div>

          {/* Calendar Grid (35 or 42 cells) */}
          <div className="grid grid-cols-7 relative">
            {allGridDays.map((day, index) => {
              const dayEvents = eventsByDate.get(day.ad) ?? [];
              const hasHoliday = dayEvents.some(
                (e) => e.category === 'PUBLIC_HOLIDAY' || e.category === 'NATIONAL_FESTIVAL',
              );
              const isDateSelected = isSelected(day.ad);
              const isRangeStart = day.ad === selectedStart;
              const isRangeEnd = day.ad === selectedEnd;

              // Grid Coordinates for Smart Popover (Prevents lower rows & right columns from cutting off)
              const rowIndex = Math.floor(index / 7);
              const colIndex = index % 7;
              const isBottomHalf = rowIndex >= 3;
              const isRightHalf = colIndex >= 4;

              const popoverVerticalPos = isBottomHalf ? 'bottom-full mb-2' : 'top-full mt-2';
              const popoverHorizontalPos = isRightHalf ? 'right-0' : 'left-0';

              const isHovered = hoveredDate === day.ad;

              // Today Styling (Iconic Hamro Patro Solid Green Cell)
              const isTodayCell = day.today;

              return (
                <button
                  key={`${day.year}-${day.month}-${day.day}-${index}`}
                  type="button"
                  onClick={() => {
                    if (enableLeaveSelection) {
                      selectDate(day.ad);
                    } else {
                      setDetailDate(day.ad);
                    }
                  }}
                  onMouseEnter={() => setHoveredDate(day.ad)}
                  onMouseLeave={() => setHoveredDate(null)}
                  className={`group relative flex flex-col text-left transition-colors border-b border-r border-slate-200 p-2 ${
                    compact ? 'min-h-[104px]' : 'min-h-[124px]'
                  } ${
                    isTodayCell
                      ? 'bg-[#15803d] hover:bg-[#166534] text-white shadow-inner z-10'
                      : isRangeStart || isRangeEnd
                      ? 'z-20 bg-indigo-100 ring-2 ring-inset ring-indigo-600'
                      : isDateSelected
                      ? 'z-10 bg-indigo-50/70'
                      : isHovered
                      ? 'z-30 bg-slate-100/80 shadow-xs'
                      : day.outside
                      ? 'opacity-40 bg-slate-50/50'
                      : day.weekend
                      ? 'bg-rose-50/25 hover:bg-rose-50/60'
                      : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  {/* Top Row: Optional Today / Month tag (Left) + Gregorian AD Day (Right) */}
                  <div className="flex items-center justify-between gap-1 leading-none w-full">
                    <div className="min-w-0">
                      {isTodayCell ? (
                        <span className="inline-block rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                          आज
                        </span>
                      ) : day.day === 1 ? (
                        <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                          {BS_MONTHS_NE[day.month - 1]}
                        </span>
                      ) : null}
                    </div>

                    {/* AD Date in top right */}
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isTodayCell
                          ? 'text-white/90'
                          : isRangeStart || isRangeEnd
                          ? 'text-indigo-900'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    >
                      {new Date(day.ad).getUTCDate()}
                    </span>
                  </div>

                  {/* Center: Large Devanagari Bikram Sambat Day Number */}
                  <div className="my-1 flex items-baseline justify-center w-full">
                    <span
                      className={`text-2xl font-black tracking-tight ${
                        isTodayCell
                          ? 'text-white'
                          : day.outside
                          ? 'text-slate-400'
                          : hasHoliday || day.weekend
                          ? 'text-red-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {toNepaliDigits(String(day.day))}
                    </span>
                  </div>

                  {/* Bottom Area: Event & Leave Pills directly below date */}
                  <div className="mt-auto w-full space-y-1 pt-1">
                    {dayEvents.slice(0, 2).map((ev) => {
                      const cat = getCategoryConfig(ev.category);
                      const pillLabel = ev.titleNp || ev.title;
                      return (
                        <div
                          key={`${day.ad}-${ev.id}`}
                          title={`${ev.title}${ev.titleNp ? ` · ${ev.titleNp}` : ''}`}
                          className={`flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${
                            isTodayCell
                              ? 'border-white/30 bg-white/20 text-white backdrop-blur-2xs'
                              : cat.chip
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                              isTodayCell ? 'bg-white' : cat.dot
                            }`}
                          />
                          <span className="truncate">{pillLabel}</span>
                        </div>
                      );
                    })}

                    {dayEvents.length > 2 && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailDate(day.ad);
                        }}
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-bold cursor-pointer transition ${
                          isTodayCell
                            ? 'bg-white/20 text-white hover:bg-white/30'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                      >
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>

                  {/* Smart Directional Hover Popover (Zero Clipping on Lower Rows & Right Columns) */}
                  {isHovered && dayEvents.length > 0 && (
                    <div
                      className={`absolute ${popoverVerticalPos} ${popoverHorizontalPos} z-40 hidden w-76 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-2xl pointer-events-none md:block animate-in fade-in zoom-in-95 duration-100`}
                    >
                      {/* Popover Header with dual dates */}
                      <div className="mb-2.5 pb-2 border-b border-slate-100 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">
                            {toNepaliDigits(String(day.day))} {BS_MONTHS_NE[day.month - 1]}{' '}
                            {toNepaliDigits(String(day.year))} BS
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {new Date(day.ad).toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              timeZone: 'UTC',
                            })}
                          </p>
                        </div>
                        <span className="rounded-full bg-red-50 text-red-700 px-2 py-0.5 text-[10px] font-bold shrink-0">
                          {dayEvents.length} {dayEvents.length === 1 ? 'पर्व/बिदा' : 'पर्व/बिदाहरू'}
                        </span>
                      </div>

                      {/* Event details list */}
                      <div className="space-y-2">
                        {dayEvents.map((ev) => {
                          const cat = getCategoryConfig(ev.category);
                          const IconComp = cat.icon;
                          return (
                            <div
                              key={ev.id}
                              className={`rounded-lg border p-2.5 transition-colors ${cat.card}`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                                  <IconComp className="h-3 w-3" />
                                  {cat.label}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-bold text-slate-900 leading-snug">
                                {ev.titleNp || ev.title}
                              </p>
                              {ev.titleNp && ev.title !== ev.titleNp && (
                                <p className="text-[11px] text-slate-600 font-medium">
                                  {ev.title}
                                </p>
                              )}
                              {ev.description && (
                                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                                  {ev.description}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Hamro Patro Style Right Sidebar */}
        <aside className="space-y-4">
          {/* Top Tabs */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                activeTab === 'events'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              पर्व तथा बिदाहरू ({currentMonthEvents.length})
            </button>
            {enableLeaveSelection && (
              <button
                type="button"
                onClick={() => setActiveTab('leave')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === 'leave'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                बिदा क्यालकुलेटर
              </button>
            )}
          </div>

          {/* Today Banner (Iconic Hamro Patro Today Card) */}
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded bg-red-700 px-2 py-0.5 text-[10px] font-bold text-white">
                आज (Today)
              </span>
              <span className="text-[11px] font-bold text-slate-600">
                {todayInfo.adFormatted}
              </span>
            </div>
            <p className="mt-2 text-sm font-black text-slate-900">
              {todayInfo.bsFormatted}, {todayInfo.weekdayNe}
            </p>
            {todayInfo.events.length > 0 ? (
              <div className="mt-1.5 space-y-1">
                {todayInfo.events.map((e) => (
                  <p key={e.id} className="text-xs font-bold text-red-700">
                    • {e.titleNp || e.title}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">आज कुनै सार्वजनिक बिदा वा पर्व छैन।</p>
            )}
          </div>

          {/* Tab 1: Chronological Events List (Hamro Patro Right Rail) */}
          {activeTab === 'events' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                यस महिनाका पर्व तथा बिदाहरू
              </h3>

              {currentMonthEvents.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  यो महिनामा कुनै सार्वजनिक बिदा वा कार्यक्रम तालिकाबद्ध छैन।
                </p>
              ) : (
                <div className="mt-3 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {currentMonthEvents.map(({ event, adDate, bsDay, bsMonth }) => {
                    const cat = getCategoryConfig(event.category);
                    return (
                      <div
                        key={`sidebar-${adDate}-${event.id}`}
                        onClick={() => setDetailDate(adDate)}
                        className="group cursor-pointer rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 hover:bg-slate-100/80 hover:border-slate-300 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`h-2.5 w-2.5 rounded-full shrink-0 ${cat.dot}`}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate group-hover:text-red-700 transition">
                                {event.titleNp || event.title}
                              </p>
                              {event.titleNp && event.title !== event.titleNp && (
                                <p className="text-[10px] text-slate-500 truncate">
                                  {event.title}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-xs font-black text-slate-800">
                              {toNepaliDigits(String(bsDay))} {BS_MONTHS_NE[bsMonth - 1]}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(adDate).getUTCDate()}{' '}
                              {new Date(adDate).toLocaleDateString('en-US', { month: 'short' })}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Leave Calculator */}
          {activeTab === 'leave' && enableLeaveSelection && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  बिदा छनोट तथा हिसाब
                </h3>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="text-[11px] font-semibold text-slate-500">छानिएको मिति (Selected Range)</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {selectedStart ? (
                    selectedEnd ? (
                      `${selectedStart} → ${selectedEnd}`
                    ) : (
                      `${selectedStart} → अन्तिम मिति छान्नुहोस्`
                    )
                  ) : (
                    <span className="font-normal text-slate-400">
                      पात्रोमा मिति क्लिक गरी सुरु र अन्त्य छान्नुहोस्
                    </span>
                  )}
                </p>
              </div>

              {calculating && (
                <p className="flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  हिसाब गरिँदैछ...
                </p>
              )}

              {calculation && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-2xs">
                  <div className="flex justify-between text-slate-600">
                    <span>कुल छानिएको दिन</span>
                    <strong className="text-slate-800">{calculation.totalSelectedDays} दिन</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>सार्वजनिक बिदा (कट्टा)</span>
                    <strong className="text-red-600">
                      -{calculation.excludedHolidays.length} दिन
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>शनिवार (साप्ताहिक बिदा)</span>
                    <strong className="text-amber-600">-{calculation.weeklyOffs} दिन</strong>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-emerald-700">
                    <span className="font-bold">जम्मा कट्टा हुने बिदा</span>
                    <strong className="text-sm font-extrabold">
                      {calculation.netDeductibleDays} दिन
                    </strong>
                  </div>

                  {calculation.conflicts.length > 0 && (
                    <div className="mt-2 rounded-md bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-800">
                      पहिलेका {calculation.conflicts.length} वटा बिदा अनुरोधसँग मिति जुधेको छ।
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
                    खाली गर्नुहोस्
                  </button>
                  {selectedEnd && onRequestLeave && (
                    <button
                      type="button"
                      onClick={() => onRequestLeave(selectedStart, selectedEnd)}
                      className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-2xs transition"
                    >
                      बिदा अनुरोध गर्नुहोस्
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Bikram Sambat Information Notice */}
          <div className="rounded-xl border border-red-100 bg-red-50/50 p-3 text-xs text-red-950">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-900">नेपाल सरकार राजपत्र अनुसार</p>
                <p className="mt-0.5 text-[11px] text-red-800 leading-relaxed">
                  नेपाल सरकारको आधिकारिक राजपत्रमा प्रकाशित सार्वजनिक बिदाहरू र शनिवार स्वतः बिदा गणनाबाट कट्टा हुन्छन्।
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Day Details Modal */}
      {detailDate && (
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
                  मिति विवरण (Date Details)
                </span>
                <h2
                  id="calendar-event-details-title"
                  className="mt-1.5 text-lg font-black text-slate-900"
                >
                  {detailBs
                    ? `${toNepaliDigits(String(detailBs.day))} ${BS_MONTHS_NE[detailBs.month - 1]} ${toNepaliDigits(String(detailBs.year))} BS`
                    : ''}
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  {detailDateObj?.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    timeZone: 'UTC',
                  })}
                </p>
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
                पर्व तथा कार्यक्रमहरू ({detailEvents.length})
              </h3>
              {detailEvents.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">यस मितिमा कुनै विशेष पर्व वा बिदा छैन।</p>
              ) : (
                <div className="space-y-2">
                  {detailEvents.map((ev) => {
                    const cat = getCategoryConfig(ev.category);
                    const IconComp = cat.icon;
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-lg border p-3 transition-colors ${cat.card}`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                            <IconComp className="h-3.5 w-3.5" />
                            {cat.label}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                          {ev.titleNp || ev.title}
                        </p>
                        {ev.titleNp && ev.title !== ev.titleNp && (
                          <p className="text-xs text-slate-600 font-medium">{ev.title}</p>
                        )}
                        {ev.description && (
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                        {(ev.startTime || ev.endTime) && (
                          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                            <Clock3 className="h-3 w-3 text-slate-400" />
                            {ev.startTime}
                            {ev.endTime ? ` – ${ev.endTime}` : ''}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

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
                  यस मितिलाई बिदाको लागि छान्नुहोस्
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
