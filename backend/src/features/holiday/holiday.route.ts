import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { catchAsync } from '../../utils/catchAsync';
import * as controller from './holiday.controller';
import { CalendarEvent } from '../calendar/calendar-event.model';
import { adToBs, assertIsoDate } from '../../lib/nepali-date';

const router = Router();
router.use(authenticate);

router.get('/', controller.listHolidays);
router.get('/convert', controller.convertDate);
router.post('/bulk-import', requirePermission('holiday:manage'), controller.importHolidays);

router.post('/events', requirePermission('calendar:create'), catchAsync(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const startDateAd = assertIsoDate(String(body.startDateAd ?? ''), 'startDateAd');
  const endDateAd = assertIsoDate(String(body.endDateAd ?? startDateAd), 'endDateAd');
  if (endDateAd < startDateAd) throw new Error('endDateAd must be on or after startDateAd');
  const event = await CalendarEvent.create({
    title: body.title,
    description: body.description ?? '',
    category: body.category ?? 'COMPANY_EVENT',
    startDateAd,
    endDateAd,
    startDateBs: adToBs(startDateAd).bsDate,
    endDateBs: adToBs(endDateAd).bsDate,
    startTime: body.startTime ?? null,
    endTime: body.endTime ?? null,
    isAllDay: body.isAllDay !== false,
    visibility: body.visibility ?? 'COMPANY',
    applicableDepartments: body.applicableDepartments ?? [],
    applicableEmployees: body.applicableEmployees ?? [],
    color: body.color ?? '#4f46e5',
    recurrence: body.recurrence ?? null,
    createdBy: req.user!.id,
  });
  res.status(201).json({ success: true, statusCode: 201, message: 'Calendar event created', data: event.toObject() });
}));

export default router;
