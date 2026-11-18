import { Schema, model, type InferSchemaType } from 'mongoose';
import { LEAVE_STATUSES, LEAVE_TYPES, type LeaveStatus, type LeaveType } from '../../types';

const leaveSchema = new Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, trim: true, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    leaveType: { type: String, enum: LEAVE_TYPES, required: true },
    reason: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: LEAVE_STATUSES, default: 'Pending', index: true },
    actionedAt: { type: Date, default: null },
    actionedById: { type: String, default: null },
    managerNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    requestedDays: { type: Number, default: 0, min: 0 },
    netDeductibleDays: { type: Number, default: 0, min: 0 },
    excludedDays: {
      type: [{ adDate: String, reason: { type: String, enum: ['WEEKLY_OFF', 'HOLIDAY'] }, holidayId: String }],
      default: [],
    },
    calculationVersion: { type: Number, default: 1 },
    affectedRosterIds: { type: [String], default: [] },
    correctionStatus: { type: String, enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'], default: 'NONE', index: true },
    correctionReason: { type: String, trim: true, maxlength: 2000, default: '' },
    correctionRequestedAt: { type: Date, default: null },
    correctionActionedAt: { type: Date, default: null },
    correctionActionedById: { type: String, default: null },
    correctionNotes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

leaveSchema.index({ status: 1, createdAt: -1 });

export type Leave = InferSchemaType<typeof leaveSchema> & {
  leaveType: LeaveType;
  status: LeaveStatus;
};

export const Leave = model('Leave', leaveSchema);
