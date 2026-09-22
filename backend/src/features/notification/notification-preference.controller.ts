import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as prefService from './notification-preference.service';
import { isPushEnabled } from '../../services/push.service';

export const getPreferences = catchAsync(async (req: Request, res: Response) => {
  const prefs = await prefService.getPreferences(req.user!.id);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Preferences fetched', { ...prefs, pushAvailable: isPushEnabled() }),
  );
});

export const updatePreferences = catchAsync(async (req: Request, res: Response) => {
  const prefs = await prefService.updatePreferences(req.user!.id, req.body);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Preferences updated', prefs));
});
