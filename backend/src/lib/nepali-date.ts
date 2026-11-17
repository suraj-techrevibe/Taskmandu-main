import {
  adToBs as convertAdToBs,
  bsToAdIso,
  daysInBsMonth,
  formatBs,
  getBsMonthCalendar,
  toNepaliDigits,
  type BsDate,
} from '@inicrea/bikram-sambat-core';

export interface DualDate {
  adDate: string;
  bsDate: string;
  bsYear: number;
  bsMonth: number;
  bsDay: number;
  bsLabelEn: string;
  bsLabelNp: string;
}

export function assertIsoDate(value: string, field = 'date'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${field} must be in YYYY-MM-DD format`);
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`${field} is not a valid date`);
  }
  return value;
}

function toBsDate(value: BsDate): DualDate {
  const bsDate = `${value.year.toString().padStart(4, '0')}-${value.month.toString().padStart(2, '0')}-${value.day.toString().padStart(2, '0')}`;
  return {
    adDate: bsToAdIso(value),
    bsDate,
    bsYear: value.year,
    bsMonth: value.month,
    bsDay: value.day,
    bsLabelEn: formatBs(value, 'DD MMMM YYYY'),
    bsLabelNp: formatBs(value, 'D MMMM YYYY', { locale: 'ne' }),
  };
}

export function adToBs(adDate: string): DualDate {
  assertIsoDate(adDate, 'adDate');
  return toBsDate(convertAdToBs(adDate));
}

export function bsToAd(bsDate: string): DualDate {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(bsDate);
  if (!match) throw new Error('bsDate must be in YYYY-MM-DD format');
  return toBsDate({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
}

export function getBsMonthInfo(year: number, month: number) {
  const calendar = getBsMonthCalendar(year, month, { locale: 'en', weekStartsOn: 0 });
  return { year, month, daysInMonth: daysInBsMonth(year, month), weeks: calendar.weeks };
}

export function toNepaliDateLabel(bsDate: string): string {
  return toNepaliDigits(bsDate);
}

export function getDatesInRange(startDate: string, endDate: string): string[] {
  assertIsoDate(startDate, 'startDate');
  assertIsoDate(endDate, 'endDate');
  if (endDate < startDate) throw new Error('endDate must be on or after startDate');
  const dates: string[] = [];
  const current = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export function weekdayForIsoDate(adDate: string): number {
  return new Date(`${assertIsoDate(adDate)}T00:00:00.000Z`).getUTCDay();
}
