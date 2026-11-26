import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../../utils/ApiError';
import {
  Inventory,
  type AvailabilityStatus,
  type InventoryCategory,
  type ItemCondition,
} from './inventory.model';

export interface ListInventoryParams {
  search?: string;
  category?: InventoryCategory;
  condition?: ItemCondition;
  availability?: AvailabilityStatus;
  lowStockOnly?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function listInventoryItems(params: ListInventoryParams) {
  const {
    search,
    category,
    condition,
    availability,
    lowStockOnly,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = params;

  const query: Record<string, unknown> = {};

  if (category) {
    query.category = category;
  }

  if (condition) {
    query.condition = condition;
  }

  if (availability) {
    query.availability = availability;
  }

  if (lowStockOnly) {
    query.$expr = { $lte: ['$quantity', '$minStockAlert'] };
  }

  if (search && search.trim()) {
    const term = search.trim();
    const regex = new RegExp(term, 'i');
    query.$or = [
      { name: regex },
      { sku: regex },
      { brand: regex },
      { model: regex },
      { serialNumber: regex },
      { location: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sortObj: Record<string, 1 | -1> = { [sortBy]: sortDirection };

  const [items, totalItems] = await Promise.all([
    Inventory.find(query).sort(sortObj).skip(skip).limit(limit).lean(),
    Inventory.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalItems / limit) || 1;

  return {
    items: items.map((doc) => ({
      ...doc,
      id: doc._id.toString(),
    })),
    pagination: {
      totalItems,
      totalPages,
      currentPage: page,
      limit,
    },
  };
}

export async function getInventoryStats() {
  const [countsByAvailability, countsByCondition, categoryBreakdown, totals] = await Promise.all([
    Inventory.aggregate([
      {
        $group: {
          _id: '$availability',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]),
    Inventory.aggregate([
      {
        $group: {
          _id: '$condition',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]),
    Inventory.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Inventory.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStockQuantity: { $sum: '$quantity' },
          totalEstimatedValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
        },
      },
    ]),
  ]);

  const availMap: Record<string, { count: number; quantity: number }> = {};
  countsByAvailability.forEach((row) => {
    availMap[row._id] = { count: row.count, quantity: row.totalQuantity };
  });

  const condMap: Record<string, { count: number; quantity: number }> = {};
  countsByCondition.forEach((row) => {
    condMap[row._id] = { count: row.count, quantity: row.totalQuantity };
  });

  const lowStockCount = await Inventory.countDocuments({
    $expr: {
      $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStockAlert'] }],
    },
  });

  const totalProducts = totals[0]?.totalProducts ?? 0;
  const totalStockQuantity = totals[0]?.totalStockQuantity ?? 0;
  const totalEstimatedValue = totals[0]?.totalEstimatedValue ?? 0;

  return {
    totalProducts,
    totalStockQuantity,
    totalEstimatedValue,
    availableItems: availMap['Available']?.count ?? 0,
    availableQuantity: availMap['Available']?.quantity ?? 0,
    unavailableItems: availMap['Unavailable']?.count ?? 0,
    unavailableQuantity: availMap['Unavailable']?.quantity ?? 0,
    outOfStockItems: availMap['Out of Stock']?.count ?? 0,
    damagedItems: condMap['Damaged']?.count ?? 0,
    underMaintenanceItems: condMap['Under Maintenance']?.count ?? 0,
    newItems: condMap['New']?.count ?? 0,
    goodItems: condMap['Good']?.count ?? 0,
    usedItems: condMap['Used']?.count ?? 0,
    lowStockItems: lowStockCount,
    byCategory: categoryBreakdown.map((c) => ({
      category: c._id,
      count: c.count,
      totalQuantity: c.totalQuantity,
      totalValue: c.totalValue,
    })),
    byCondition: countsByCondition.map((c) => ({
      condition: c._id,
      count: c.count,
      totalQuantity: c.totalQuantity,
    })),
  };
}

export async function getInventoryItemById(id: string) {
  const item = await Inventory.findById(id).lean();
  if (!item) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Inventory item not found');
  }
  return {
    ...item,
    id: item._id.toString(),
  };
}

export async function createInventoryItem(data: Record<string, unknown>, userId?: string) {
  const sku = typeof data.sku === 'string' ? data.sku.trim().toUpperCase() : '';
  const existing = await Inventory.findOne({ sku });
  if (existing) {
    throw new ApiError(StatusCodes.CONFLICT, `An item with SKU "${sku}" already exists`);
  }

  // Determine availability if stock is 0 and availability wasn't explicitly set to unavailable
  let availability = data.availability as AvailabilityStatus;
  if (Number(data.quantity) === 0 && availability !== 'Unavailable') {
    availability = 'Out of Stock';
  }

  const created = await Inventory.create({
    ...data,
    sku,
    availability,
    createdBy: userId ?? null,
  });

  return {
    ...created.toObject(),
    id: created._id.toString(),
  };
}

export async function updateInventoryItem(id: string, data: Record<string, unknown>) {
  if (data.sku) {
    const sku = (data.sku as string).trim().toUpperCase();
    const existing = await Inventory.findOne({ sku, _id: { $ne: id } });
    if (existing) {
      throw new ApiError(StatusCodes.CONFLICT, `An item with SKU "${sku}" already exists`);
    }
    data.sku = sku;
  }

  if (data.quantity !== undefined && Number(data.quantity) === 0) {
    if (!data.availability || data.availability === 'Available') {
      data.availability = 'Out of Stock';
    }
  }

  const updated = await Inventory.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();
  if (!updated) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Inventory item not found');
  }

  return {
    ...updated,
    id: updated._id.toString(),
  };
}

export async function adjustStockQuantity(id: string, delta?: number, directQuantity?: number) {
  const item = await Inventory.findById(id);
  if (!item) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Inventory item not found');
  }

  let newQuantity: number;
  if (directQuantity !== undefined) {
    newQuantity = Math.max(0, directQuantity);
  } else if (delta !== undefined) {
    newQuantity = Math.max(0, item.quantity + delta);
  } else {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid stock adjustment values');
  }

  item.quantity = newQuantity;

  // Auto-sync availability if it reaches 0
  if (newQuantity === 0 && item.availability === 'Available') {
    item.availability = 'Out of Stock';
  } else if (newQuantity > 0 && item.availability === 'Out of Stock') {
    item.availability = 'Available';
  }

  await item.save();

  return {
    ...item.toObject(),
    id: item._id.toString(),
  };
}

export async function deleteInventoryItem(id: string) {
  const item = await Inventory.findByIdAndDelete(id);
  if (!item) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Inventory item not found');
  }
}
