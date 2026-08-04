import type { FilterQuery } from 'mongoose';
import { Attendance, type Attendance as AttendanceDoc } from './attendance.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';

export const LATE_GRACE_MINUTES = 15;
export const STANDARD_SHIFT_START_HOUR = 8;

export interface GpsData {
  lat: number;
  lng: number;
  address: string;
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function deriveStatus(checkInTime: Date): 'Present' | 'Late' {
  const isLate =
    checkInTime.getUTCHours() > STANDARD_SHIFT_START_HOUR ||
    (checkInTime.getUTCHours() === STANDARD_SHIFT_START_HOUR &&
      checkInTime.getUTCMinutes() > LATE_GRACE_MINUTES);
  return isLate ? 'Late' : 'Present';
}

export async function checkIn(
  employeeId: string,
  data: { notes?: string; photo?: string; gps?: GpsData },
): Promise<Lean<Attendance>> {
  const now = new Date();
  const date = toDateString(now);

  const existing = await Attendance.findOne({ employeeId, date });
  if (existing) {
    throw ApiError.conflict('You have already checked in today');
  }

  const attendance = await Attendance.create({
    employeeId,
    checkInTime: now,
    checkInGps: data.gps ?? null,
    checkInPhoto: data.photo ?? null,
    checkInNotes: data.notes ?? '',
    date,
    status: deriveStatus(now),
    workingHours: 0,
  });

  return attendance.toObject();
}

export async function checkOut(
  employeeId: string,
  data: { notes?: string; gps?: GpsData },
): Promise<Lean<Attendance>> {
  const date = toDateString(new Date());

  const attendance = await Attendance.findOne({ employeeId, date });
  if (!attendance) {
    throw ApiError.notFound('No check-in record found for today. Please check in first.');
  }
  if (attendance.checkOutTime) {
    throw ApiError.conflict('You have already checked out today');
  }

  const checkOutTime = new Date();
  const workingHours = Math.abs(checkOutTime.getTime() - attendance.checkInTime.getTime()) / 36e5;

  attendance.checkOutTime = checkOutTime;
  attendance.checkOutGps = data.gps ?? null;
  attendance.checkOutNotes = data.notes ?? '';
  attendance.workingHours = Math.round(workingHours * 100) / 100;

  await attendance.save();
  return attendance.toObject();
}

export interface ListAttendancesOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  employeeId?: string;
  date?: string;
  from?: string;
  to?: string;
  status?: string;
}

function buildFilter(options: ListAttendancesOptions): FilterQuery<AttendanceDoc> {
  const filter: FilterQuery<AttendanceDoc> = {};

  if (options.employeeId) {
    filter.employeeId = options.employeeId;
  }
  if (options.date) {
    filter.date = options.date;
  } else if (options.from || options.to) {
    filter.date = {};
    if (options.from) filter.date.$gte = options.from;
    if (options.to) filter.date.$lte = options.to;
  }
  if (options.status) {
    filter.status = options.status;
  }

  return filter;
}

export async function listAttendances(
  options: ListAttendancesOptions,
): Promise<PaginatedResult<Lean<Attendance>>> {
  const filter = buildFilter(options);

  const [items, totalItems] = await Promise.all([
    Attendance.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Attendance.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getAttendanceById(id: string): Promise<Lean<Attendance>> {
  const attendance = await Attendance.findById(id).lean();
  if (!attendance) {
    throw ApiError.notFound('Attendance record not found');
  }
  return attendance;
}

export async function getMyRecent(employeeId: string, from?: string, to?: string, limit = 30) {
  const filter: FilterQuery<AttendanceDoc> = { employeeId };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }

  return Attendance.find(filter).sort({ date: -1 }).limit(limit).lean();
}

export async function updateAttendance(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<Attendance>> {
  const attendance = await Attendance.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!attendance) {
    throw ApiError.notFound('Attendance record not found');
  }
  return attendance;
}

export async function deleteAttendance(id: string): Promise<void> {
  const result = await Attendance.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Attendance record not found');
  }
}

export function buildListOptions(query: Record<string, unknown>): ListAttendancesOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    employeeId: query.employeeId as string | undefined,
    date: query.date as string | undefined,
    from: query.from as string | undefined,
    to: query.to as string | undefined,
    status: query.status as string | undefined,
  };
}
