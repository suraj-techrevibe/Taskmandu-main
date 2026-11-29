import { Employee } from '../employee/employee.model';
import { getDatesInRange, adToBs, weekdayForIsoDate } from '../../lib/nepali-date';
import { getHolidayDatesForEmployee } from '../holiday/holiday.service';
import { Leave } from './leave.model';
import { ApiError } from '../../utils/ApiError';

export async function calculateLeaveDays(startDate: string, endDate: string, employeeId: string) {
  const employee = await Employee.findById(employeeId).lean();
  if (!employee) throw ApiError.notFound('Employee not found');
  const dates = getDatesInRange(startDate, endDate);
  const holidays = await getHolidayDatesForEmployee(startDate, endDate, employeeId);
  const existingLeaves = await Leave.find({
    employeeId,
    status: { $in: ['Pending', 'Pending Manager Approval', 'Pending HR Approval', 'Approved'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  }).lean();
  const days = dates.map((adDate) => {
    const bs = adToBs(adDate);
    const isWeeklyOff = weekdayForIsoDate(adDate) === 6;
    const holiday = holidays.get(adDate);
    const reason = isWeeklyOff ? 'WEEKLY_OFF' : holiday ? 'HOLIDAY' : null;
    return { adDate, bsDate: bs.bsDate, deducted: !reason, reason, holiday: holiday ? { id: String(holiday._id), titleEn: holiday.titleEn, titleNp: holiday.titleNp } : null };
  });
  const conflicts = existingLeaves.filter((leave) => leave.startDate <= endDate && leave.endDate >= startDate).map((leave) => ({
    id: String(leave._id),
    status: leave.status,
    startDate: leave.startDate,
    endDate: leave.endDate,
    leaveType: leave.leaveType,
  }));
  const excludedHolidays = days.filter((day) => day.reason === 'HOLIDAY').map((day) => ({
    adDate: day.adDate,
    bsDate: day.bsDate,
    titleEn: day.holiday?.titleEn ?? '',
    titleNp: day.holiday?.titleNp ?? '',
  }));
  return {
    totalSelectedDays: dates.length,
    weeklyOffs: days.filter((day) => day.reason === 'WEEKLY_OFF').length,
    excludedHolidays,
    netDeductibleDays: days.filter((day) => day.deducted).length,
    conflicts,
    days,
  };
}
