import { z } from 'zod';
import type { SystemNotification } from '../../types';

export const NOTIFICATION_TYPES: [SystemNotification['type'], ...SystemNotification['type'][]] = [
  'attendance',
  'shift',
  'task',
  'hr',
  'leave',
];

export const broadcastSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200, 'Max 200 characters'),
    message: z.string().trim().min(1, 'Message is required').max(2000, 'Max 2000 characters'),
    type: z.enum(NOTIFICATION_TYPES),
    link: z.string().trim().max(1000, 'Max 1000 characters'),
    audience: z.enum(['all', 'selected']),
    userIds: z.array(z.string()).max(500, 'Too many recipients selected'),
    push: z.boolean(),
    email: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.audience === 'selected' && values.userIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['userIds'],
        message: 'Select at least one user',
      });
    }
  });

export type BroadcastFormValues = z.infer<typeof broadcastSchema>;
