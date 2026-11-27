import type { FilterQuery } from 'mongoose';
import { Leave, type Leave as LeaveDoc } from './leave.model';
import { LeaveBalance } from './leave-balance.model';
import { LeavePolicy } from './leave-policy.model';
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
  resolveRecipientById,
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
 * Notify line manager that an employee submitted a leave request awaiting Stage 1 approval.
 */
async function notifyLeavePendingManager(
  leave: { employeeName: string; leaveType: string; startDate: string; endDate: string },
  managerEmployeeId: string,
  actor: { id: string },
): Promise<void> {
  try {
    const recipient = await resolveRecipientById(managerEmployeeId);
    if (recipient && recipient.userId !== actor.id) {
      await dispatchNotification({
        title: 'Leave request pending your approval',
        message: `${leave.employeeName} requested ${leave.leaveType} from ${leave.startDate} to ${leave.endDate}. Please review.`,
        type: 'leave',
        recipientId: recipient.userId,
        link: LEAVE_LINK,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to notify manager about leave request');
  }
}

/**
 * Notify employee and HR that a leave request was approved by the line manager (Stage 1).
 */
async function notifyLeaveManagerApproved(
  leave: {
    employeeId: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    managerNotes?: string;
  },
  actor: { id: string; name: string },
): Promise<void> {
  try {
    // 1. Notify HR / Super Admin
    const hrRecipients = await getUsersByRoles(['HR', 'Super Admin']);
    for (const recipient of hrRecipients) {
      if (recipient.userId === actor.id) continue;
      await dispatchNotification({
        title: 'Leave request ready for HR sign-off',
        message: `${leave.employeeName}'s ${leave.leaveType} (${leave.startDate} to ${leave.endDate}) was approved by manager ${actor.name} and awaits HR approval.`,
        type: 'leave',
        recipientId: recipient.userId,
        link: LEAVE_LINK,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }

    // 2. Notify Employee
    const empRecipients = await resolveUsersByEmployeeIds([leave.employeeId]);
    for (const recipient of empRecipients) {
      if (recipient.userId === actor.id) continue;
      await dispatchNotification({
        title: 'Leave request approved by manager',
        message: `Your ${leave.leaveType} (${leave.startDate} to ${leave.endDate}) was approved by your manager and forwarded to HR for final sign-off.`,
        type: 'leave',
        recipientId: recipient.userId,
        link: LEAVE_LINK,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to dispatch manager approval notification');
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
  allowedEmployeeIds?: string[];
  leaveType?: string;
  from?: string;
  to?: string;
}

function buildFilter(options: ListLeavesOptions): FilterQuery<LeaveDoc> {
  const filter: FilterQuery<LeaveDoc> = {};

  if (options.status) {
    if (options.status === 'Pending') {
      filter.status = { $in: ['Pending', 'Pending Manager Approval', 'Pending HR Approval'] };
    } else {
      filter.status = options.status;
    }
  }
  if (options.employeeId) {
    filter.employeeId = options.employeeId;
  } else if (options.allowedEmployeeIds && options.allowedEmployeeIds.length > 0) {
    filter.employeeId = { $in: options.allowedEmployeeIds };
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

export async function getLeavePolicy() {
  const policy = await LeavePolicy.findOneAndUpdate(
    { key: 'company-default' },
    { $setOnInsert: { key: 'company-default' } },
    { new: true, upsert: true, setDefaultsOnInsert: true, lean: true },
  );
  if (!policy) throw ApiError.notFound('Leave policy not found');
  return policy;
}

export async function updateLeavePolicy(
  data: { annualLeave: number; sickLeave: number; casualLeave: number; applyToExisting?: boolean },
  actorId: string,
) {
  if (data.applyToExisting) {
    const usage = await Leave.aggregate<{ _id: { employeeId: string; leaveType: string }; days: number }>([
      { $match: { status: 'Approved', leaveType: { $in: ['Annual Leave', 'Sick Leave', 'Casual Leave'] } } },
      { $group: { _id: { employeeId: '$employeeId', leaveType: '$leaveType' }, days: { $sum: '$netDeductibleDays' } } },
    ]);
    const invalid = usage.find((entry) => entry.days > (
      entry._id.leaveType === 'Annual Leave' ? data.annualLeave
        : entry._id.leaveType === 'Sick Leave' ? data.sickLeave
        : data.casualLeave
    ));
    if (invalid) {
      throw ApiError.conflict(`Policy cannot be applied: employee ${invalid._id.employeeId} already used ${invalid.days} ${invalid._id.leaveType.toLowerCase()} day(s)`);
    }
  }

  const policy = await LeavePolicy.findOneAndUpdate(
    { key: 'company-default' },
    { $set: { annualLeave: data.annualLeave, sickLeave: data.sickLeave, casualLeave: data.casualLeave, updatedBy: actorId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true, lean: true },
  );
  if (!policy) throw ApiError.notFound('Leave policy not found');

  if (data.applyToExisting) {
    const values = { annualLeave: data.annualLeave, sickLeave: data.sickLeave, casualLeave: data.casualLeave };
    await LeaveBalance.updateMany({}, { $set: values });
    const employees = await Employee.find({ status: 'Active' }).select('_id').lean();
    if (employees.length > 0) {
      await LeaveBalance.bulkWrite(employees.map((employee) => ({
        updateOne: {
          filter: { employeeId: String(employee._id) },
          update: { $set: values, $setOnInsert: { employeeId: String(employee._id) } },
          upsert: true,
        },
      })));
    }
  }
  return policy;
}

export async function getLeaveBalance(employeeId: string) {
  const policy = await getLeavePolicy();
  const allocation = await LeaveBalance.findOneAndUpdate(
    { employeeId },
    { $setOnInsert: { employeeId, annualLeave: policy.annualLeave, sickLeave: policy.sickLeave, casualLeave: policy.casualLeave } },
    { new: true, upsert: true, setDefaultsOnInsert: true, lean: true },
  );
  if (!allocation) throw ApiError.notFound('Leave balance not found');
  const used = await Leave.aggregate<{ _id: string; days: number }>([
    { $match: { employeeId, status: 'Approved', leaveType: { $in: ['Annual Leave', 'Sick Leave', 'Casual Leave'] } } },
    { $group: { _id: '$leaveType', days: { $sum: '$netDeductibleDays' } } },
  ]);
  const usedByType = new Map(used.map((entry) => [entry._id, entry.days]));
  const usedAnnualLeave = usedByType.get('Annual Leave') ?? 0;
  const usedSickLeave = usedByType.get('Sick Leave') ?? 0;
  const usedCasualLeave = usedByType.get('Casual Leave') ?? 0;
  return {
    ...allocation,
    usedAnnualLeave,
    usedSickLeave,
    usedCasualLeave,
    remainingAnnualLeave: Math.max(0, allocation.annualLeave - usedAnnualLeave),
    remainingSickLeave: Math.max(0, allocation.sickLeave - usedSickLeave),
    remainingCasualLeave: Math.max(0, allocation.casualLeave - usedCasualLeave),
  };
}

export async function updateLeaveBalance(employeeId: string, data: { annualLeave?: number; sickLeave?: number; casualLeave?: number }) {
  const current = await getLeaveBalance(employeeId);
  if (data.annualLeave !== undefined && data.annualLeave < current.usedAnnualLeave) throw ApiError.conflict('Annual leave allocation cannot be below already approved leave');
  if (data.sickLeave !== undefined && data.sickLeave < current.usedSickLeave) throw ApiError.conflict('Sick leave allocation cannot be below already approved leave');
  if (data.casualLeave !== undefined && data.casualLeave < current.usedCasualLeave) throw ApiError.conflict('Casual leave allocation cannot be below already approved leave');
  const balance = await LeaveBalance.findOneAndUpdate(
    { employeeId },
    { $set: data, $setOnInsert: { employeeId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true, lean: true },
  );
  if (!balance) throw ApiError.notFound('Leave balance not found');
  return getLeaveBalance(employeeId);
}

async function assertLeaveBalance(employeeId: string, leaveType: string, requestedDays: number) {
  const balance = await getLeaveBalance(employeeId);
  const remaining = leaveType === 'Annual Leave' ? balance.remainingAnnualLeave
    : leaveType === 'Sick Leave' ? balance.remainingSickLeave
    : leaveType === 'Casual Leave' ? balance.remainingCasualLeave
    : null;
  if (remaining !== null && requestedDays > remaining) {
    throw ApiError.conflict(`Insufficient ${leaveType.toLowerCase()} balance: ${remaining} day(s) remaining, ${requestedDays} requested`);
  }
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
  let reportingManagerId: string | null = null;

  const employee = await Employee.findById(employeeId).lean();
  if (employee) {
    employeeName = `${employee.firstName} ${employee.lastName}`;
    reportingManagerId = employee.reportingManagerId ?? null;
  } else if (data.employeeId) {
    throw ApiError.badRequest('Referenced employee does not exist');
  }

  const calculation = await calculateLeaveDays(data.startDate, data.endDate, employeeId);
  await assertLeaveBalance(employeeId, data.leaveType, calculation.netDeductibleDays);

  const overlapping = await Leave.findOne({
    employeeId,
    status: { $in: ['Pending', 'Pending Manager Approval', 'Pending HR Approval', 'Approved'] },
    $and: [
      { startDate: { $lte: data.endDate } },
      { endDate: { $gte: data.startDate } },
    ],
  });
  if (overlapping) {
    throw ApiError.conflict('This employee already has a leave request overlapping these dates');
  }

  const hasManager = Boolean(reportingManagerId);
  const initialStatus = hasManager ? 'Pending Manager Approval' : 'Pending HR Approval';
  const initialStage = hasManager ? 'STAGE_1_MANAGER' : 'STAGE_2_HR';

  const leave = await Leave.create({
    employeeId,
    employeeName,
    startDate: data.startDate,
    endDate: data.endDate,
    leaveType: data.leaveType,
    reason: data.reason ?? '',
    status: initialStatus,
    stage: initialStage,
    reportingManagerId,
    managerApproval: hasManager
      ? { status: 'PENDING' }
      : { status: 'SKIPPED', notes: 'No reporting manager assigned' },
    hrApproval: { status: 'PENDING' },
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
  if (hasManager && reportingManagerId) {
    void notifyLeavePendingManager(doc, reportingManagerId, actor);
  } else {
    void notifyLeaveRequested(doc, actor);
  }
  return doc;
}

export async function actionLeave(
  id: string,
  status: 'Approved' | 'Rejected',
  notes: string,
  actor: { id: string; name: string; employeeId?: string | null; permissions?: string[] },
): Promise<Lean<Leave>> {
  const leave = await Leave.findById(id);
  if (!leave) {
    throw ApiError.notFound('Leave request not found');
  }
  if (leave.status === 'Approved' || leave.status === 'Rejected' || leave.status === 'Cancelled') {
    throw ApiError.conflict(`This request has already been ${leave.status.toLowerCase()}`);
  }

  const isHrOrAdmin = actor.permissions?.includes('leaves:approve') ?? false;
  const isLineManager = Boolean(
    leave.reportingManagerId && actor.employeeId && leave.reportingManagerId === actor.employeeId,
  );

  // Determine stage
  const isStage1 = leave.status === 'Pending Manager Approval' || (leave.status === 'Pending' && leave.stage === 'STAGE_1_MANAGER');
  const isStage2 = leave.status === 'Pending HR Approval' || leave.stage === 'STAGE_2_HR';

  if (isStage1) {
    if (!isLineManager && !isHrOrAdmin) {
      throw ApiError.forbidden('Only the assigned reporting manager or an authorized administrator can review this stage');
    }

    if (status === 'Approved') {
      leave.status = 'Pending HR Approval';
      leave.stage = 'STAGE_2_HR';
      leave.managerApproval = {
        status: 'APPROVED',
        actionedAt: new Date(),
        actionedById: actor.id,
        actionedByName: actor.name,
        notes,
      };
      leave.managerNotes = notes;
      await leave.save();

      void notifyLeaveManagerApproved(
        {
          employeeId: leave.employeeId,
          employeeName: leave.employeeName ?? '',
          leaveType: leave.leaveType,
          startDate: leave.startDate,
          endDate: leave.endDate,
          managerNotes: notes,
        },
        actor,
      );

      return leave.toObject();
    } else {
      leave.status = 'Rejected';
      leave.stage = 'COMPLETED';
      leave.managerApproval = {
        status: 'REJECTED',
        actionedAt: new Date(),
        actionedById: actor.id,
        actionedByName: actor.name,
        notes,
      };
      leave.actionedAt = new Date();
      leave.actionedById = actor.id;
      leave.managerNotes = notes;
      await leave.save();

      void notifyLeaveActioned(
        {
          employeeId: leave.employeeId,
          leaveType: leave.leaveType,
          startDate: leave.startDate,
          endDate: leave.endDate,
          status: 'Rejected',
          managerNotes: notes,
        },
        actor,
      );

      return leave.toObject();
    }
  }

  if (isStage2) {
    if (!isHrOrAdmin) {
      throw ApiError.forbidden('Only authorized HR or administrators can give final leave approval');
    }

    if (status === 'Approved') {
      const approvalCalculation = await calculateLeaveDays(leave.startDate, leave.endDate, leave.employeeId);
      await assertLeaveBalance(leave.employeeId, leave.leaveType, approvalCalculation.netDeductibleDays);
      leave.requestedDays = approvalCalculation.totalSelectedDays;
      leave.netDeductibleDays = approvalCalculation.netDeductibleDays;
      leave.set('excludedDays', approvalCalculation.days.filter((day) => day.reason).map((day) => ({
        adDate: day.adDate,
        reason: day.reason as 'WEEKLY_OFF' | 'HOLIDAY',
        holidayId: day.holiday?.id,
      })));

      leave.status = 'Approved';
      leave.stage = 'COMPLETED';
      leave.hrApproval = {
        status: 'APPROVED',
        actionedAt: new Date(),
        actionedById: actor.id,
        actionedByName: actor.name,
        notes,
      };
      leave.actionedAt = new Date();
      leave.actionedById = actor.id;
      if (notes) {
        leave.managerNotes = leave.managerNotes
          ? `${leave.managerNotes} | HR: ${notes}`
          : `HR: ${notes}`;
      }

      const deductibleDates = approvalCalculation.days.filter((day) => day.deducted).map((day) => day.adDate);

      // 1. Mark attendance as Leave for the affected dates
      for (const date of deductibleDates) {
        const existing = await Attendance.findOne({ employeeId: leave.employeeId, date });
        if (existing) {
          if (existing.status !== 'Leave') {
            existing.status = 'Leave';
          }
          existing.leaveRequestId = String(leave._id);
          await existing.save();
        } else {
          await Attendance.create({
            employeeId: leave.employeeId,
            checkInTime: new Date(`${date}T09:00:00Z`),
            date,
            status: 'Leave',
            workingHours: 0,
            leaveRequestId: String(leave._id),
          });
        }
      }

      // 2. Remove employee from rosters during those dates
      const affectedRosters = await Roster.find({ date: { $in: deductibleDates }, employeeIds: leave.employeeId }).select('_id').lean();
      leave.affectedRosterIds = affectedRosters.map((roster) => String(roster._id));
      await Roster.updateMany(
        { date: { $in: deductibleDates }, employeeIds: leave.employeeId },
        { $pull: { employeeIds: leave.employeeId } },
      );

      await leave.save();

      void notifyLeaveActioned(
        {
          employeeId: leave.employeeId,
          leaveType: leave.leaveType,
          startDate: leave.startDate,
          endDate: leave.endDate,
          status: 'Approved',
          managerNotes: leave.managerNotes,
        },
        actor,
      );

      return leave.toObject();
    } else {
      leave.status = 'Rejected';
      leave.stage = 'COMPLETED';
      leave.hrApproval = {
        status: 'REJECTED',
        actionedAt: new Date(),
        actionedById: actor.id,
        actionedByName: actor.name,
        notes,
      };
      leave.actionedAt = new Date();
      leave.actionedById = actor.id;
      if (notes) {
        leave.managerNotes = leave.managerNotes
          ? `${leave.managerNotes} | HR: ${notes}`
          : `HR: ${notes}`;
      }
      await leave.save();

      void notifyLeaveActioned(
        {
          employeeId: leave.employeeId,
          leaveType: leave.leaveType,
          startDate: leave.startDate,
          endDate: leave.endDate,
          status: 'Rejected',
          managerNotes: leave.managerNotes,
        },
        actor,
      );

      return leave.toObject();
    }
  }

  throw ApiError.badRequest('Unable to determine approval stage for this leave request');
}

export async function requestLeaveCorrection(id: string, employeeId: string, reason: string): Promise<Lean<Leave>> {
  const leave = await Leave.findById(id);
  if (!leave) throw ApiError.notFound('Leave request not found');
  if (leave.employeeId !== employeeId) throw ApiError.forbidden('You can only request corrections for your own leave');
  if (leave.status !== 'Approved') throw ApiError.conflict('Only approved leave can be corrected');
  if (leave.correctionStatus === 'PENDING') throw ApiError.conflict('A correction request is already pending');
  leave.correctionStatus = 'PENDING';
  leave.correctionReason = reason;
  leave.correctionRequestedAt = new Date();
  leave.correctionActionedAt = null;
  leave.correctionActionedById = null;
  leave.correctionNotes = '';
  await leave.save();
  return leave.toObject();
}

export async function actionLeaveCorrection(
  id: string,
  decision: 'Approved' | 'Rejected',
  notes: string,
  actorId: string,
): Promise<Lean<Leave>> {
  const leave = await Leave.findById(id);
  if (!leave) throw ApiError.notFound('Leave request not found');
  if (leave.correctionStatus !== 'PENDING') throw ApiError.conflict('No pending correction request exists');
  leave.correctionStatus = decision === 'Approved' ? 'APPROVED' : 'REJECTED';
  leave.correctionActionedAt = new Date();
  leave.correctionActionedById = actorId;
  leave.correctionNotes = notes;
  if (decision === 'Approved') {
    leave.status = 'Cancelled';
    await Attendance.deleteMany({
      employeeId: leave.employeeId,
      $or: [
        { leaveRequestId: String(leave._id) },
        { date: { $gte: leave.startDate, $lte: leave.endDate }, status: 'Leave', workingHours: 0 },
      ],
    });
    if (leave.affectedRosterIds.length > 0) {
      await Roster.updateMany(
        { _id: { $in: leave.affectedRosterIds } },
        { $addToSet: { employeeIds: leave.employeeId } },
      );
    }
  }
  await leave.save();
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
