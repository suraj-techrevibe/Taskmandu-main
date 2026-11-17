import { Schema, model, type InferSchemaType } from 'mongoose';

const leavePolicySchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'company-default' },
    annualLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
    sickLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
    casualLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

export type LeavePolicyDoc = InferSchemaType<typeof leavePolicySchema>;
export const LeavePolicy = model('LeavePolicy', leavePolicySchema);
