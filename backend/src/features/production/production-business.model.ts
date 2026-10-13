import { Schema, model, type InferSchemaType } from 'mongoose';

const productionBusinessSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 100, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type ProductionBusinessDoc = InferSchemaType<typeof productionBusinessSchema>;

export const ProductionBusiness = model('ProductionBusiness', productionBusinessSchema);
