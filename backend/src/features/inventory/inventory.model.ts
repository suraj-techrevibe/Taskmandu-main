import { Schema, model, type InferSchemaType } from 'mongoose';

export const INVENTORY_CATEGORIES = [
  'Laptop',
  'Desktop',
  'Monitor',
  'Keyboard',
  'Mouse',
  'Audio',
  'Networking',
  'Storage & Drives',
  'Accessories & Cables',
  'Other',
] as const;
export type InventoryCategory = (typeof INVENTORY_CATEGORIES)[number];

export const ITEM_CONDITIONS = [
  'New',
  'Good',
  'Used',
  'Damaged',
  'Under Maintenance',
] as const;
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export const AVAILABILITY_STATUSES = [
  'Available',
  'Unavailable',
  'Out of Stock',
] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

const inventorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 50 },
    serialNumber: { type: String, trim: true, default: '', maxlength: 100 },
    category: {
      type: String,
      required: true,
      enum: INVENTORY_CATEGORIES,
      index: true,
    },
    brand: { type: String, required: true, trim: true, maxlength: 100, index: true },
    model: { type: String, required: true, trim: true, maxlength: 100 },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    minStockAlert: { type: Number, min: 0, default: 2 },
    condition: {
      type: String,
      required: true,
      enum: ITEM_CONDITIONS,
      default: 'New',
      index: true,
    },
    availability: {
      type: String,
      required: true,
      enum: AVAILABILITY_STATUSES,
      default: 'Available',
      index: true,
    },
    unitPrice: { type: Number, min: 0, default: 0 },
    purchaseDate: { type: String, default: null },
    image: { type: String, default: '' },
    location: { type: String, trim: true, default: '', maxlength: 100 },
    notes: { type: String, trim: true, default: '', maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

inventorySchema.index({ name: 'text', brand: 'text', model: 'text', sku: 'text', serialNumber: 'text' });
inventorySchema.index({ category: 1, availability: 1, condition: 1 });

export type InventoryItemDoc = InferSchemaType<typeof inventorySchema>;

export const Inventory = model('Inventory', inventorySchema);
