import { Schema, model, type InferSchemaType } from 'mongoose';

const leaveBalanceSchema = new Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    annualLeave: { type: Number, required: true, min: 0, max: 365, default: 15 },
    sickLeave: { type: Number, required: true, min: 0, max: 365, default: 8 },
    casualLeave: { type: Number, required: true, min: 0, max: 365, default: 7 },
  },
  { timestamps: true, versionKey: false },
);

export type LeaveBalanceDoc = InferSchemaType<typeof leaveBalanceSchema>;
export const LeaveBalance = model('LeaveBalance', leaveBalanceSchema);
