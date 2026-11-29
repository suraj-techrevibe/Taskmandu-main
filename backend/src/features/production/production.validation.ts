import { z } from 'zod';
import { PRODUCTION_STATUSES } from '../../types';

const commonHeadersSchema = z.object({
  authorization: z.string({ required_error: 'Authorization header is required' }),
  'user-agent': z.string().optional(),
});

const idParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid production design id format'),
});

const businessBodySchema = z.object({
  name: z.string().trim().min(1, 'Business name is required').max(100),
});

const designerIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Select a user from the designer list');

const designBaseSchema = z.object({
  businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id format'),
  campaign: z.string().trim().min(1, 'Campaign is required').max(200),
  brief: z.string().trim().max(2000).optional().default(''),
  contentTitle: z.string().trim().max(200).optional().default(''),
  contentBody: z.string().trim().max(5000).optional().default(''),
  designer: designerIdSchema,
  publishDate: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')]).optional().default(''),
});

const transitionSchema = z.object({
  status: z.enum(PRODUCTION_STATUSES, { errorMap: () => ({ message: 'Invalid status' }) }),
  contentTitle: z.string().trim().max(200).optional(),
  contentBody: z.string().trim().max(5000).optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  search: z.string().trim().max(100).optional(),
  businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id format').optional(),
  campaign: z.string().trim().max(200).optional(),
  status: z.enum(PRODUCTION_STATUSES).optional(),
  designer: designerIdSchema.optional(),
  productionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  archived: z.enum(['true', 'false']).optional(),
});

export const createBusinessSchema = {
  body: businessBodySchema,
  query: z.object({}),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const getBusinessesSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const getDesignersSchema = getBusinessesSchema;

export const updateBusinessSchema = {
  body: businessBodySchema,
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const deleteBusinessSchema = {
  body: z.object({}),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const createDesignSchema = {
  body: designBaseSchema,
  query: z.object({}),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const getDesignsSchema = {
  body: z.object({}),
  query: listQuerySchema,
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const getDesignSchema = {
  body: z.object({}),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const updateDesignSchema = {
  body: designBaseSchema.pick({ campaign: true, brief: true, contentTitle: true, contentBody: true, designer: true, publishDate: true }).extend({
    feedback: z.string().trim().max(2000).optional(),
    feedbackBy: z.string().trim().max(100).optional(),
  }).partial(),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const moveDesignSchema = {
  body: z.object({ businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id format') }),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const deleteDesignSchema = {
  body: z.object({}),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const deleteCampaignSchema = {
  body: z.object({}),
  query: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id'),
    campaign: z.string().trim().min(1).max(200),
  }),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const renameCampaignSchema = {
  body: z.object({ name: z.string().trim().min(1, 'Campaign name is required').max(200) }),
  query: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id'),
    campaign: z.string().trim().min(1).max(200),
  }),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const archiveCampaignSchema = {
  body: z.object({ isArchived: z.boolean() }),
  query: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid business id'),
    campaign: z.string().trim().min(1).max(200),
  }),
  params: z.object({}),
  headers: commonHeadersSchema,
};

export const archiveDesignSchema = {
  body: z.object({ isArchived: z.boolean() }),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const transitionDesignSchema = {
  body: transitionSchema,
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const approveDesignSchema = {
  body: z.object({
    feedback: z.string().trim().max(2000).optional().default(''),
  }),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};

export const requestChangesSchema = {
  body: z.object({
    feedback: z.string().trim().min(1, 'Feedback is required when requesting changes').max(2000),
  }),
  query: z.object({}),
  params: idParamsSchema,
  headers: commonHeadersSchema,
};
