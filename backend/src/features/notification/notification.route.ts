import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { validate } from '../../middlewares/validate';
import * as notificationController from './notification.controller';
import * as notificationValidation from './notification.validation';

const router = Router();

router.use(authenticate);

router.get('/', validate(notificationValidation.getNotificationsSchema), notificationController.getNotifications);
router.patch('/read-all', validate(notificationValidation.markAllReadSchema), notificationController.markAllRead);
router.delete('/clear-all', validate(notificationValidation.clearAllSchema), notificationController.clearAll);

// Web push subscriptions (self-scoped — any authenticated user manages their own)
router.get('/push/public-key', validate(notificationValidation.getPushPublicKeySchema), notificationController.getPushPublicKey);
router.post('/push/subscribe', validate(notificationValidation.subscribePushSchema), notificationController.subscribePush);
router.delete('/push/subscribe', validate(notificationValidation.unsubscribePushSchema), notificationController.unsubscribePush);
router.get(
  '/push/stats',
  requirePermission('notifications:manage'),
  validate(notificationValidation.getPushStatsSchema),
  notificationController.getPushStats,
);

router.get('/:id', validate(notificationValidation.getNotificationSchema), notificationController.getNotification);
router.patch('/:id/read', validate(notificationValidation.markReadSchema), notificationController.markRead);
router.delete('/:id', validate(notificationValidation.deleteNotificationSchema), notificationController.deleteNotification);

router.post('/', requirePermission('notifications:manage'), validate(notificationValidation.createNotificationSchema), notificationController.createNotification);
router.post(
  '/broadcast',
  requirePermission('notifications:manage'),
  validate(notificationValidation.broadcastNotificationSchema),
  notificationController.sendBroadcast,
);

export default router;
