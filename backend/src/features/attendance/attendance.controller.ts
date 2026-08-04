import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as attendanceService from './attendance.service';

export const checkIn = catchAsync(async (req: Request, res: Response) => {
  const { notes, photo, gps } = req.body as {
    notes?: string;
    photo?: string;
    gps?: attendanceService.GpsData;
  };
  const record = await attendanceService.checkIn(req.user!.employeeId ?? req.user!.id, {
    notes,
    photo,
    gps,
  });
  res
    .status(StatusCodes.CREATED)
    .json(new ApiResponse(StatusCodes.CREATED, 'Check-in recorded', record));
});

export const checkOut = catchAsync(async (req: Request, res: Response) => {
  const { notes, gps } = req.body as {
    notes?: string;
    gps?: attendanceService.GpsData;
  };
  const record = await attendanceService.checkOut(req.user!.employeeId ?? req.user!.id, {
    notes,
    gps,
  });
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Check-out recorded', record));
});

export const getAttendances = catchAsync(async (req: Request, res: Response) => {
  const options = attendanceService.buildListOptions(req.query);
  const result = await attendanceService.listAttendances(options);
  res
    .status(StatusCodes.OK)
    .json(new ApiResponse(StatusCodes.OK, 'Attendance records fetched', result.items, result));
});

export const getAttendance = catchAsync(async (req: Request, res: Response) => {
  const record = await attendanceService.getAttendanceById(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Attendance fetched', record));
});

export const getMyAttendance = catchAsync(async (req: Request, res: Response) => {
  const { from, to, limit } = req.query as { from?: string; to?: string; limit?: string };
  const records = await attendanceService.getMyRecent(
    req.user!.employeeId ?? req.user!.id,
    from,
    to,
    limit ? parseInt(limit, 10) : 30,
  );
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'My attendance fetched', records));
});

export const updateAttendance = catchAsync(async (req: Request, res: Response) => {
  const record = await attendanceService.updateAttendance(req.params.id, req.body);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Attendance updated', record));
});

export const deleteAttendance = catchAsync(async (req: Request, res: Response) => {
  await attendanceService.deleteAttendance(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Attendance record deleted'));
});
