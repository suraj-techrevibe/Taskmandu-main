import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import * as controller from './calendar.controller';

const router = Router();
router.use(authenticate);
router.get('/events', controller.listEvents);
router.get('/today', controller.today);
router.get('/bs-month', controller.bsMonth);

export default router;
