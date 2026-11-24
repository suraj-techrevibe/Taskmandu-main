import { z } from 'zod';
import { AVAILABILITY_STATUSES, INVENTORY_CATEGORIES, ITEM_CONDITIONS } from './inventory.model';

const idParamSchema = z.string().min(1, 'Item ID is required');

export const getInventorySchema = {
  body: z.object({}),
  query: z.object({
    search: z.string().optional(),
    category: z.enum(INVENTORY_CATEGORIES).optional(),
    condition: z.enum(ITEM_CONDITIONS).optional(),
    availability: z.enum(AVAILABILITY_STATUSES).optional(),
    lowStockOnly: z
      .string()
      .optional()
      .transform((val) => val === 'true'),
    sortBy: z.enum(['name', 'sku', 'brand', 'quantity', 'purchaseDate', 'createdAt', 'updatedAt']).optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    page: z
      .string()
      .optional()
      .transform((v) => (v ? Math.max(1, parseInt(v, 10) || 1) : 1)),
    limit: z
      .string()
      .optional()
      .transform((v) => (v ? Math.min(100, Math.max(1, parseInt(v, 10) || 20)) : 20)),
  }),
  params: z.object({}),
  headers: z.object({}),
};

export const createInventoryItemSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(150),
    sku: z.string().trim().min(2, 'SKU must be at least 2 characters').max(50),
    serialNumber: z.string().trim().max(100).optional().default(''),
    category: z.enum(INVENTORY_CATEGORIES, {
      required_error: 'Valid electronic category is required',
    }),
    brand: z.string().trim().min(1, 'Brand is required').max(100),
    model: z.string().trim().min(1, 'Model is required').max(100),
    quantity: z.number().int().min(0, 'Quantity cannot be negative').default(0),
    minStockAlert: z.number().int().min(0).optional().default(2),
    condition: z.enum(ITEM_CONDITIONS).default('New'),
    availability: z.enum(AVAILABILITY_STATUSES).default('Available'),
    unitPrice: z.number().min(0).optional().default(0),
    purchaseDate: z.string().optional().nullable().default(null),
    image: z.string().optional().default(''),
    location: z.string().trim().max(100).optional().default(''),
    notes: z.string().trim().max(2000).optional().default(''),
  }),
  query: z.object({}),
  params: z.object({}),
  headers: z.object({}),
};

export const updateInventoryItemSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    sku: z.string().trim().min(2).max(50).optional(),
    serialNumber: z.string().trim().max(100).optional(),
    category: z.enum(INVENTORY_CATEGORIES).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    model: z.string().trim().min(1).max(100).optional(),
    quantity: z.number().int().min(0).optional(),
    minStockAlert: z.number().int().min(0).optional(),
    condition: z.enum(ITEM_CONDITIONS).optional(),
    availability: z.enum(AVAILABILITY_STATUSES).optional(),
    unitPrice: z.number().min(0).optional(),
    purchaseDate: z.string().optional().nullable(),
    image: z.string().optional(),
    location: z.string().trim().max(100).optional(),
    notes: z.string().trim().max(2000).optional(),
  }),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};

export const adjustStockSchema = {
  body: z.object({
    delta: z.number().int().optional(),
    quantity: z.number().int().min(0).optional(),
    notes: z.string().trim().max(500).optional(),
  }).refine((data) => data.delta !== undefined || data.quantity !== undefined, {
    message: 'Either delta or direct quantity must be provided',
  }),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};

export const getItemByIdSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};

export const deleteInventoryItemSchema = {
  body: z.object({}),
  query: z.object({}),
  params: z.object({ id: idParamSchema }),
  headers: z.object({}),
};
