import { isValidObjectId } from 'mongoose';
import { Holiday } from './holiday.model';
import { Employee } from '../employee/employee.model';
import { ApiError } from '../../utils/ApiError';
import { adToBs, bsToAd, getDatesInRange } from '../../lib/nepali-date';
import { dispatchNotification } from '../../services/notification-dispatch.service';
import { getAllActiveUsers } from '../../services/recipient-resolver.service';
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
            isGovernmentHoliday:
              record.isGovernmentHoliday !== undefined
                ? Boolean(record.isGovernmentHoliday)
                : (record.source ?? 'ADMIN') !== 'ADMIN',
            isOfficeClosed: record.isOfficeClosed !== false,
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
    if (!holiday.isApplicable || holiday.isOfficeClosed === false) continue;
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

async function notifyOfficeHolidayStatus(
  holiday: {
    titleEn: string;
    adDate: string;
    bsDate: string;
    isOfficeClosed: boolean;
    isGovernmentHoliday: boolean;
  },
  actorId: string,
) {
  const users = await getAllActiveUsers();
  const title = holiday.isOfficeClosed
    ? `Office Closed: ${holiday.titleEn}`
    : `Office Running: ${holiday.titleEn}`;
  const message = holiday.isOfficeClosed
    ? `Office will be closed on ${holiday.adDate} (${holiday.bsDate} BS) for ${holiday.titleEn}.`
    : `${holiday.titleEn} on ${holiday.bsDate} BS (${holiday.adDate} AD) is a Nepal government holiday, and the office will remain open.`;

  await Promise.all(
    users
      // Holiday announcements are for the rest of the workspace; the admin who
      // made the change does not need a notification for their own action.
      .filter((recipient) => recipient.userId !== actorId)
      .map((recipient) =>
        dispatchNotification({
          title,
          message,
          type: 'hr',
          category: 'holiday',
          recipientId: recipient.userId,
          link: '/calendar',
        }),
      ),
  );
}

export async function toggleHolidayOfficeStatus(
  holidayId: string,
  input: { isOfficeClosed: boolean; notifyEmployees?: boolean },
  actorId: string,
) {
  if (!isValidObjectId(holidayId)) throw ApiError.badRequest('Invalid holiday id');

  const holiday = await Holiday.findByIdAndUpdate(
    holidayId,
    {
      $set: {
        isOfficeClosed: input.isOfficeClosed,
        updatedBy: actorId,
      },
    },
    { new: true },
  ).lean();

  if (!holiday) throw ApiError.notFound('Holiday not found');

  if (input.notifyEmployees) {
    await notifyOfficeHolidayStatus(
      {
        titleEn: holiday.titleEn,
        adDate: holiday.adDate,
        bsDate: holiday.bsDate,
        isOfficeClosed: holiday.isOfficeClosed !== false,
        isGovernmentHoliday: holiday.isGovernmentHoliday !== false,
      },
      actorId,
    );
  }

  return {
    ...holiday,
    id: String(holiday._id),
    isOfficeClosed: holiday.isOfficeClosed !== false,
    isGovernmentHoliday: holiday.isGovernmentHoliday !== false,
  };
}

export async function quickToggleDateHoliday(
  input: {
    adDate?: string;
    bsDate?: string;
    titleEn?: string;
    titleNp?: string;
    isGovernmentHoliday?: boolean;
    isOfficeClosed: boolean;
    notifyEmployees?: boolean;
  },
  actorId: string,
) {
  const resolved = input.adDate ? adToBs(input.adDate) : bsToAd(String(input.bsDate));
  if (input.adDate && input.bsDate && resolved.bsDate !== input.bsDate) {
    throw ApiError.badRequest('AD and BS dates do not match');
  }

  const existing = await Holiday.findOne({
    isActive: true,
    $or: [
      { endAdDate: null, adDate: resolved.adDate },
      { endAdDate: { $gte: resolved.adDate }, adDate: { $lte: resolved.adDate } },
    ],
  }).lean();

  if (existing) {
    return toggleHolidayOfficeStatus(
      String(existing._id),
      { isOfficeClosed: input.isOfficeClosed, notifyEmployees: input.notifyEmployees },
      actorId,
    );
  }

  const isGovernmentHoliday = input.isGovernmentHoliday ?? false;
  const titleEn = input.titleEn?.trim() || (isGovernmentHoliday ? 'Government Holiday' : 'Office Holiday');
  const created = await Holiday.create({
    titleEn,
    titleNp: input.titleNp?.trim() || '',
    adDate: resolved.adDate,
    endAdDate: null,
    bsDate: resolved.bsDate,
    endBsDate: null,
    bsYear: resolved.bsYear,
    category: 'NATIONAL',
    applicability: { all: true },
    isGovernmentHoliday,
    isOfficeClosed: input.isOfficeClosed,
    isPaidHoliday: input.isOfficeClosed,
    isActive: true,
    source: isGovernmentHoliday ? 'OFFICIAL_GOVERNMENT' : 'ADMIN',
    verificationStatus: 'VERIFIED',
    createdBy: actorId,
    updatedBy: actorId,
  });

  if (input.notifyEmployees) {
    await notifyOfficeHolidayStatus(
      {
        titleEn: created.titleEn,
        adDate: created.adDate,
        bsDate: created.bsDate,
        isOfficeClosed: created.isOfficeClosed,
        isGovernmentHoliday: created.isGovernmentHoliday,
      },
      actorId,
    );
  }

  const doc = created.toObject();
  return {
    ...doc,
    id: String(doc._id),
  };
}
