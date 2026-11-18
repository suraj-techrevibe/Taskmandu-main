import { useEffect, useMemo, useState } from 'react';
import { adToBs, formatBs, toNepaliDigits } from '@inicrea/bikram-sambat-core';
import { ChevronLeft, ChevronRight, Clock3, ExternalLink, Loader2, RefreshCw, X } from 'lucide-react';
import { calculateLeaveDays, getCalendarEvents, type CalendarEvent, type LeaveCalculation } from '../../services/calendar';

interface CalendarModuleProps {
  onRequestLeave?: (startDate: string, endDate: string) => void;
  enableLeaveSelection?: boolean;
  compact?: boolean;
  onOpenFullCalendar?: () => void;
}

const pad = (value: number) => String(value).padStart(2, '0');
const iso = (date: Date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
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

const categoryStyles: Record<string, string> = {
  PUBLIC_HOLIDAY: 'bg-rose-50 text-rose-700 border-rose-200',
  NATIONAL_FESTIVAL: 'bg-amber-50 text-amber-700 border-amber-200',
  COMPANY_EVENT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  TEAM_MEETING: 'bg-sky-50 text-sky-700 border-sky-200',
  ATTENDANCE: 'bg-teal-50 text-teal-700 border-teal-200',
  APPROVED_LEAVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_LEAVE: 'bg-orange-50 text-orange-700 border-orange-200 border-dashed',
};

function EventDetails({ events }: { events: CalendarEvent[] }) {
  if (events.length === 0) return <p className="text-xs text-slate-500">No events recorded for this date.</p>;
  return (
    <div className="space-y-2">
      {events.map((event) => (
        <div key={event.id} className={`rounded-lg border p-3 ${categoryStyles[event.category] ?? 'border-slate-200 bg-slate-50 text-slate-700'}`}>
          <p className="text-xs font-bold">{event.title}</p>
          {event.titleNp && <p className="mt-0.5 text-xs">{event.titleNp}</p>}
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide opacity-75">{event.category.replaceAll('_', ' ')}</p>
          {event.startTime && <p className="mt-1 text-[10px]">{event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}</p>}
        </div>
      ))}
    </div>
  );
}

export default function CalendarModule({ onRequestLeave, enableLeaveSelection = true, compact = false, onOpenFullCalendar }: CalendarModuleProps) {
  const [month, setMonth] = useState(() => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const [calculation, setCalculation] = useState<LeaveCalculation | null>(null);
  const [calculating, setCalculating] = useState(false);
  const bounds = useMemo(() => monthBounds(month), [month]);
  const today = useMemo(() => {
    const now = new Date();
    return iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  }, []);
  const days = useMemo(() => {
    const output: Date[] = [];
    for (let cursor = bounds.start; cursor <= bounds.end; cursor = addDays(cursor, 1)) output.push(cursor);
    return output;
  }, [bounds]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      setEvents(await getCalendarEvents(iso(bounds.start), iso(bounds.end)));
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadEvents(); }, [bounds.start.getTime(), bounds.end.getTime()]);

  useEffect(() => {
    if (!enableLeaveSelection || !selectedStart || !selectedEnd) {
      setCalculation(null);
      return;
    }
    let cancelled = false;
    setCalculating(true);
    void calculateLeaveDays(selectedStart, selectedEnd)
      .then((result) => { if (!cancelled) setCalculation(result); })
      .catch(() => { if (!cancelled) setCalculation(null); })
      .finally(() => { if (!cancelled) setCalculating(false); });
    return () => { cancelled = true; };
  }, [enableLeaveSelection, selectedStart, selectedEnd]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => {
      for (let cursor = new Date(`${event.startDateAd}T00:00:00.000Z`); cursor <= new Date(`${event.endDateAd}T00:00:00.000Z`); cursor = addDays(cursor, 1)) {
        const key = iso(cursor);
        map.set(key, [...(map.get(key) ?? []), event]);
      }
    });
    return map;
  }, [events]);

  const selectDate = (date: string) => {
    if (!enableLeaveSelection) return;
    if (!selectedStart || (selectedStart && selectedEnd)) {
      setSelectedStart(date);
      setSelectedEnd(null);
      return;
    }
    if (date < selectedStart) {
      setSelectedEnd(selectedStart);
      setSelectedStart(date);
    } else {
      setSelectedEnd(date);
    }
  };

  const isSelected = (date: string) => Boolean(selectedStart && date >= selectedStart && (!selectedEnd || date <= selectedEnd));
  const detailEvents = detailDate ? (eventsByDate.get(detailDate) ?? []) : [];
  const detailBs = detailDate ? adToBs(detailDate) : null;
  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const bsMonthLabel = formatBs(adToBs(iso(month)), 'MMMM YYYY');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <h2 className="text-xl font-bold text-slate-900">{compact ? 'Leave Calendar Overview' : 'Company Calendar'}</h2>
          <p className="text-xs text-slate-500">Public holidays, company events, leave and attendance in AD and BS.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)))} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => setMonth(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Today</button>
          <button type="button" onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)))} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
          <button type="button" onClick={() => void loadEvents()} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50" aria-label="Refresh calendar"><RefreshCw className="h-4 w-4" /></button>
          {onOpenFullCalendar && <button type="button" onClick={onOpenFullCalendar} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"><ExternalLink className="h-3.5 w-3.5" />Full view</button>}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="text-sm font-bold text-slate-900">{monthLabel}</h3><p className="text-[11px] text-slate-500">{bsMonthLabel}{enableLeaveSelection ? ' · Select a range for leave' : ' · Explore events'}</p></div>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />}
          </div>
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="py-2">{day}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const date = iso(day);
              const bs = adToBs(date);
              const dayEvents = eventsByDate.get(date) ?? [];
              const isOutside = day.getUTCMonth() !== month.getUTCMonth();
              const isToday = date === today;
              return <button key={date} type="button" onClick={() => enableLeaveSelection ? selectDate(date) : setDetailDate(date)} onMouseEnter={() => setHoveredDate(date)} onMouseLeave={() => setHoveredDate(null)} className={`relative ${compact ? 'min-h-[86px]' : 'min-h-[112px]'} border-b border-r border-slate-100 p-2 text-left align-top transition hover:bg-indigo-50/50 ${isToday ? 'bg-indigo-50 ring-2 ring-inset ring-indigo-500' : day.getUTCDay() === 6 ? 'bg-rose-50/40' : 'bg-white'} ${isOutside ? 'opacity-40' : ''} ${isSelected(date) ? 'bg-indigo-100/70 ring-2 ring-inset ring-indigo-500' : ''}`}>
                <div className={`flex items-start justify-between rounded-md px-1.5 py-1 ${isToday ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200' : ''}`}><span className={`text-sm font-bold ${isToday ? 'text-white' : day.getUTCDay() === 6 ? 'text-rose-600' : 'text-slate-800'}`}>{day.getUTCDate()}</span><span className={`text-[10px] font-semibold ${isToday ? 'text-indigo-100' : 'text-slate-500'}`}>{toNepaliDigits(String(bs.day))}</span></div>
                <div className="mt-1 text-[10px] text-slate-400">{formatBs(bs, 'MMM')}</div>
                <div className="mt-2 space-y-1">{dayEvents.slice(0, 2).map((event) => <div key={`${date}-${event.id}`} title={`${event.title}${event.titleNp ? ` · ${event.titleNp}` : ''}`} className={`truncate rounded border px-1.5 py-1 text-[10px] font-semibold ${categoryStyles[event.category] ?? 'border-slate-200 bg-slate-50 text-slate-600'}`}>{event.title}</div>)}{dayEvents.length > 2 && <div className="text-[10px] font-semibold text-slate-400">+{dayEvents.length - 2} more</div>}</div>
                {hoveredDate === date && dayEvents.length > 0 && <div className="absolute left-2 top-full z-30 hidden w-64 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xl md:block"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">{date} · {formatBs(bs, 'YYYY-MM-DD')}</p><EventDetails events={dayEvents} /></div>}
              </button>;
            })}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected leave range</h3>
            {enableLeaveSelection ? <>
              <p className="mt-3 text-sm font-semibold text-slate-800">{selectedStart ? `${selectedStart}${selectedEnd ? ` → ${selectedEnd}` : ' → choose an end date'}` : 'Select a start date'}</p>
              {calculating && <p className="mt-3 text-xs text-indigo-600">Calculating deductible days…</p>}
              {calculation && <div className="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"><div className="flex justify-between"><span className="text-slate-500">Total selected</span><strong>{calculation.totalSelectedDays} days</strong></div><div className="flex justify-between"><span className="text-slate-500">Public holidays</span><strong>{calculation.excludedHolidays.length}</strong></div><div className="flex justify-between"><span className="text-slate-500">Saturdays</span><strong>{calculation.weeklyOffs}</strong></div><div className="flex justify-between border-t border-slate-200 pt-2 text-emerald-700"><span className="font-semibold">Net leave deducted</span><strong>{calculation.netDeductibleDays} days</strong></div>{calculation.conflicts.length > 0 && <p className="pt-1 text-orange-700">This range overlaps {calculation.conflicts.length} existing request(s).</p>}</div>}
              {selectedStart && selectedEnd && onRequestLeave && <button type="button" onClick={() => onRequestLeave(selectedStart, selectedEnd)} className="mt-4 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700">Request leave for these dates</button>}
            </> : <p className="mt-3 text-xs text-slate-500">Calendar exploration mode. Leave calculation is available from an employee-linked Leave page.</p>}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Legend</h3>
            <div className="mt-3 space-y-2 text-xs text-slate-600"><div><span className="mr-2 inline-block h-2 w-2 rounded-full bg-rose-500" />Public holiday</div><div><span className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-500" />Festival / restricted</div><div><span className="mr-2 inline-block h-2 w-2 rounded-full bg-indigo-500" />Company event</div><div><span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />Approved leave</div><div><span className="mr-2 inline-block h-2 w-2 rounded-full bg-teal-600" />Attendance check-in/out</div><div><Clock3 className="mr-2 inline-block h-3 w-3 text-rose-500" />Saturday weekly off</div></div>
          </div>
          <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-5 text-xs text-indigo-900"><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-indigo-600 align-[-1px]" />Today is highlighted in indigo. Holiday data maintained by authorized HR/admin users automatically appears here and is used by the leave-day calculator.</div>
        </aside>
      </div>
      {detailDate && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailDate(null); }}>
        <div role="dialog" aria-modal="true" aria-labelledby="calendar-event-details-title" className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Calendar details</p><h2 id="calendar-event-details-title" className="mt-1 text-lg font-bold text-slate-900">{detailDate}</h2><p className="text-xs text-slate-500">BS {detailBs ? formatBs(detailBs, 'YYYY-MM-DD') : ''}</p></div>
            <button type="button" onClick={() => setDetailDate(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close calendar details"><X className="h-5 w-5" /></button>
          </div>
          <div className="mt-5"><EventDetails events={detailEvents} /></div>
        </div>
      </div>}
    </div>
  );
}
