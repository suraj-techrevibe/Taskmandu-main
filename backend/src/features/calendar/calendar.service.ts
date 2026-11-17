import { CalendarEvent } from './calendar-event.model';
import { Leave } from '../leave/leave.model';
import { getDatesInRange, adToBs } from '../../lib/nepali-date';
import { listApplicableHolidays } from '../holiday/holiday.service';

export async function listCalendarEvents(options: {
  from: string;
  to: string;
  employeeId: string;
  department?: string;
}) {
  const [holidays, companyEvents, leaves] = await Promise.all([
    listApplicableHolidays(options.from, options.to, options.employeeId),
    CalendarEvent.find({
      isActive: true,
      startDateAd: { $lte: options.to },
      endDateAd: { $gte: options.from },
      $or: [
        { visibility: 'COMPANY' },
        { visibility: 'EMPLOYEE', applicableEmployees: options.employeeId },
        ...(options.department ? [{ visibility: 'DEPARTMENT', applicableDepartments: options.department }] : []),
      ],
    }).sort({ startDateAd: 1 }).lean(),
    Leave.find({
      employeeId: options.employeeId,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: options.to },
      endDate: { $gte: options.from },
    }).sort({ startDate: 1 }).lean(),
  ]);

  const events = [
    ...holidays.filter((holiday) => holiday.isApplicable).map((holiday) => ({
      id: `holiday-${holiday._id}`,
      title: holiday.titleEn,
      titleNp: holiday.titleNp,
      category: holiday.category === 'NATIONAL' ? 'PUBLIC_HOLIDAY' : 'NATIONAL_FESTIVAL',
      startDateAd: holiday.adDate,
      endDateAd: holiday.endAdDate ?? holiday.adDate,
      startDateBs: holiday.bsDate,
      endDateBs: holiday.endBsDate ?? holiday.bsDate,
      isAllDay: true,
      color: holiday.category === 'NATIONAL' ? '#ef4444' : '#f59e0b',
      source: 'HOLIDAY',
    })),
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
      const start = adToBs(leave.startDate);
      const end = adToBs(leave.endDate);
      return {
        id: `leave-${leave._id}`,
        title: `${leave.leaveType}${leave.status === 'Pending' ? ' (Pending)' : ''}`,
        category: leave.status === 'Pending' ? 'PENDING_LEAVE' : 'APPROVED_LEAVE',
        startDateAd: leave.startDate,
        endDateAd: leave.endDate,
        startDateBs: start.bsDate,
        endDateBs: end.bsDate,
        isAllDay: true,
        color: leave.status === 'Pending' ? '#f59e0b' : '#10b981',
        source: 'LEAVE',
        status: leave.status,
      };
    }),
  ];
  return events;
}

export function getCalendarRangeDates(from: string, to: string) {
  return getDatesInRange(from, to);
}
