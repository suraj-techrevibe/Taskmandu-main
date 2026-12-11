import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Building2,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  createCalendarEvent,
  importHolidays,
  listHolidays,
  toggleHolidayOfficeStatus,
  type HolidayRecord,
} from '../../services/calendar';
import {
  getLeaveBalance,
  getLeavePolicy,
  updateLeaveBalance,
  updateLeavePolicy,
  type LeaveBalance,
  type LeavePolicy,
} from '../../services/leave';
import type { Employee } from '../../types';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import StaffLeaveScheduleTab from './components/StaffLeaveScheduleTab';

const sample = JSON.stringify(
  [
    {
      titleEn: 'Dashain - Vijaya Dashami',
      titleNp: 'विजया दशमी',
      bsDate: '2083-07-05',
      category: 'NATIONAL',
      applicability: { all: true },
      isPaidHoliday: true,
      source: 'MOHA_RAJPATRA',
    },
  ],
  null,
  2,
);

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
  isGovernmentHoliday: boolean;
  isOfficeClosed: boolean;
  isPaidHoliday: boolean;
};

const emptyHolidayDraft: HolidayDraft = {
  titleEn: '',
  titleNp: '',
  dateSystem: 'BS',
  adDate: '',
  bsDate: '',
  category: 'NATIONAL',
  applicability: 'all',
  applicabilityValue: '',
  source: 'MOHA_RAJPATRA',
  verificationStatus: 'VERIFIED',
  isGovernmentHoliday: true,
  isOfficeClosed: true,
  isPaidHoliday: true,
};

const INPUT_CLASS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15';

