import { z } from 'zod';
import { NOTIFICATION_TYPES } from '../../types';

const commonHeadersSchema = z.object({
  authorization: z.string({ required_error: 'Authorization header is required' }),
  'user-agent': z.string().optional(),
});

const channelSchema = z.object({
  inApp: z.boolean().optional(),
  email: z.boolean().optional(),
  push: z.boolean().optional(),
});

const typeSchema = Object.fromEntries(
  NOTIFICATION_TYPES.map((t) => [t, z.boolean().optional()]),
);

export const getPreferencesSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const updatePreferencesSchema = {
  body: z.object({
    channels: channelSchema.optional(),
    types: z.object(typeSchema).optional(),
    soundEnabled: z.boolean().optional(),
  }).refine((data) => Object.keys(data).length > 0, { message: 'At least one field required' }),
  query: z.object({}),
  params: z.object({}),
  headers: commonHeadersSchema,
};
