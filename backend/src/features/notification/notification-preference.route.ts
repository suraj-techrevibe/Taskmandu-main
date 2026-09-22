import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import * as prefController from './notification-preference.controller';
import * as prefValidation from './notification-preference.validation';

const router = Router();

router.use(authenticate);

router.get('/', validate(prefValidation.getPreferencesSchema), prefController.getPreferences);
router.patch('/', validate(prefValidation.updatePreferencesSchema), prefController.updatePreferences);

export default router;
