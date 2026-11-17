import type { FilterQuery } from 'mongoose';
import { Leave, type Leave as LeaveDoc } from './leave.model';
import { LeaveBalance } from './leave-balance.model';
import { Attendance } from '../attendance/attendance.model';
import { Roster } from '../roster/roster.model';
import { Employee } from '../employee/employee.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';
import { env } from '../../config/env';
import logger from '../../config/logger';
import { dispatchNotification } from '../../services/notification-dispatch.service';
import {
  getUsersByRoles,
  resolveUsersByEmployeeIds,
} from '../../services/recipient-resolver.service';
import { calculateLeaveDays } from './leave-calendar.service';

const LEAVE_LINK = `${env.FRONTEND_URL}/leave`;

/**
 * Notify every HR / Super Admin user about a new pending leave request.
 */
async function notifyLeaveRequested(
  leave: { employeeName: string; leaveType: string; startDate: string; endDate: string },
  actor: { id: string },
): Promise<void> {
  try {
    const recipients = await getUsersByRoles(['HR', 'Super Admin']);
    for (const recipient of recipients) {
      if (recipient.userId === actor.id) continue;
      await dispatchNotification({
        title: 'New leave request',
        message: `${leave.employeeName} requested ${leave.leaveType} from ${leave.startDate} to ${leave.endDate}.`,
        type: 'leave',
        recipientId: recipient.userId,
        link: LEAVE_LINK,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to notify HR about leave request');
  }
}

/**
 * Notify the leave employee that their request was approved or rejected.
 */
async function notifyLeaveActioned(
  leave: {
    employeeId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    status: string;
    managerNotes?: string;
  },
  actor: { id: string },
): Promise<void> {
  try {
    const recipients = await resolveUsersByEmployeeIds([leave.employeeId]);
    const notes = leave.managerNotes?.trim();
    for (const recipient of recipients) {
      if (recipient.userId === actor.id) continue;
      await dispatchNotification({
        title: leave.status === 'Approved' ? 'Leave request approved' : 'Leave request rejected',
        message:
          `Your ${leave.leaveType} from ${leave.startDate} to ${leave.endDate} was ` +
          `${leave.status.toLowerCase()}${notes ? ` — ${notes}` : ''}.`,
        type: 'leave',
        recipientId: recipient.userId,
        link: LEAVE_LINK,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to notify employee about leave action');
  }
}


export interface ListLeavesOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  status?: string;
  employeeId?: string;
  leaveType?: string;
  from?: string;
  to?: string;
}

function buildFilter(options: ListLeavesOptions): FilterQuery<LeaveDoc> {
  const filter: FilterQuery<LeaveDoc> = {};

  if (options.status) {
    filter.status = options.status;
  }
  if (options.employeeId) {
    filter.employeeId = options.employeeId;
  }
  if (options.leaveType) {
    filter.leaveType = options.leaveType;
  }
  if (options.from || options.to) {
    filter.$and = [];
    if (options.to) filter.$and.push({ startDate: { $lte: options.to } });
    if (options.from) filter.$and.push({ endDate: { $gte: options.from } });
  }

  return filter;
}

export async function listLeaves(
  options: ListLeavesOptions,
): Promise<PaginatedResult<Lean<Leave>>> {
  const filter = buildFilter(options);

  const [items, totalItems] = await Promise.all([
    Leave.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Leave.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getLeaveById(id: string): Promise<Lean<Leave>> {
  const leave = await Leave.findById(id).lean();
  if (!leave) {
    throw ApiError.notFound('Leave request not found');
  }
  return leave;
}

export async function getLeaveBalance(employeeId: string) {
  return LeaveBalance.findOneAndUpdate(
    { employeeId },
    { $setOnInsert: { employeeId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, lean: true },
  );
}

export async function updateLeaveBalance(
  employeeId: string,
  data: { annualLeave?: number; sickLeave?: number; casualLeave?: number },
) {
  const balance = await LeaveBalance.findOneAndUpdate(
    { employeeId },
    { $set: data, $setOnInsert: { employeeId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true, lean: true },
  );
  if (!balance) throw ApiError.notFound('Leave balance not found');
  return balance;
}

export async function createLeave(
  data: {
    employeeId?: string;
    startDate: string;
    endDate: string;
    leaveType: string;
    reason?: string;
  },
  actor: { id: string; name: string; employeeId?: string | null },
): Promise<Lean<Leave>> {
  let employeeId = data.employeeId ?? actor.employeeId ?? actor.id;
  let employeeName = actor.name;

  if (data.employeeId) {
    const employee = await Employee.findById(data.employeeId).lean();
    if (!employee) {
      throw ApiError.badRequest('Referenced employee does not exist');
    }
    employeeName = `${employee.firstName} ${employee.lastName}`;
  }

  const calculation = await calculateLeaveDays(data.startDate, data.endDate, employeeId);

  const overlapping = await Leave.findOne({
    employeeId,
    status: { $ne: 'Rejected' },
    $and: [
      { startDate: { $lte: data.endDate } },
      { endDate: { $gte: data.startDate } },
    ],
  });
  if (overlapping) {
    throw ApiError.conflict('This employee already has a leave request overlapping these dates');
  }

  const leave = await Leave.create({
    employeeId,
    employeeName,
    startDate: data.startDate,
    endDate: data.endDate,
    leaveType: data.leaveType,
    reason: data.reason ?? '',
    status: 'Pending',
    requestedDays: calculation.totalSelectedDays,
    netDeductibleDays: calculation.netDeductibleDays,
    excludedDays: calculation.days.filter((day) => day.reason).map((day) => ({
      adDate: day.adDate,
      reason: day.reason as 'WEEKLY_OFF' | 'HOLIDAY',
      holidayId: day.holiday?.id,
    })),
    calculationVersion: 1,
  });

  const doc = leave.toObject();
  void notifyLeaveRequested(doc, actor);
  return doc;
}

export async function actionLeave(
  id: string,
  status: 'Approved' | 'Rejected',
  notes: string,
  actor: { id: string; name: string },
): Promise<Lean<Leave>> {
  const leave = await Leave.findById(id);
  if (!leave) {
    throw ApiError.notFound('Leave request not found');
  }
  if (leave.status !== 'Pending') {
    throw ApiError.conflict(`This request has already been ${leave.status.toLowerCase()}`);
  }

  leave.status = status;
  leave.managerNotes = notes;
  leave.actionedAt = new Date();
  leave.actionedById = actor.id;
  await leave.save();

  if (status === 'Approved') {
    const calculation = await calculateLeaveDays(leave.startDate, leave.endDate, leave.employeeId);
    const deductibleDates = calculation.days.filter((day) => day.deducted).map((day) => day.adDate);

    // 1. Mark attendance as Leave for the affected dates
    for (const date of deductibleDates) {
      const existing = await Attendance.findOne({ employeeId: leave.employeeId, date });
      if (existing) {
        if (existing.status !== 'Leave') {
          existing.status = 'Leave';
          await existing.save();
        }
      } else {
        await Attendance.create({
          employeeId: leave.employeeId,
          checkInTime: new Date(`${date}T09:00:00Z`),
          date,
          status: 'Leave',
          workingHours: 0,
        });
      }
    }

    // 2. Remove employee from rosters during those dates
    await Roster.updateMany(
      { date: { $in: deductibleDates }, employeeIds: leave.employeeId },
      { $pull: { employeeIds: leave.employeeId } },
    );

    const balanceField = leave.leaveType === 'Annual Leave'
      ? 'annualLeave'
      : leave.leaveType === 'Sick Leave'
        ? 'sickLeave'
        : leave.leaveType === 'Casual Leave'
          ? 'casualLeave'
          : null;
    if (balanceField && calculation.netDeductibleDays > 0) {
      await LeaveBalance.findOneAndUpdate(
        { employeeId: leave.employeeId },
        { $inc: { [balanceField]: -calculation.netDeductibleDays } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      );
    }
  }

  void notifyLeaveActioned(
    {
      employeeId: leave.employeeId,
      leaveType: leave.leaveType,
      startDate: leave.startDate,
      endDate: leave.endDate,
      status: leave.status,
      managerNotes: leave.managerNotes,
    },
    actor,
  );

  return leave.toObject();
}

export async function updateLeave(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<Leave>> {
  const leave = await Leave.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!leave) {
    throw ApiError.notFound('Leave request not found');
  }
  return leave;
}

export async function deleteLeave(id: string): Promise<void> {
  const result = await Leave.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Leave request not found');
  }
}

export async function getMyLeaves(
  employeeId: string,
  status?: string,
  limit = 50,
): Promise<Lean<Leave>[]> {
  const filter: FilterQuery<LeaveDoc> = { employeeId };
  if (status) {
    filter.status = status;
  }
  return Leave.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
}

export function buildListOptions(query: Record<string, unknown>): ListLeavesOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    status: query.status as string | undefined,
    employeeId: query.employeeId as string | undefined,
    leaveType: query.leaveType as string | undefined,
    from: query.from as string | undefined,
    to: query.to as string | undefined,
  };
}
