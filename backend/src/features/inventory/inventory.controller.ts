import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as inventoryService from './inventory.service';

export const getInventory = catchAsync(async (req: Request, res: Response) => {
  const result = await inventoryService.listInventoryItems(req.query as unknown as inventoryService.ListInventoryParams);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Inventory items retrieved successfully', result),
  );
});

export const getInventoryStats = catchAsync(async (_req: Request, res: Response) => {
  const stats = await inventoryService.getInventoryStats();
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Inventory statistics retrieved successfully', { stats }),
  );
});

export const getInventoryItem = catchAsync(async (req: Request, res: Response) => {
  const item = await inventoryService.getInventoryItemById(req.params.id);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Inventory item retrieved successfully', { item }),
  );
});

export const createInventoryItem = catchAsync(async (req: Request, res: Response) => {
  const userId = (req as unknown as { user?: { id?: string } }).user?.id;
  const item = await inventoryService.createInventoryItem(req.body, userId);
  res.status(StatusCodes.CREATED).json(
    new ApiResponse(StatusCodes.CREATED, 'Inventory item created successfully', { item }),
  );
});

export const updateInventoryItem = catchAsync(async (req: Request, res: Response) => {
  const item = await inventoryService.updateInventoryItem(req.params.id, req.body);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Inventory item updated successfully', { item }),
  );
});

export const adjustStock = catchAsync(async (req: Request, res: Response) => {
  const { delta, quantity } = req.body;
  const item = await inventoryService.adjustStockQuantity(req.params.id, delta, quantity);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Stock quantity adjusted successfully', { item }),
  );
});

export const deleteInventoryItem = catchAsync(async (req: Request, res: Response) => {
  await inventoryService.deleteInventoryItem(req.params.id);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Inventory item deleted successfully'),
  );
});
