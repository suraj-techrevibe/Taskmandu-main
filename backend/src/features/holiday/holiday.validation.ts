import { z } from 'zod';

const objectIdPattern = /^[a-f\d]{24}$/i;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const toggleOfficeStatusSchema = {
  params: z.object({
    id: z.string().regex(objectIdPattern, 'Invalid holiday id'),
  }),
  body: z.object({
    isOfficeClosed: z.boolean(),
    notifyEmployees: z.boolean().optional(),
  }),
};

export const quickToggleHolidaySchema = {
  body: z
    .object({
      adDate: z.string().regex(isoDatePattern, 'adDate must use YYYY-MM-DD').optional(),
      bsDate: z.string().regex(isoDatePattern, 'bsDate must use YYYY-MM-DD').optional(),
      titleEn: z.string().trim().min(1).max(200).optional(),
      titleNp: z.string().trim().max(200).optional(),
      isGovernmentHoliday: z.boolean().optional(),
      isOfficeClosed: z.boolean(),
      notifyEmployees: z.boolean().optional(),
    })
    .refine((data) => Boolean(data.adDate || data.bsDate), {
      message: 'Either adDate or bsDate is required',
    }),
};
