import { Schema, model, type InferSchemaType } from 'mongoose';

const mcpAccessKeySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    keyPrefix: { type: String, required: true, unique: true, index: true },
    keyHash: { type: String, required: true, unique: true, select: false },
    createdById: { type: String, required: true, index: true },
    lastUsedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

export type McpAccessKey = InferSchemaType<typeof mcpAccessKeySchema>;
export const McpAccessKey = model('McpAccessKey', mcpAccessKeySchema);
