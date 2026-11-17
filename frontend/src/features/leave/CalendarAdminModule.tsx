import { useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, Upload } from 'lucide-react';
import { createCalendarEvent, importHolidays } from '../../services/calendar';

const sample = JSON.stringify([
  {
    titleEn: 'Dashain - Vijaya Dashami',
    titleNp: 'विजया दशमी',
    bsDate: '2083-07-05',
    category: 'NATIONAL',
    applicability: { all: true },
    isPaidHoliday: true,
    source: 'MOHA_RAJPATRA',
  },
], null, 2);

export default function CalendarAdminModule() {
  const [holidayJson, setHolidayJson] = useState(sample);
  const [holidayResult, setHolidayResult] = useState<string | null>(null);
  const [event, setEvent] = useState({ title: '', description: '', category: 'COMPANY_EVENT', startDateAd: '', endDateAd: '', color: '#4f46e5' });
  const [eventResult, setEventResult] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleImport = async () => {
    setSaving(true);
    try {
      const parsed = JSON.parse(holidayJson) as unknown;
      if (!Array.isArray(parsed)) throw new Error('Import JSON must be an array');
      const result = await importHolidays(parsed);
      setHolidayResult(`${result.created} created, ${result.updated} updated, ${result.skipped} skipped`);
    } catch (error) {
      setHolidayResult(error instanceof Error ? error.message : 'Unable to import holidays');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateEvent = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    setSaving(true);
    try {
      await createCalendarEvent(event);
      setEventResult('Company event created. It will now appear on employee calendars.');
      setEvent({ title: '', description: '', category: 'COMPANY_EVENT', startDateAd: '', endDateAd: '', color: '#4f46e5' });
    } catch (error) {
      setEventResult(error instanceof Error ? error.message : 'Unable to create event');
    } finally {
      setSaving(false);
    }
  };

  return <div className="space-y-6">
    <div><h2 className="text-xl font-bold text-slate-900">Calendar Administration</h2><p className="text-xs text-slate-500">Maintain verified public holidays and company events shown to employees.</p></div>
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2"><Upload className="h-4 w-4 text-indigo-600" /><h3 className="text-sm font-bold text-slate-900">Import public holidays</h3></div>
        <p className="mt-2 text-xs text-slate-500">Paste verified MOHA/Rajpatra JSON. Provide either AD or BS dates; the server validates and derives the other system.</p>
        <textarea value={holidayJson} onChange={(input) => setHolidayJson(input.target.value)} className="mt-4 h-64 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
        <button type="button" disabled={saving} onClick={() => void handleImport()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"><Upload className="h-3.5 w-3.5" />Import holidays</button>
        {holidayResult && <p className="mt-3 text-xs text-emerald-700"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />{holidayResult}</p>}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2"><CalendarPlus className="h-4 w-4 text-indigo-600" /><h3 className="text-sm font-bold text-slate-900">Create company event</h3></div>
        <form onSubmit={(formEvent) => void handleCreateEvent(formEvent)} className="mt-4 space-y-3">
          <input required value={event.title} onChange={(input) => setEvent({ ...event, title: input.target.value })} placeholder="Event title" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400" />
          <textarea value={event.description} onChange={(input) => setEvent({ ...event, description: input.target.value })} placeholder="Description" className="h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400" />
          <select value={event.category} onChange={(input) => setEvent({ ...event, category: input.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"><option value="COMPANY_EVENT">Company event</option><option value="TEAM_MEETING">Team meeting</option><option value="OFFICE_CLOSURE">Office closure</option><option value="NATIONAL_FESTIVAL">Festival / cultural event</option></select>
          <div className="grid grid-cols-2 gap-3"><input required type="date" value={event.startDateAd} onChange={(input) => setEvent({ ...event, startDateAd: input.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /><input required type="date" value={event.endDateAd} onChange={(input) => setEvent({ ...event, endDateAd: input.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60">Create event</button>
        </form>
        {eventResult && <p className="mt-3 text-xs text-emerald-700"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />{eventResult}</p>}
      </section>
    </div>
  </div>;
}
