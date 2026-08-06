import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import { ApiError } from '../../utils/ApiError';
import { env } from '../../config/env';
import * as attendanceService from './attendance.service';

function requireEmployeeProfile(req: Request): string {
  const employeeId = req.user!.employeeId;
  if (!employeeId) {
    throw ApiError.badRequest(
      'No employee profile is linked to your account. Contact an administrator.',
    );
  }
  return employeeId;
}

function normalizeIp(ip: string): string {
  const value = ip.trim();
  if (value === '::1' || value === '::ffff:127.0.0.1') return '127.0.0.1';
  if (value.startsWith('::ffff:')) return value.slice('::ffff:'.length);
  return value;
}

function assertIpAllowed(req: Request): void {
  const allowedRaw = env.ATTENDANCE_ALLOWED_IPS.trim();
  if (!allowedRaw) return;

  const allowed = new Set(allowedRaw.split(',').map((ip) => normalizeIp(ip)).filter(Boolean));

  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.toString().split(',')[0] ??
    req.ip ??
    req.socket.remoteAddress ??
    '';

  const clientIp = normalizeIp(rawIp);
  if (!allowed.has(clientIp)) {
    throw ApiError.forbidden(
      `Check-in/check-out is restricted to authorized networks. Your IP (${clientIp || 'unknown'}) is not allowed. Contact your administrator.`,
    );
  }
}

export const checkIn = catchAsync(async (req: Request, res: Response) => {
  assertIpAllowed(req);
  const { notes, photo, gps } = req.body as {
    notes?: string;
    photo?: string;
    gps?: attendanceService.GpsData;
  };
  const record = await attendanceService.checkIn(requireEmployeeProfile(req), {
    notes,
    photo,
    gps,
  });
  res
    .status(StatusCodes.CREATED)
    .json(new ApiResponse(StatusCodes.CREATED, 'Check-in recorded', record));
});

export const checkOut = catchAsync(async (req: Request, res: Response) => {
  assertIpAllowed(req);
  const { notes, gps } = req.body as {
    notes?: string;
    gps?: attendanceService.GpsData;
  };
  const record = await attendanceService.checkOut(requireEmployeeProfile(req), {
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
    requireEmployeeProfile(req),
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
