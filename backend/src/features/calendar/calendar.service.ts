import { CalendarEvent } from './calendar-event.model';
import { Leave } from '../leave/leave.model';
import { Attendance } from '../attendance/attendance.model';
import { getDatesInRange, adToBs } from '../../lib/nepali-date';
import { listApplicableHolidays } from '../holiday/holiday.service';

const PENDING_LEAVE_STATUSES = ['Pending', 'Pending Manager Approval', 'Pending HR Approval'] as const;

export async function listCalendarEvents(options: {
  from: string;
  to: string;
  employeeId?: string;
  department?: string;
  strictEmployeeLeaves?: boolean;
}) {
  const leaveFilter =
    options.employeeId && options.strictEmployeeLeaves
      ? {
          employeeId: options.employeeId,
          status: { $in: [...PENDING_LEAVE_STATUSES, 'Approved'] },
          startDate: { $lte: options.to },
          endDate: { $gte: options.from },
        }
      : options.employeeId
        ? {
            $or: [
              { employeeId: options.employeeId, status: { $in: [...PENDING_LEAVE_STATUSES, 'Approved'] } },
              { status: 'Approved' },
            ],
            startDate: { $lte: options.to },
            endDate: { $gte: options.from },
          }
        : {
            status: 'Approved',
            startDate: { $lte: options.to },
            endDate: { $gte: options.from },
          };

  const [holidays, companyEvents, leaves, attendance] = await Promise.all([
    listApplicableHolidays(options.from, options.to, options.employeeId),
    CalendarEvent.find({
      isActive: true,
      startDateAd: { $lte: options.to },
      endDateAd: { $gte: options.from },
      $or: [
        { visibility: 'COMPANY' },
        ...(options.employeeId ? [{ visibility: 'EMPLOYEE', applicableEmployees: options.employeeId }] : []),
        ...(options.department ? [{ visibility: 'DEPARTMENT', applicableDepartments: options.department }] : []),
      ],
    }).sort({ startDateAd: 1 }).lean(),
    Leave.find(leaveFilter).sort({ startDate: 1 }).lean(),
    options.employeeId
      ? Attendance.find({
          employeeId: options.employeeId,
          date: { $gte: options.from, $lte: options.to },
        }).sort({ date: 1, checkInTime: 1 }).lean()
      : Promise.resolve([]),
  ]);

  const events = [
    ...(options.employeeId ? holidays.filter((holiday) => holiday.isApplicable) : holidays).map((holiday) => {
      const isOfficeClosed = holiday.isOfficeClosed !== false;
      const isGovernmentHoliday = holiday.isGovernmentHoliday !== false;
      return {
        id: `holiday-${holiday._id}`,
        holidayId: String(holiday._id),
        title: holiday.titleEn,
        titleNp: holiday.titleNp,
        description: holiday.description,
        category: holiday.category === 'NATIONAL' ? 'PUBLIC_HOLIDAY' : 'NATIONAL_FESTIVAL',
        startDateAd: holiday.adDate,
        endDateAd: holiday.endAdDate ?? holiday.adDate,
        startDateBs: holiday.bsDate,
        endDateBs: holiday.endBsDate ?? holiday.bsDate,
        isAllDay: true,
        isGovernmentHoliday,
        isOfficeClosed,
        color: isOfficeClosed ? (holiday.category === 'NATIONAL' ? '#ef4444' : '#f59e0b') : '#f59e0b',
        source: 'HOLIDAY',
      };
    }),
    ...companyEvents.map((event) => ({
      id: String(event._id),
      title: event.title,
      description: event.description,
      category: event.category,
      startDateAd: event.startDateAd,
      endDateAd: event.endDateAd,
      startDateBs: event.startDateBs,
      endDateBs: event.endDateBs,
      startTime: event.startTime,
      endTime: event.endTime,
      isAllDay: event.isAllDay,
      color: event.color,
      source: 'COMPANY_EVENT',
    })),
    ...leaves.map((leave) => {
      const isPending = (PENDING_LEAVE_STATUSES as readonly string[]).includes(leave.status);
      const start = adToBs(leave.startDate);
      const end = adToBs(leave.endDate);
      const isOwn = options.employeeId && String(leave.employeeId) === String(options.employeeId);
      const label = isOwn
        ? `${leave.leaveType}${isPending ? ' (Pending)' : ''}`
        : `${leave.employeeName ? `${leave.employeeName} · ` : ''}${leave.leaveType}`;
      return {
        id: `leave-${leave._id}`,
        leaveId: String(leave._id),
        employeeId: String(leave.employeeId),
        employeeName: leave.employeeName || '',
        leaveType: leave.leaveType,
        excludedDates: Array.isArray(leave.excludedDays)
          ? leave.excludedDays.map((day) => day.adDate).filter((d): d is string => Boolean(d))
          : [],
        title: label,
        description: leave.reason ? `Reason: ${leave.reason}` : undefined,
        category: isPending ? 'PENDING_LEAVE' : 'APPROVED_LEAVE',
        startDateAd: leave.startDate,
        endDateAd: leave.endDate,
        startDateBs: start.bsDate,
        endDateBs: end.bsDate,
        isAllDay: true,
        color: isPending ? '#f59e0b' : '#10b981',
        source: 'LEAVE',
        status: leave.status,
      };
    }),
    ...attendance.map((record) => {
      const checkIn = record.checkInTime ? new Date(record.checkInTime).toISOString().slice(11, 16) : null;
      const checkOut = record.checkOutTime ? new Date(record.checkOutTime).toISOString().slice(11, 16) : null;
      const bs = adToBs(record.date);
      return {
        id: `attendance-${record._id}`,
        title: checkIn && checkOut ? `Attendance · ${checkIn}–${checkOut}` : checkIn ? `Checked in · ${checkIn}` : 'Attendance',
        category: 'ATTENDANCE',
        startDateAd: record.date,
        endDateAd: record.date,
        startDateBs: bs.bsDate,
        endDateBs: bs.bsDate,
        startTime: checkIn,
        endTime: checkOut,
        isAllDay: false,
        color: '#0f766e',
        source: 'ATTENDANCE',
        status: record.status,
      };
    }),
  ];
  return events;
}

export function getCalendarRangeDates(from: string, to: string) {
  return getDatesInRange(from, to);
}
