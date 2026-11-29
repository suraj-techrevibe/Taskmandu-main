import { Schema, model, type InferSchemaType } from 'mongoose';
import { PRODUCTION_STATUSES, type ProductionStatus } from '../../types';

const productionDesignSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'ProductionBusiness', required: true, index: true },
    productionDate: { type: String, required: true, index: true },
    campaign: { type: String, required: true, trim: true, maxlength: 200, index: true },
    brief: { type: String, trim: true, maxlength: 2000, default: '' },
    contentTitle: { type: String, trim: true, maxlength: 200, default: '' },
    contentBody: { type: String, trim: true, maxlength: 5000, default: '' },
    designer: { type: String, required: true, trim: true, maxlength: 100 },
    screenshotVersion: { type: Number, min: 0, default: 0 },
    screenshotPath: { type: String, trim: true, maxlength: 300, default: '' },
    status: { type: String, enum: PRODUCTION_STATUSES, default: 'Idea', index: true },
    statusNote: { type: String, trim: true, maxlength: 200, default: '' },
    feedback: { type: String, trim: true, maxlength: 2000, default: '' },
    feedbackBy: { type: String, trim: true, maxlength: 100, default: '' },
    feedbackCount: { type: Number, min: 0, default: 0 },
    feedbackImagePath: { type: String, trim: true, maxlength: 300, default: '' },
    finalPath: { type: String, trim: true, maxlength: 300, default: '' },
    finalName: { type: String, trim: true, maxlength: 200, default: '' },
    publishDate: { type: String, trim: true, maxlength: 50, default: '' },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productionDesignSchema.index({ businessId: 1, campaign: 1 });
productionDesignSchema.index({ businessId: 1, isArchived: 1, campaign: 1 });
productionDesignSchema.index({ brief: 'text', contentTitle: 'text', contentBody: 'text' });

export type ProductionDesign = InferSchemaType<typeof productionDesignSchema> & {
  status: ProductionStatus;
};

export const ProductionDesign = model('ProductionDesign', productionDesignSchema);
