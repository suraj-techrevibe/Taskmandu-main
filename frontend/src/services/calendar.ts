import { apiGet, apiPatch, apiPost } from './http';

export interface CalendarEvent {
  id: string;
  holidayId?: string;
  title: string;
  titleNp?: string;
  description?: string;
  category: string;
  startDateAd: string;
  endDateAd: string;
  startDateBs: string;
  endDateBs: string;
  isAllDay: boolean;
  isGovernmentHoliday?: boolean;
  isOfficeClosed?: boolean;
  startTime?: string | null;
  endTime?: string | null;
  color: string;
  source: string;
  status?: string;
  leaveId?: string;
  employeeId?: string;
  employeeName?: string;
  leaveType?: string;
  excludedDates?: string[];
}

export interface HolidayRecord {
  id: string;
  _id?: string;
  titleEn: string;
  titleNp?: string;
  description?: string;
  adDate: string;
  endAdDate?: string | null;
  bsDate: string;
  endBsDate?: string | null;
  bsYear: number;
  category: string;
  source: string;
  isGovernmentHoliday: boolean;
  isOfficeClosed: boolean;
  isPaidHoliday: boolean;
  isApplicable?: boolean;
}

export async function getCalendarEvents(
  from: string,
  to: string,
  employeeId?: string,
): Promise<CalendarEvent[]> {
  const query = new URLSearchParams({ from, to });
  if (employeeId) query.set('employeeId', employeeId);
  return apiGet<CalendarEvent[]>(`/calendar/events?${query.toString()}`);
}

export async function listHolidays(from: string, to: string): Promise<HolidayRecord[]> {
  return apiGet<HolidayRecord[]>(`/holidays?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
}

export async function toggleHolidayOfficeStatus(
  holidayId: string,
  isOfficeClosed: boolean,
  notifyEmployees = false,
): Promise<HolidayRecord> {
  return apiPatch<HolidayRecord>(`/holidays/${encodeURIComponent(holidayId)}/office-status`, {
    isOfficeClosed,
    notifyEmployees,
  });
}

export async function quickToggleDateHoliday(input: {
  adDate?: string;
  bsDate?: string;
  titleEn?: string;
  titleNp?: string;
  isGovernmentHoliday?: boolean;
  isOfficeClosed: boolean;
  notifyEmployees?: boolean;
}): Promise<HolidayRecord> {
  return apiPost<HolidayRecord>('/holidays/quick-toggle', input);
}

export async function importHolidays(records: unknown[]): Promise<{ created: number; updated: number; skipped: number; errors: string[] }> {
  return apiPost('/holidays/bulk-import', { records });
}

export async function createCalendarEvent(input: {
  title: string;
  description?: string;
  category: string;
  startDateAd: string;
  endDateAd: string;
  visibility?: string;
  color?: string;
}): Promise<CalendarEvent> {
  return apiPost<CalendarEvent>('/holidays/events', input);
}

export interface LeaveCalculation {
  totalSelectedDays: number;
  weeklyOffs: number;
  excludedHolidays: Array<{ adDate: string; bsDate: string; titleEn: string; titleNp: string }>;
  netDeductibleDays: number;
  conflicts: Array<{ id: string; status: string; startDate: string; endDate: string; leaveType: string }>;
}

export async function calculateLeaveDays(startDate: string, endDate: string): Promise<LeaveCalculation> {
  return apiPost<LeaveCalculation>('/leaves/calculate-days', { startDate, endDate }, { skipErrorToast: true });
}
