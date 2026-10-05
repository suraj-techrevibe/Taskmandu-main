import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import * as service from './mcp.service';
import type { Role } from '../../types';

export async function authenticateMcp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer tmcp_')) throw ApiError.unauthorized('Use an MCP access key as Bearer tmcp_...');
    const result = await service.authenticateAccessKey(header.slice(7));
    req.user = { ...result.user, role: result.user.role as Role };
    res.locals.mcpKeyId = result.keyId;
    next();
  } catch (error) { next(error); }
}
