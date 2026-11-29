import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { adToBs, bsToAd, getBsMonthInfo } from '../../lib/nepali-date';
import * as holidayService from './holiday.service';
import { catchAsync } from '../../utils/catchAsync';
import { isValidObjectId } from 'mongoose';
import { Employee } from '../employee/employee.model';

const callerEmployeeId = (req: Request): string | undefined => req.user?.employeeId ?? undefined;

export const listHolidays = catchAsync(async (req: Request, res: Response) => {
  const requestedEmployeeId = typeof req.query.employeeId === 'string' && req.user?.permissions?.includes('leaves:approve')
    ? req.query.employeeId
    : callerEmployeeId(req);
  const employee = requestedEmployeeId && isValidObjectId(requestedEmployeeId)
    ? await Employee.findById(requestedEmployeeId).lean()
    : null;
  const employeeId = employee ? requestedEmployeeId : undefined;
  let from = String(req.query.from ?? '');
  let to = String(req.query.to ?? '');
  if (!from || !to) {
    const bsYear = Number(req.query.bsYear);
    const bsMonth = Number(req.query.bsMonth);
    if (!Number.isInteger(bsYear) || !Number.isInteger(bsMonth)) throw ApiError.badRequest('Provide from/to or bsYear/bsMonth');
    const month = getBsMonthInfo(bsYear, bsMonth);
    from = month.weeks.flat().find((day) => !day.outside)?.ad ?? '';
    to = month.weeks.flat().filter((day) => !day.outside).at(-1)?.ad ?? '';
  }
  const holidays = await holidayService.listApplicableHolidays(from, to, employeeId);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Holidays fetched', holidays));
});

export const importHolidays = catchAsync(async (req: Request, res: Response) => {
  const records = Array.isArray(req.body) ? req.body : req.body.records;
  if (!Array.isArray(records)) throw ApiError.badRequest('Request body must be an array or { records: [] }');
  const result = await holidayService.importHolidays(records as Array<Record<string, unknown>>, req.user!.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Holiday import completed', result));
});

export const convertDate = catchAsync(async (req: Request, res: Response) => {
  const from = String(req.query.from ?? '').toUpperCase();
  const date = String(req.query.date ?? '');
  if (from === 'AD') {
    res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Date converted', adToBs(date)));
  } else if (from === 'BS') {
    res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Date converted', bsToAd(date)));
  } else {
    throw ApiError.badRequest('from must be AD or BS');
  }
});

export const toggleOfficeStatus = catchAsync(async (req: Request, res: Response) => {
  const body = req.body as { isOfficeClosed: boolean; notifyEmployees?: boolean };
  const holiday = await holidayService.toggleHolidayOfficeStatus(req.params.id, body, req.user!.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Holiday office status updated', holiday));
});

export const quickToggleHoliday = catchAsync(async (req: Request, res: Response) => {
  const body = req.body as {
    adDate?: string;
    bsDate?: string;
    titleEn?: string;
    titleNp?: string;
    isGovernmentHoliday?: boolean;
    isOfficeClosed: boolean;
    notifyEmployees?: boolean;
  };
  const holiday = await holidayService.quickToggleDateHoliday(body, req.user!.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Holiday schedule updated', holiday));
});
