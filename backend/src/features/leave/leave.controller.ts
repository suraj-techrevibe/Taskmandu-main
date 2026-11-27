import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { catchAsync } from '../../utils/catchAsync';
import { Employee } from '../employee/employee.model';
import * as leaveService from './leave.service';
import { calculateLeaveDays } from './leave-calendar.service';

// Viewers with `leaves:approve` (HR / Super Admin) see every request;
// line managers see their own and their direct reports' requests;
// everyone else only sees their own.
const canViewAllLeaves = (req: Request): boolean =>
  req.user?.permissions?.includes('leaves:approve') ?? false;

const callerEmployeeId = (req: Request): string =>
  req.user?.employeeId ?? req.user!.id;

const canManageLeaveBalance = (req: Request): boolean =>
  req.user?.permissions?.includes('leaves:approve') ?? false;

export const getLeaveBalance = catchAsync(async (req: Request, res: Response) => {
  const employeeId = req.params.employeeId;
  if (!canManageLeaveBalance(req) && employeeId !== callerEmployeeId(req)) {
    throw ApiError.forbidden('You do not have permission to view this leave balance');
  }
  const balance = await leaveService.getLeaveBalance(employeeId);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave balance fetched', balance));
});

export const updateLeaveBalance = catchAsync(async (req: Request, res: Response) => {
  const balance = await leaveService.updateLeaveBalance(req.params.employeeId, req.body);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave balance updated', balance));
});

export const getLeavePolicy = catchAsync(async (_req: Request, res: Response) => {
  const policy = await leaveService.getLeavePolicy();
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave policy fetched', policy));
});

export const updateLeavePolicy = catchAsync(async (req: Request, res: Response) => {
  const policy = await leaveService.updateLeavePolicy(req.body, req.user!.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave policy updated', policy));
});

export const createLeave = catchAsync(async (req: Request, res: Response) => {
  const { employeeId, startDate, endDate, leaveType, reason } = req.body as {
    employeeId?: string;
    startDate: string;
    endDate: string;
    leaveType: string;
    reason?: string;
  };

  const leave = await leaveService.createLeave(
    // Non-approvers can only submit requests for themselves
    { employeeId: canViewAllLeaves(req) ? employeeId : undefined, startDate, endDate, leaveType, reason },
    { id: req.user!.id, name: req.user!.name, employeeId: req.user!.employeeId },
  );

  res.status(StatusCodes.CREATED).json(new ApiResponse(StatusCodes.CREATED, 'Leave request submitted', leave));
});

export const getLeaves = catchAsync(async (req: Request, res: Response) => {
  const options = leaveService.buildListOptions(req.query);
  if (!canViewAllLeaves(req)) {
    const callerEmpId = req.user?.employeeId;
    if (callerEmpId) {
      const directReports = await Employee.find({ reportingManagerId: callerEmpId }).select('_id').lean();
      if (directReports.length > 0) {
        const allowedIds = [callerEmpId, ...directReports.map((d) => String(d._id))];
        if (options.employeeId) {
          if (!allowedIds.includes(options.employeeId)) {
            throw ApiError.forbidden('You do not have permission to view this employee\'s leave requests');
          }
        } else {
          options.allowedEmployeeIds = allowedIds;
        }
      } else {
        options.employeeId = callerEmpId;
      }
    } else {
      options.employeeId = callerEmployeeId(req);
    }
  }
  const result = await leaveService.listLeaves(options);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave requests fetched', result.items, result));
});

export const getLeave = catchAsync(async (req: Request, res: Response) => {
  const leave = await leaveService.getLeaveById(req.params.id);
  const callerEmpId = req.user?.employeeId ?? req.user!.id;
  const isOwner = String(leave.employeeId ?? '') === callerEmpId;
  const isManager = Boolean(leave.reportingManagerId && req.user?.employeeId && leave.reportingManagerId === req.user.employeeId);
  if (!canViewAllLeaves(req) && !isOwner && !isManager) {
    throw ApiError.forbidden('You do not have permission to view this leave request');
  }
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave request fetched', leave));
});

export const getMyLeaves = catchAsync(async (req: Request, res: Response) => {
  const { status, limit } = req.query as { status?: string; limit?: string };
  const leaves = await leaveService.getMyLeaves(
    req.user!.employeeId ?? req.user!.id,
    status,
    limit ? parseInt(limit, 10) : 50,
  );
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'My leave requests fetched', leaves));
});

export const updateLeave = catchAsync(async (req: Request, res: Response) => {
  const leave = await leaveService.updateLeave(req.params.id, req.body);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave request updated', leave));
});

export const actionLeave = catchAsync(async (req: Request, res: Response) => {
  const { status, notes } = req.body as { status: 'Approved' | 'Rejected'; notes?: string };
  const leave = await leaveService.actionLeave(req.params.id, status, notes ?? '', {
    id: req.user!.id,
    name: req.user!.name,
    employeeId: req.user!.employeeId,
    permissions: req.user!.permissions ?? [],
  });
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, `Leave request ${status.toLowerCase()}`, leave));
});

export const requestLeaveCorrection = catchAsync(async (req: Request, res: Response) => {
  const leave = await leaveService.requestLeaveCorrection(
    req.params.id,
    callerEmployeeId(req),
    req.body.reason,
  );
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave correction requested', leave));
});

export const actionLeaveCorrection = catchAsync(async (req: Request, res: Response) => {
  const leave = await leaveService.actionLeaveCorrection(
    req.params.id,
    req.body.decision,
    req.body.notes ?? '',
    req.user!.id,
  );
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, `Leave correction ${req.body.decision.toLowerCase()}`, leave));
});

export const deleteLeave = catchAsync(async (req: Request, res: Response) => {
  await leaveService.deleteLeave(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave request deleted'));
});

export const calculateDays = catchAsync(async (req: Request, res: Response) => {
  const employeeId = req.user?.permissions?.includes('leaves:approve') && req.body.employeeId
    ? req.body.employeeId
    : callerEmployeeId(req);
  const result = await calculateLeaveDays(req.body.startDate, req.body.endDate, employeeId);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Leave days calculated', result));
});
