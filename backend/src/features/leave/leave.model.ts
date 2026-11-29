import { Schema, model, type InferSchemaType } from 'mongoose';
import {
  LEAVE_STAGES,
  LEAVE_STATUSES,
  LEAVE_TYPES,
  STAGE_APPROVAL_STATUSES,
  type LeaveStage,
  type LeaveStatus,
  type LeaveType,
  type StageApproval,
} from '../../types';

const stageApprovalSchema = new Schema(
  {
    status: { type: String, enum: STAGE_APPROVAL_STATUSES, default: 'PENDING' },
    actionedAt: { type: Date, default: null },
    actionedById: { type: String, default: null },
    actionedByName: { type: String, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { _id: false },
);

const leaveSchema = new Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, trim: true, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    leaveType: { type: String, enum: LEAVE_TYPES, required: true },
    reason: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: LEAVE_STATUSES, default: 'Pending Manager Approval', index: true },
    stage: { type: String, enum: LEAVE_STAGES, default: 'STAGE_1_MANAGER', index: true },
    reportingManagerId: { type: String, default: null, index: true },
    managerApproval: { type: stageApprovalSchema, default: () => ({ status: 'PENDING' }) },
    hrApproval: { type: stageApprovalSchema, default: () => ({ status: 'PENDING' }) },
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
leaveSchema.index({ reportingManagerId: 1, status: 1 });

export type Leave = InferSchemaType<typeof leaveSchema> & {
  leaveType: LeaveType;
  status: LeaveStatus;
  stage: LeaveStage;
  managerApproval: StageApproval;
  hrApproval: StageApproval;
};

export const Leave = model('Leave', leaveSchema);