export default function CalendarAdminModule({ employees }: { employees: Employee[] }) {
  const [activeTab, setActiveTab] = useState<'staff-leaves' | 'schedule' | 'events' | 'balances'>(
    'staff-leaves',
  );
  const [holidayJson, setHolidayJson] = useState(sample);
  const [showJsonEditor, setShowJsonEditor] = useState(false);
  const [holidayDraft, setHolidayDraft] = useState<HolidayDraft>(emptyHolidayDraft);
  const [holidayResult, setHolidayResult] = useState<string | null>(null);
  const [event, setEvent] = useState({
    title: '',
    description: '',
    category: 'COMPANY_EVENT',
    startDateAd: '',
    endDateAd: '',
    color: '#4f46e5',
  });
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
  const [scheduleMonth, setScheduleMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [holidaysLoading, setHolidaysLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [notifyStaff, setNotifyStaff] = useState(false);
  const [scheduleResult, setScheduleResult] = useState<string | null>(null);

  const loadMonthHolidays = async (monthStr: string) => {
    const [year, month] = monthStr.split('-').map(Number);
    if (!year || !month) return;
    const from = `${monthStr}-01`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const to = `${monthStr}-${String(lastDay).padStart(2, '0')}`;
    setHolidaysLoading(true);
    try {
      setHolidays(await listHolidays(from, to));
    } catch {
      setHolidays([]);
    } finally {
      setHolidaysLoading(false);
    }
  };

  useEffect(() => {
    void loadMonthHolidays(scheduleMonth);
  }, [scheduleMonth]);

  const handleToggleOfficeClosed = async (holiday: HolidayRecord, nextClosed: boolean) => {
    setTogglingId(holiday.id);
    setScheduleResult(null);
    try {
      const updated = await toggleHolidayOfficeStatus(holiday.id, nextClosed, notifyStaff);
      setHolidays((prev) => prev.map((item) => (item.id === holiday.id ? updated : item)));
      setScheduleResult(
        `${updated.titleEn}: marked as ${
          updated.isOfficeClosed
            ? 'Office Closed (AD & BS Red)'
            : 'Office Open (AD Black · BS Red)'
        }.`,
      );
    } catch (error) {
      setScheduleResult(error instanceof Error ? error.message : 'Unable to update holiday status');
    } finally {
      setTogglingId(null);
    }
  };

  useEffect(() => {
    if (!balanceEmployeeId && employees[0]?.id) setBalanceEmployeeId(employees[0].id);
  }, [balanceEmployeeId, employees]);

  useEffect(() => {
    void getLeavePolicy()
      .then((policy) => {
        setLeavePolicy(policy);
        setPolicyDraft({
          annualLeave: policy.annualLeave,
          sickLeave: policy.sickLeave,
          casualLeave: policy.casualLeave,
        });
      })
      .catch((error) =>
        setPolicyResult(error instanceof Error ? error.message : 'Unable to load leave policy'),
      );
  }, []);

  useEffect(() => {
    if (!balanceEmployeeId) return;
    setBalanceResult(null);
    void getLeaveBalance(balanceEmployeeId)
      .then(setBalance)
      .catch((error) => {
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
      const updated = await updateLeavePolicy({
        ...policyDraft,
        applyToExisting: applyPolicyToExisting,
      });
      setLeavePolicy(updated);
      setPolicyDraft({
        annualLeave: updated.annualLeave,
        sickLeave: updated.sickLeave,
        casualLeave: updated.casualLeave,
      });
      setApplyPolicyToExisting(false);
      setPolicyResult(
        applyPolicyToExisting
          ? 'Company policy and existing employee balances updated.'
          : 'Company default leave policy updated.',
      );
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
      setHolidayResult(
        `${result.created} created, ${result.updated} updated, ${result.skipped} skipped`,
      );
      void loadMonthHolidays(scheduleMonth);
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
        ...(holidayDraft.dateSystem === 'AD'
          ? { adDate: holidayDraft.adDate }
          : { bsDate: holidayDraft.bsDate }),
        category: holidayDraft.category,
        applicability,
        isGovernmentHoliday: holidayDraft.isGovernmentHoliday,
        isOfficeClosed: holidayDraft.isOfficeClosed,
        isPaidHoliday: holidayDraft.isPaidHoliday,
        source: holidayDraft.source,
        verificationStatus: holidayDraft.verificationStatus,
      };
      setHolidayJson(JSON.stringify([...current, record], null, 2));
      setHolidayDraft(emptyHolidayDraft);
      setShowJsonEditor(true);
      setHolidayResult('Holiday record added to the JSON draft. Review it, then click Import.');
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
      setEvent({
        title: '',
        description: '',
        category: 'COMPANY_EVENT',
        startDateAd: '',
        endDateAd: '',
        color: '#4f46e5',
      });
    } catch (error) {
      setEventResult(error instanceof Error ? error.message : 'Unable to create event');
    } finally {
      setSaving(false);
    }
  };

  const closedHolidayCount = useMemo(
    () => holidays.filter((h) => h.isOfficeClosed !== false).length,
    [holidays],
  );

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Calendar Administration
            </h2>
            <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-800">
              {employees.length} Active Staff
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Inspect staff leave days, manage AD vs BS office holiday schedules, events, and leave
            policies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
            {holidays.length} month {holidays.length === 1 ? 'holiday' : 'holidays'}
          </Badge>
          <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
            {closedHolidayCount} office closed
          </Badge>
          {leavePolicy && (
            <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
              Default: {leavePolicy.annualLeave}A / {leavePolicy.sickLeave}S /{' '}
              {leavePolicy.casualLeave}C
            </Badge>
          )}
        </div>
      </div>

      {/* Tabbed Navigation */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as typeof activeTab)}
        className="space-y-4"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 p-1.5 sm:w-fit">
          <TabsTrigger value="staff-leaves" className="h-8 gap-1.5 px-3 text-xs">
            <CalendarCheck2 className="h-3.5 w-3.5" />
            Staff Leave Days
          </TabsTrigger>
          <TabsTrigger value="schedule" className="h-8 gap-1.5 px-3 text-xs">
            <Building2 className="h-3.5 w-3.5" />
            Holiday Schedule ({holidays.length})
          </TabsTrigger>
          <TabsTrigger value="events" className="h-8 gap-1.5 px-3 text-xs">
            <CalendarPlus className="h-3.5 w-3.5" />
            Holidays &amp; Events
          </TabsTrigger>
          <TabsTrigger value="balances" className="h-8 gap-1.5 px-3 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Policy &amp; Balances
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Staff Leave Days */}
        <TabsContent value="staff-leaves">
          <StaffLeaveScheduleTab
            employees={employees}
            holidays={holidays}
            month={scheduleMonth}
            onMonthChange={setScheduleMonth}
          />
        </TabsContent>

        {/* Tab 2: Holiday Office Schedule (AD vs BS) */}
        <TabsContent value="schedule">
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Building2 className="h-4 w-4 text-teal-700" />
                    Holiday Office Schedule (AD vs BS)
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Control whether the office closes on Nepal Government BS holidays. Office Closed
                    shows both AD &amp; BS in red; Office Open keeps AD black and BS red.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={notifyStaff}
                      onChange={(e) => setNotifyStaff(e.target.checked)}
                      className="accent-teal-700"
                    />
                    Notify active staff
                  </label>
                  <input
                    type="month"
                    value={scheduleMonth}
                    onChange={(e) => e.target.value && setScheduleMonth(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {holidaysLoading ? (
                <p className="py-8 text-center text-xs text-slate-400">Loading month holidays…</p>
              ) : holidays.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                  No holidays found for {scheduleMonth}.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {holidays.map((holiday) => {
                    const isClosed = holiday.isOfficeClosed !== false;
                    const busy = togglingId === holiday.id;
                    return (
                      <div
                        key={holiday.id}
                        className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-xs font-extrabold ${
                                isClosed ? 'text-red-600' : 'text-slate-900'
                              }`}
                            >
                              {holiday.adDate} AD
                            </span>
                            <span className="text-slate-300">·</span>
                            <span
                              className={`text-xs font-bold ${
                                holiday.isGovernmentHoliday !== false
                                  ? 'text-red-600'
                                  : 'text-slate-600'
                              }`}
                            >
                              {holiday.bsDate} BS
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isClosed ? 'bg-red-50 text-red-700' : 'bg-slate-900 text-white'
                              }`}
                            >
                              {isClosed ? 'Office Closed' : 'Office Open'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-bold text-slate-900">
                            {holiday.titleEn}
                            {holiday.titleNp ? (
                              <span className="ml-1.5 font-medium text-slate-500">
                                ({holiday.titleNp})
                              </span>
                            ) : null}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || isClosed}
                            onClick={() => void handleToggleOfficeClosed(holiday, true)}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                              isClosed
                                ? 'border-red-600 bg-red-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700'
                            }`}
                          >
                            Office Closed
                          </button>
                          <button
                            type="button"
                            disabled={busy || !isClosed}
                            onClick={() => void handleToggleOfficeClosed(holiday, false)}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                              !isClosed
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                            }`}
                          >
                            Office Open
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {scheduleResult && (
                <p className="mt-3 text-xs font-medium text-teal-800">{scheduleResult}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Holidays & Events */}
        <TabsContent value="events">
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Upload className="h-4 w-4 text-teal-700" />
                  Import Public Holidays
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Add individual holiday records or import verified MOHA/Rajpatra JSON batches.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                    Add a holiday record
                  </p>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <input
                      value={holidayDraft.titleEn}
                      onChange={(input) =>
                        setHolidayDraft({ ...holidayDraft, titleEn: input.target.value })
                      }
                      placeholder="Title in English *"
                      className={INPUT_CLASS}
                    />
                    <input
                      value={holidayDraft.titleNp}
                      onChange={(input) =>
                        setHolidayDraft({ ...holidayDraft, titleNp: input.target.value })
                      }
                      placeholder="Title in Nepali"
                      className={INPUT_CLASS}
                    />
                    <select
                      value={holidayDraft.category}
                      onChange={(input) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          category: input.target.value as HolidayDraft['category'],
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="NATIONAL">National</option>
                      <option value="REGIONAL">Regional</option>
                      <option value="RELIGIOUS">Religious</option>
                      <option value="GENDER_SPECIFIC">Gender-specific</option>
                      <option value="OPTIONAL">Optional</option>
                    </select>
                    <select
                      value={holidayDraft.source}
                      onChange={(input) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          source: input.target.value as HolidayDraft['source'],
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="MOHA_RAJPATRA">MOHA / Rajpatra</option>
                      <option value="OFFICIAL_GOVERNMENT">Official government</option>
                      <option value="ADMIN">Admin entry</option>
                    </select>
                    <select
                      value={holidayDraft.dateSystem}
                      onChange={(input) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          dateSystem: input.target.value as HolidayDraft['dateSystem'],
                          adDate: '',
                          bsDate: '',
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="BS">BS date</option>
                      <option value="AD">AD date</option>
                    </select>
                    {holidayDraft.dateSystem === 'BS' ? (
                      <input
                        required
                        pattern="\d{4}-\d{2}-\d{2}"
                        value={holidayDraft.bsDate}
                        onChange={(input) =>
                          setHolidayDraft({ ...holidayDraft, bsDate: input.target.value })
                        }
                        placeholder="BS date: YYYY-MM-DD *"
                        className={INPUT_CLASS}
                      />
                    ) : (
                      <input
                        required
                        type="date"
                        value={holidayDraft.adDate}
                        onChange={(input) =>
                          setHolidayDraft({ ...holidayDraft, adDate: input.target.value })
                        }
                        className={INPUT_CLASS}
                      />
                    )}
                    <select
                      value={holidayDraft.applicability}
                      onChange={(input) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          applicability: input.target.value as HolidayDraft['applicability'],
                          applicabilityValue: '',
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="all">Applies to everyone</option>
                      <option value="gender">Gender-specific</option>
                      <option value="branchLocation">Specific branch</option>
                      <option value="religion">Specific religion</option>
                    </select>
                    {holidayDraft.applicability !== 'all' ? (
                      <input
                        value={holidayDraft.applicabilityValue}
                        onChange={(input) =>
                          setHolidayDraft({
                            ...holidayDraft,
                            applicabilityValue: input.target.value,
                          })
                        }
                        placeholder={
                          holidayDraft.applicability === 'branchLocation'
                            ? 'Branch name *'
                            : holidayDraft.applicability === 'religion'
                            ? 'Religion *'
                            : 'Gender, e.g. female *'
                        }
                        className={INPUT_CLASS}
                      />
                    ) : (
                      <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={holidayDraft.isPaidHoliday}
                          onChange={(input) =>
                            setHolidayDraft({
                              ...holidayDraft,
                              isPaidHoliday: input.target.checked,
                            })
                          }
                          className="accent-teal-700"
                        />
                        Paid holiday
                      </label>
                    )}
                    <select
                      value={holidayDraft.verificationStatus}
                      onChange={(input) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          verificationStatus: input.target
                            .value as HolidayDraft['verificationStatus'],
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="VERIFIED">Verified</option>
                      <option value="UNVERIFIED">Needs verification</option>
                    </select>
                    {holidayDraft.applicability !== 'all' && (
                      <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={holidayDraft.isPaidHoliday}
                          onChange={(input) =>
                            setHolidayDraft({
                              ...holidayDraft,
                              isPaidHoliday: input.target.checked,
                            })
                          }
                          className="accent-teal-700"
                        />
                        Paid holiday
                      </label>
                    )}
                    <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={holidayDraft.isGovernmentHoliday}
                        onChange={(input) =>
                          setHolidayDraft({
                            ...holidayDraft,
                            isGovernmentHoliday: input.target.checked,
                          })
                        }
                        className="accent-teal-700"
                      />
                      BS Govt Holiday (BS Red)
                    </label>
                    <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={holidayDraft.isOfficeClosed}
                        onChange={(input) =>
                          setHolidayDraft({
                            ...holidayDraft,
                            isOfficeClosed: input.target.checked,
                          })
                        }
                        className="accent-teal-700"
                      />
                      Close Office (AD Red)
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addHolidayDraft}
                      className="h-8 border-teal-200 bg-white text-xs font-bold text-teal-800 hover:bg-teal-50"
                    >
                      Add record to JSON
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowJsonEditor((v) => !v)}
                      className="h-8 gap-1 text-xs font-semibold text-slate-600"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      {showJsonEditor ? 'Hide JSON' : 'Edit JSON'}
                      {showJsonEditor ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                {showJsonEditor && (
                  <textarea
                    value={holidayJson}
                    onChange={(input) => setHolidayJson(input.target.value)}
                    className="h-56 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 outline-none focus:border-teal-600"
                  />
                )}

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleImport()}
                    className="gap-1.5 bg-teal-800 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import holidays
                  </Button>
                  {holidayResult && (
                    <p className="text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                      {holidayResult}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CalendarPlus className="h-4 w-4 text-teal-700" />
                  Create Company Event
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Schedule company-wide meetings, offsites, or custom closures visible across all
                  calendars.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form
                  onSubmit={(formEvent) => void handleCreateEvent(formEvent)}
                  className="space-y-3"
                >
                  <input
                    required
                    value={event.title}
                    onChange={(input) => setEvent({ ...event, title: input.target.value })}
                    placeholder="Event title"
                    className={INPUT_CLASS}
                  />
                  <textarea
                    value={event.description}
                    onChange={(input) => setEvent({ ...event, description: input.target.value })}
                    placeholder="Description"
                    className="h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-teal-600"
                  />
                  <select
                    value={event.category}
                    onChange={(input) => setEvent({ ...event, category: input.target.value })}
                    className={INPUT_CLASS}
                  >
                    <option value="COMPANY_EVENT">Company event</option>
                    <option value="TEAM_MEETING">Team meeting</option>
                    <option value="OFFICE_CLOSURE">Office closure</option>
                    <option value="NATIONAL_FESTIVAL">Festival / cultural event</option>
                  </select>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                      <span>Start Date</span>
                      <input
                        required
                        type="date"
                        value={event.startDateAd}
                        onChange={(input) =>
                          setEvent({ ...event, startDateAd: input.target.value })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                      <span>End Date</span>
                      <input
                        required
                        type="date"
                        value={event.endDateAd}
                        onChange={(input) => setEvent({ ...event, endDateAd: input.target.value })}
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-teal-800 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    Create event
                  </Button>
                </form>
                {eventResult && (
                  <p className="mt-3 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                    {eventResult}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 4: Leave Policy & Balances */}
        <TabsContent value="balances">
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-teal-700" />
                Leave Balance &amp; Policy Administration
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Configure default annual, sick, and casual leave entitlements or set individual
                staff overrides.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-teal-950">
                      Company Default Leave Policy
                    </h4>
                    <p className="text-[11px] text-teal-800/80">
                      New employee balances inherit these values. Existing balances remain unchanged
                      unless explicitly applied.
                    </p>
                  </div>
                  {leavePolicy?.updatedAt && (
                    <span className="text-[11px] font-medium text-teal-700">
                      Updated {new Date(leavePolicy.updatedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {(['annualLeave', 'sickLeave', 'casualLeave'] as const).map((field) => (
                    <label
                      key={field}
                      className="text-[10px] font-bold uppercase tracking-wider text-teal-800"
                    >
                      {field === 'annualLeave'
                        ? 'Annual'
                        : field === 'sickLeave'
                        ? 'Sick'
                        : 'Casual'}{' '}
                      default
                      <input
                        type="number"
                        min="0"
                        max="365"
                        value={policyDraft[field]}
                        onChange={(e) =>
                          setPolicyDraft((current) => ({
                            ...current,
                            [field]: Math.max(0, Math.min(365, Number(e.target.value) || 0)),
                          }))
                        }
                        className="mt-1.5 h-9 w-full rounded-lg border border-teal-200 bg-white px-3 text-sm font-bold text-slate-800 outline-none focus:border-teal-600"
                      />
                    </label>
                  ))}
                </div>

                <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={applyPolicyToExisting}
                    onChange={(e) => setApplyPolicyToExisting(e.target.checked)}
                    className="mt-0.5 accent-teal-700"
                  />
                  <span>
                    <strong>Apply to all existing active employees</strong>
                    <br />
                    <span className="text-[11px] text-slate-500">
                      Overwrites individual allocations (server blocks reductions below already-used
                      approved leave).
                    </span>
                  </span>
                </label>

                <Button
                  type="button"
                  onClick={() => void savePolicy()}
                  disabled={policySaving}
                  className="mt-3 bg-teal-800 text-xs font-bold text-white hover:bg-teal-700"
                >
                  {policySaving ? 'Saving policy…' : 'Save company policy'}
                </Button>
                {policyResult && (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      policyResult.includes('updated') ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {policyResult}
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold text-slate-900">Individual Employee Override</h4>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Adjust entitlements for a single staff member without altering the company default.
                </p>

                <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,150px))_auto] md:items-end">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Employee
                    <select
                      value={balanceEmployeeId}
                      onChange={(e) => setBalanceEmployeeId(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600"
                    >
                      <option value="">Select employee</option>
                      {employees.map((employee) => (
                        <option key={employee.id} value={employee.id}>
                          {employee.firstName} {employee.lastName}
                        </option>
                      ))}
                    </select>
                  </label>

                  {(['annualLeave', 'sickLeave', 'casualLeave'] as const).map((field) => {
                    const used =
                      balance?.[
                        field === 'annualLeave'
                          ? 'usedAnnualLeave'
                          : field === 'sickLeave'
                          ? 'usedSickLeave'
                          : 'usedCasualLeave'
                      ] ?? 0;
                    const remaining =
                      balance?.[
                        field === 'annualLeave'
                          ? 'remainingAnnualLeave'
                          : field === 'sickLeave'
                          ? 'remainingSickLeave'
                          : 'remainingCasualLeave'
                      ] ?? 0;
                    return (
                      <label
                        key={field}
                        className="block text-[10px] font-bold uppercase tracking-wider text-slate-500"
                      >
                        {field === 'annualLeave'
                          ? 'Annual'
                          : field === 'sickLeave'
                          ? 'Sick'
                          : 'Casual'}{' '}
                        days
                        <input
                          type="number"
                          min={used}
                          max="365"
                          step="1"
                          disabled={!balance}
                          value={balance?.[field] ?? ''}
                          onChange={(e) =>
                            setBalance((current) =>
                              current
                                ? {
                                    ...current,
                                    [field]: Math.max(
                                      used,
                                      Math.min(365, Number(e.target.value) || 0),
                                    ),
                                  }
                                : current,
                            )
                          }
                          className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-bold text-slate-800 outline-none focus:border-teal-600 disabled:bg-slate-50"
                        />
                        <span className="mt-1 block text-[11px] font-medium normal-case tracking-normal text-slate-500">
                          {used} used · {remaining} remaining
                        </span>
                      </label>
                    );
                  })}

                  <Button
                    type="button"
                    onClick={() => void saveBalance()}
                    disabled={!balance || balanceSaving}
                    className="h-10 bg-teal-800 px-4 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    {balanceSaving ? 'Saving…' : 'Save balance'}
                  </Button>
                </div>

                {balanceResult && (
                  <p
                    className={`mt-3 text-xs font-medium ${
                      balanceResult.includes('successfully') ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {balanceResult}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
