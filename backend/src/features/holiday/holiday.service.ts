import { Holiday } from './holiday.model';
import { Employee } from '../employee/employee.model';
import { ApiError } from '../../utils/ApiError';
import { adToBs, bsToAd, getDatesInRange } from '../../lib/nepali-date';
import type { HolidayCategory } from '../../types';

export interface EmployeeHolidayProfile {
  gender?: string;
  branchLocation?: string;
  religion?: string;
  department?: string;
}

function matchesApplicability(rule: Record<string, unknown> | undefined, employee: EmployeeHolidayProfile): boolean {
  if (!rule || rule.all === true || Object.keys(rule).length === 0) return true;
  const comparisons: Array<[string, string | undefined]> = [
    ['gender', employee.gender],
    ['branchLocation', employee.branchLocation],
    ['religion', employee.religion],
    ['department', employee.department],
  ];
  return comparisons.every(([key, value]) => rule[key] === undefined || (value !== undefined && value !== '' && rule[key] === value));
}

export function holidayApplies(holiday: { applicability?: unknown }, employee: EmployeeHolidayProfile): boolean {
  return matchesApplicability((holiday.applicability ?? undefined) as Record<string, unknown> | undefined, employee);
}

export async function getEmployeeProfile(employeeId: string): Promise<EmployeeHolidayProfile> {
  const employee = await Employee.findById(employeeId).lean();
  if (!employee) throw ApiError.notFound('Employee not found');
  return {
    gender: employee.gender,
    branchLocation: employee.branchLocation,
    religion: employee.religion,
    department: employee.department,
  };
}

export async function listApplicableHolidays(
  from: string,
  to: string,
  employeeId?: string,
) {
  const profile = employeeId ? await getEmployeeProfile(employeeId) : {};
  const holidays = await Holiday.find({
    isActive: true,
    $or: [
      // A single-day holiday overlaps when its date is inside the range.
      { endAdDate: null, adDate: { $gte: from, $lte: to } },
      // A multi-day holiday overlaps when it starts before the range ends
      // and ends on or after the range starts.
      { endAdDate: { $gte: from }, adDate: { $lte: to } },
    ],
  }).sort({ adDate: 1 }).lean();
  return holidays.map((holiday) => ({
    ...holiday,
    id: String(holiday._id),
    isApplicable: holidayApplies(holiday, profile),
  }));
}

export async function importHolidays(
  records: Array<Record<string, unknown>>,
  actorId: string,
) {
  const result = { created: 0, updated: 0, skipped: 0, errors: [] as string[] };
  for (const [index, record] of records.entries()) {
    try {
      const titleEn = String(record.titleEn ?? record.title_en ?? '').trim();
      if (!titleEn) throw new Error('titleEn is required');
      const suppliedAd = record.adDate ?? record.ad_date;
      const suppliedBs = record.bsDate ?? record.bs_date;
      if (!suppliedAd && !suppliedBs) throw new Error('adDate or bsDate is required');
      const start = suppliedAd ? adToBs(String(suppliedAd)) : bsToAd(String(suppliedBs));
      if (suppliedAd && suppliedBs && start.bsDate !== String(suppliedBs)) throw new Error('AD/BS dates do not match');
      const endAdDate = record.endAdDate ?? record.end_ad_date;
      const end = endAdDate ? adToBs(String(endAdDate)) : null;
      if (end && String(endAdDate) < start.adDate) throw new Error('endAdDate is before adDate');
      const category = String(record.category ?? 'NATIONAL') as HolidayCategory;
      const allowed = ['NATIONAL', 'REGIONAL', 'RELIGIOUS', 'GENDER_SPECIFIC', 'OPTIONAL'];
      if (!allowed.includes(category)) throw new Error(`invalid category ${category}`);
      const query = { adDate: start.adDate, titleEn };
      const existing = await Holiday.findOne(query).lean();
      await Holiday.updateOne(
        query,
        {
          $set: {
            titleNp: String(record.titleNp ?? record.title_np ?? ''),
            description: String(record.description ?? ''),
            adDate: start.adDate,
            endAdDate: end?.adDate ?? null,
            bsDate: start.bsDate,
            endBsDate: end?.bsDate ?? null,
            bsYear: start.bsYear,
            category,
            applicability: record.applicability ?? { all: true },
            isPaidHoliday: record.isPaidHoliday !== false,
            isActive: record.isActive !== false,
            source: record.source ?? 'ADMIN',
            sourceUrl: String(record.sourceUrl ?? ''),
            verificationStatus: record.verificationStatus ?? 'UNVERIFIED',
            updatedBy: actorId,
          },
          $setOnInsert: { createdBy: actorId },
        },
        { upsert: true },
      );
      if (existing) result.updated += 1;
      else result.created += 1;
    } catch (error) {
      result.skipped += 1;
      result.errors.push(`Row ${index + 1}: ${error instanceof Error ? error.message : 'invalid record'}`);
    }
  }
  return result;
}

export async function getHolidayDatesForEmployee(startDate: string, endDate: string, employeeId: string) {
  const holidays = await listApplicableHolidays(startDate, endDate, employeeId);
  const excluded = new Map<string, (typeof holidays)[number]>();
  for (const holiday of holidays) {
    if (!holiday.isApplicable) continue;
    const holidayStart = holiday.adDate;
    const holidayEnd = holiday.endAdDate ?? holiday.adDate;

    // The query intentionally includes open-ended holidays, so a single-day
    // holiday before the requested range can still be returned. Only expand
    // the intersection with the requested range into dates.
    const rangeStart = holidayStart > startDate ? holidayStart : startDate;
    const rangeEnd = holidayEnd < endDate ? holidayEnd : endDate;
    if (rangeEnd < rangeStart) continue;

    for (const date of getDatesInRange(rangeStart, rangeEnd)) excluded.set(date, holiday);
  }
  return excluded;
}
