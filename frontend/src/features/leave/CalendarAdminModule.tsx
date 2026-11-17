import { useEffect, useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, Upload } from 'lucide-react';
import { createCalendarEvent, importHolidays } from '../../services/calendar';
import { getLeaveBalance, getLeavePolicy, updateLeaveBalance, updateLeavePolicy, type LeaveBalance, type LeavePolicy } from '../../services/leave';
import type { Employee } from '../../types';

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

type HolidayDraft = {
  titleEn: string;
  titleNp: string;
  dateSystem: 'AD' | 'BS';
  adDate: string;
  bsDate: string;
  category: 'NATIONAL' | 'REGIONAL' | 'RELIGIOUS' | 'GENDER_SPECIFIC' | 'OPTIONAL';
  applicability: 'all' | 'gender' | 'branchLocation' | 'religion';
  applicabilityValue: string;
  source: 'MOHA_RAJPATRA' | 'OFFICIAL_GOVERNMENT' | 'ADMIN';
  verificationStatus: 'VERIFIED' | 'UNVERIFIED';
  isPaidHoliday: boolean;
};

const emptyHolidayDraft: HolidayDraft = {
  titleEn: '', titleNp: '', dateSystem: 'BS', adDate: '', bsDate: '', category: 'NATIONAL',
  applicability: 'all', applicabilityValue: '', source: 'MOHA_RAJPATRA', verificationStatus: 'VERIFIED', isPaidHoliday: true,
};

