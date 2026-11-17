import { Schema, model, type InferSchemaType } from 'mongoose';
import {
  CALENDAR_EVENT_CATEGORIES,
  CALENDAR_EVENT_VISIBILITIES,
  type CalendarEventCategory,
  type CalendarEventVisibility,
} from '../../types';

const calendarEventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 4000, default: '' },
    category: { type: String, enum: CALENDAR_EVENT_CATEGORIES, required: true },
    startDateAd: { type: String, required: true, index: true },
    endDateAd: { type: String, required: true, index: true },
    startDateBs: { type: String, required: true },
    endDateBs: { type: String, required: true },
    startTime: { type: String, default: null },
    endTime: { type: String, default: null },
    isAllDay: { type: Boolean, default: true },
    visibility: { type: String, enum: CALENDAR_EVENT_VISIBILITIES, default: 'COMPANY' },
    applicableDepartments: { type: [String], default: [] },
    applicableEmployees: { type: [String], default: [] },
    color: { type: String, default: '#4f46e5' },
    recurrence: { type: Schema.Types.Mixed, default: null },
    source: { type: String, enum: ['ADMIN', 'SYSTEM', 'LEAVE'], default: 'ADMIN' },
    sourceReference: { type: String, default: null, index: true },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

calendarEventSchema.index({ startDateAd: 1, endDateAd: 1, isActive: 1 });

export type CalendarEvent = InferSchemaType<typeof calendarEventSchema> & {
  category: CalendarEventCategory;
  visibility: CalendarEventVisibility;
};
export const CalendarEvent = model('CalendarEvent', calendarEventSchema);
