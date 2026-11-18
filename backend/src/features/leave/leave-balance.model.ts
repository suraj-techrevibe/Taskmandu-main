import { Schema, model, type InferSchemaType } from 'mongoose';

const leaveBalanceSchema = new Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    annualLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
    sickLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
    casualLeave: { type: Number, required: true, min: 0, max: 365, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

export type LeaveBalanceDoc = InferSchemaType<typeof leaveBalanceSchema>;
export const LeaveBalance = model('LeaveBalance', leaveBalanceSchema);
