import { z } from 'zod';

export const createAccessKeySchema = {
  body: z.object({ name: z.string().trim().min(2).max(100) }),
};

export const revokeAccessKeySchema = {
  params: z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid access key id') }),
};