export default function CalendarAdminModule({ employees }: { employees: Employee[] }) {
  const [holidayJson, setHolidayJson] = useState(sample);
  const [holidayDraft, setHolidayDraft] = useState<HolidayDraft>(emptyHolidayDraft);
  const [holidayResult, setHolidayResult] = useState<string | null>(null);
  const [event, setEvent] = useState({ title: '', description: '', category: 'COMPANY_EVENT', startDateAd: '', endDateAd: '', color: '#4f46e5' });
  const [eventResult, setEventResult] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [balanceEmployeeId, setBalanceEmployeeId] = useState('');
  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [balanceSaving, setBalanceSaving] = useState(false);
  const [balanceResult, setBalanceResult] = useState<string | null>(null);
  const [leavePolicy, setLeavePolicy] = useState<LeavePolicy | null>(null);
  const [policyDraft, setPolicyDraft] = useState({ annualLeave: 0, sickLeave: 0, casualLeave: 0 });
  const [applyPolicyToExisting, setApplyPolicyToExisting] = useState(false);
  const [policySaving, setPolicySaving] = useState(false);
  const [policyResult, setPolicyResult] = useState<string | null>(null);

  useEffect(() => {
    if (!balanceEmployeeId && employees[0]?.id) setBalanceEmployeeId(employees[0].id);
  }, [balanceEmployeeId, employees]);

  useEffect(() => {
    void getLeavePolicy().then((policy) => {
      setLeavePolicy(policy);
      setPolicyDraft({ annualLeave: policy.annualLeave, sickLeave: policy.sickLeave, casualLeave: policy.casualLeave });
    }).catch((error) => setPolicyResult(error instanceof Error ? error.message : 'Unable to load leave policy'));
  }, []);

  useEffect(() => {
    if (!balanceEmployeeId) return;
    setBalanceResult(null);
    void getLeaveBalance(balanceEmployeeId).then(setBalance).catch((error) => {
      setBalance(null);
      setBalanceResult(error instanceof Error ? error.message : 'Unable to load leave balance');
    });
  }, [balanceEmployeeId]);

  const saveBalance = async () => {
    if (!balance || !balanceEmployeeId) return;
    setBalanceSaving(true);
    try {
      const updated = await updateLeaveBalance(balanceEmployeeId, {
        annualLeave: balance.annualLeave,
        sickLeave: balance.sickLeave,
        casualLeave: balance.casualLeave,
      });
      setBalance(updated);
      setBalanceResult('Leave balance updated successfully.');
    } catch (error) {
      setBalanceResult(error instanceof Error ? error.message : 'Unable to update leave balance');
    } finally {
      setBalanceSaving(false);
    }
  };

  const savePolicy = async () => {
    setPolicySaving(true);
    setPolicyResult(null);
    try {
      const updated = await updateLeavePolicy({ ...policyDraft, applyToExisting: applyPolicyToExisting });
      setLeavePolicy(updated);
      setPolicyDraft({ annualLeave: updated.annualLeave, sickLeave: updated.sickLeave, casualLeave: updated.casualLeave });
      setApplyPolicyToExisting(false);
      setPolicyResult(applyPolicyToExisting ? 'Company policy and existing employee balances updated.' : 'Company default leave policy updated.');
      if (balanceEmployeeId) setBalance(await getLeaveBalance(balanceEmployeeId));
    } catch (error) {
      setPolicyResult(error instanceof Error ? error.message : 'Unable to update leave policy');
    } finally {
      setPolicySaving(false);
    }
  };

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

  const addHolidayDraft = () => {
    if (!holidayDraft.titleEn.trim()) {
      setHolidayResult('English holiday title is required');
      return;
    }
    if (holidayDraft.dateSystem === 'AD' && !holidayDraft.adDate) {
      setHolidayResult('AD date is required');
      return;
    }
    if (holidayDraft.dateSystem === 'BS' && !/^\d{4}-\d{2}-\d{2}$/.test(holidayDraft.bsDate)) {
      setHolidayResult('BS date must use YYYY-MM-DD format');
      return;
    }
    if (holidayDraft.applicability !== 'all' && !holidayDraft.applicabilityValue.trim()) {
      setHolidayResult('Enter the selected eligibility value');
      return;
    }
    let applicability: Record<string, unknown> = { all: true };
    if (holidayDraft.applicability !== 'all') {
      applicability = { [holidayDraft.applicability]: holidayDraft.applicabilityValue.trim() };
    }
    try {
      const current = JSON.parse(holidayJson) as unknown;
      if (!Array.isArray(current)) throw new Error('Existing JSON must be an array');
      const record = {
        titleEn: holidayDraft.titleEn.trim(),
        titleNp: holidayDraft.titleNp.trim(),
        ...(holidayDraft.dateSystem === 'AD' ? { adDate: holidayDraft.adDate } : { bsDate: holidayDraft.bsDate }),
        category: holidayDraft.category,
        applicability,
        isPaidHoliday: holidayDraft.isPaidHoliday,
        source: holidayDraft.source,
        verificationStatus: holidayDraft.verificationStatus,
      };
      setHolidayJson(JSON.stringify([...current, record], null, 2));
      setHolidayDraft(emptyHolidayDraft);
      setHolidayResult('Holiday record added to the JSON draft. Review it, then import.');
    } catch (error) {
      setHolidayResult(error instanceof Error ? error.message : 'Unable to add holiday record');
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
        <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Add a holiday record</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input value={holidayDraft.titleEn} onChange={(input) => setHolidayDraft({ ...holidayDraft, titleEn: input.target.value })} placeholder="Title in English *" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400" />
            <input value={holidayDraft.titleNp} onChange={(input) => setHolidayDraft({ ...holidayDraft, titleNp: input.target.value })} placeholder="Title in Nepali" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400" />
            <select value={holidayDraft.category} onChange={(input) => setHolidayDraft({ ...holidayDraft, category: input.target.value as HolidayDraft['category'] })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="NATIONAL">National</option><option value="REGIONAL">Regional</option><option value="RELIGIOUS">Religious</option><option value="GENDER_SPECIFIC">Gender-specific</option><option value="OPTIONAL">Optional</option></select>
            <select value={holidayDraft.source} onChange={(input) => setHolidayDraft({ ...holidayDraft, source: input.target.value as HolidayDraft['source'] })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="MOHA_RAJPATRA">MOHA / Rajpatra</option><option value="OFFICIAL_GOVERNMENT">Official government</option><option value="ADMIN">Admin entry</option></select>
            <select value={holidayDraft.dateSystem} onChange={(input) => setHolidayDraft({ ...holidayDraft, dateSystem: input.target.value as HolidayDraft['dateSystem'], adDate: '', bsDate: '' })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="BS">BS date</option><option value="AD">AD date</option></select>
            {holidayDraft.dateSystem === 'BS' ? <input required pattern="\d{4}-\d{2}-\d{2}" value={holidayDraft.bsDate} onChange={(input) => setHolidayDraft({ ...holidayDraft, bsDate: input.target.value })} placeholder="BS date: YYYY-MM-DD *" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400" /> : <input required type="date" value={holidayDraft.adDate} onChange={(input) => setHolidayDraft({ ...holidayDraft, adDate: input.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />}
            <select value={holidayDraft.applicability} onChange={(input) => setHolidayDraft({ ...holidayDraft, applicability: input.target.value as HolidayDraft['applicability'], applicabilityValue: '' })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="all">Applies to everyone</option><option value="gender">Gender-specific</option><option value="branchLocation">Specific branch</option><option value="religion">Specific religion</option></select>
            {holidayDraft.applicability !== 'all' ? <input value={holidayDraft.applicabilityValue} onChange={(input) => setHolidayDraft({ ...holidayDraft, applicabilityValue: input.target.value })} placeholder={holidayDraft.applicability === 'branchLocation' ? 'Branch name *' : holidayDraft.applicability === 'religion' ? 'Religion *' : 'Gender, e.g. female *'} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-400" /> : <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"><input type="checkbox" checked={holidayDraft.isPaidHoliday} onChange={(input) => setHolidayDraft({ ...holidayDraft, isPaidHoliday: input.target.checked })} /> Paid holiday</label>}
            <select value={holidayDraft.verificationStatus} onChange={(input) => setHolidayDraft({ ...holidayDraft, verificationStatus: input.target.value as HolidayDraft['verificationStatus'] })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="VERIFIED">Verified</option><option value="UNVERIFIED">Needs verification</option></select>
            {holidayDraft.applicability !== 'all' && <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"><input type="checkbox" checked={holidayDraft.isPaidHoliday} onChange={(input) => setHolidayDraft({ ...holidayDraft, isPaidHoliday: input.target.checked })} /> Paid holiday</label>}
          </div>
          <button type="button" onClick={addHolidayDraft} className="mt-3 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Add record to JSON</button>
        </div>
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
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2"><CalendarPlus className="h-4 w-4 text-indigo-600" /><h3 className="text-sm font-bold text-slate-900">Leave balance administration</h3></div>
      <p className="mt-2 text-xs text-slate-500">Set annual, sick, and casual leave entitlements for each employee. This management UI is restricted to authorized leave approvers.</p>
      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div><h4 className="text-xs font-bold text-indigo-900">Company default leave policy</h4><p className="text-[10px] text-indigo-700">New employee balances inherit these values. Existing individual balances remain unchanged unless explicitly updated.</p></div>{leavePolicy?.updatedAt && <span className="text-[10px] text-indigo-600">Updated {new Date(leavePolicy.updatedAt).toLocaleDateString()}</span>}</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {(['annualLeave', 'sickLeave', 'casualLeave'] as const).map((field) => <label key={field} className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">{field === 'annualLeave' ? 'Annual' : field === 'sickLeave' ? 'Sick' : 'Casual'} default<input type="number" min="0" max="365" value={policyDraft[field]} onChange={(event) => setPolicyDraft((current) => ({ ...current, [field]: Math.max(0, Math.min(365, Number(event.target.value) || 0)) }))} className="mt-1.5 w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500" /></label>)}
        </div>
        <label className="mt-3 flex items-start gap-2 text-[11px] text-slate-700"><input type="checkbox" checked={applyPolicyToExisting} onChange={(event) => setApplyPolicyToExisting(event.target.checked)} className="mt-0.5" /><span><strong>Apply to all existing active employees</strong><br /><span className="text-slate-500">This overwrites individual allocations. The server blocks the change if a new allocation is below already-used approved leave.</span></span></label>
        <button type="button" onClick={() => void savePolicy()} disabled={policySaving} className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{policySaving ? 'Saving policy…' : 'Save company policy'}</button>
        {policyResult && <p className={`mt-2 text-xs ${policyResult.includes('updated') ? 'text-emerald-700' : 'text-rose-700'}`}>{policyResult}</p>}
      </div>
      <div className="mt-5 border-t border-slate-100 pt-4"><h4 className="text-xs font-bold text-slate-800">Individual employee override</h4><p className="mt-1 text-[10px] text-slate-500">Use this when an employee has a different entitlement from the company default.</p></div>
      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,150px))_auto] md:items-end">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Employee<select value={balanceEmployeeId} onChange={(event) => setBalanceEmployeeId(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"><option value="">Select employee</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select></label>
        {(['annualLeave', 'sickLeave', 'casualLeave'] as const).map((field) => {
          const used = balance?.[field === 'annualLeave' ? 'usedAnnualLeave' : field === 'sickLeave' ? 'usedSickLeave' : 'usedCasualLeave'] ?? 0;
          const remaining = balance?.[field === 'annualLeave' ? 'remainingAnnualLeave' : field === 'sickLeave' ? 'remainingSickLeave' : 'remainingCasualLeave'] ?? 0;
          return <label key={field} className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{field === 'annualLeave' ? 'Annual' : field === 'sickLeave' ? 'Sick' : 'Casual'} days<input type="number" min={used} max="365" step="1" disabled={!balance} value={balance?.[field] ?? ''} onChange={(event) => setBalance((current) => current ? { ...current, [field]: Math.max(used, Math.min(365, Number(event.target.value) || 0)) } : current)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 disabled:bg-slate-50" /><span className="mt-1 block normal-case tracking-normal text-slate-500">{used} used · {remaining} remaining</span></label>;
        })}
        <button type="button" onClick={() => void saveBalance()} disabled={!balance || balanceSaving} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{balanceSaving ? 'Saving…' : 'Save balance'}</button>
      </div>
      {balanceResult && <p className={`mt-3 text-xs ${balanceResult.includes('successfully') ? 'text-emerald-700' : 'text-rose-700'}`}>{balanceResult}</p>}
    </section>
  </div>;
}
