import { Schema, model, type InferSchemaType } from 'mongoose';
import { HOLIDAY_CATEGORIES, type HolidayCategory } from '../../types';

const holidaySchema = new Schema(
  {
    titleEn: { type: String, required: true, trim: true, maxlength: 200 },
    titleNp: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    adDate: { type: String, required: true, index: true },
    endAdDate: { type: String, default: null, index: true },
    bsDate: { type: String, required: true },
    endBsDate: { type: String, default: null },
    bsYear: { type: Number, required: true, index: true },
    category: { type: String, enum: HOLIDAY_CATEGORIES, required: true },
    applicability: { type: Schema.Types.Mixed, default: { all: true } },
    isGovernmentHoliday: { type: Boolean, default: true },
    isOfficeClosed: { type: Boolean, default: true, index: true },
    isPaidHoliday: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
    source: { type: String, enum: ['MOHA_RAJPATRA', 'OFFICIAL_GOVERNMENT', 'ADMIN', 'SYSTEM'], default: 'ADMIN' },
    sourceUrl: { type: String, trim: true, default: '' },
    verificationStatus: { type: String, enum: ['UNVERIFIED', 'VERIFIED'], default: 'UNVERIFIED' },
    createdBy: { type: String, default: null },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

holidaySchema.index({ adDate: 1, titleEn: 1 }, { unique: true });
holidaySchema.index({ bsYear: 1, bsDate: 1 });

export type Holiday = InferSchemaType<typeof holidaySchema> & { category: HolidayCategory };
export const Holiday = model('Holiday', holidaySchema);
