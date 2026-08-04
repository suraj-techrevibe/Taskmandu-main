import { Schema, model, type InferSchemaType } from 'mongoose';
import { ATTENDANCE_STATUSES, type AttendanceStatus } from '../../types';

const gpsSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const attendanceSchema = new Schema(
  {
    employeeId: { type: String, required: true },
    checkInTime: { type: Date, required: true },
    checkInGps: { type: gpsSchema, default: null },
    checkInPhoto: { type: String, default: null },
    checkInNotes: { type: String, trim: true, maxlength: 1000, default: null },
    checkOutTime: { type: Date, default: null },
    checkOutGps: { type: gpsSchema, default: null },
    checkOutNotes: { type: String, trim: true, maxlength: 1000, default: null },
    date: { type: String, required: true, index: true },
    status: { type: String, enum: ATTENDANCE_STATUSES, default: 'Present', index: true },
    workingHours: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

export type Attendance = InferSchemaType<typeof attendanceSchema> & {
  status: AttendanceStatus;
};

export const Attendance = model('Attendance', attendanceSchema);
