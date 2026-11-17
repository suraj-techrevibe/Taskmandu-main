import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import { listCalendarEvents } from './calendar.service';
import { adToBs, getBsMonthInfo } from '../../lib/nepali-date';
import { Employee } from '../employee/employee.model';

const callerEmployeeId = (req: Request): string => req.user?.employeeId ?? req.user!.id;

export const listEvents = catchAsync(async (req: Request, res: Response) => {
  const employeeId = callerEmployeeId(req);
  const employee = await Employee.findById(employeeId).lean();
  const events = await listCalendarEvents({
    from: String(req.query.from),
    to: String(req.query.to),
    employeeId,
    department: employee?.department,
  });
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Calendar events fetched', events));
});

export const today = catchAsync(async (_req: Request, res: Response) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date()).reduce<Record<string, string>>((result, part) => {
    if (part.type !== 'literal') result[part.type] = part.value;
    return result;
  }, {});
  const adDate = `${parts.year}-${parts.month}-${parts.day}`;
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Today fetched', adToBs(adDate)));
});

export const bsMonth = catchAsync(async (req: Request, res: Response) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'BS month fetched', getBsMonthInfo(year, month)));
});
