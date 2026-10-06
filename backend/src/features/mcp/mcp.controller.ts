import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as service from './mcp.service';

export const listKeys = catchAsync(async (_req: Request, res: Response) => {
  res.json(new ApiResponse(StatusCodes.OK, 'MCP access keys fetched', await service.listAccessKeys()));
});

export const createKey = catchAsync(async (req: Request, res: Response) => {
  const created = await service.createAccessKey(req.body.name, req.user!.id);
  res.status(StatusCodes.CREATED).json(new ApiResponse(StatusCodes.CREATED, 'MCP access key created. Store the secret now; it will not be shown again.', created));
});

export const revokeKey = catchAsync(async (req: Request, res: Response) => {
  await service.revokeAccessKey(req.params.id);
  res.json(new ApiResponse(StatusCodes.OK, 'MCP access key revoked'));
});
