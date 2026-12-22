import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { validate } from '../../middlewares/validate';
import * as inventoryController from './inventory.controller';
import * as inventoryValidation from './inventory.validation';
import * as subscriptionValidation from './subscription.validation';

const router = Router();

router.use(authenticate);

// Subscription routes (mounted before /:id to avoid route collisions)
router.get(
  '/subscriptions',
  requirePermission('inventory:view'),
  validate(subscriptionValidation.getSubscriptionsSchema),
  inventoryController.getSubscriptions,
);

router.get(
  '/subscriptions/stats',
  requirePermission('inventory:view'),
  inventoryController.getSubscriptionStats,
);

router.get(
  '/subscriptions/:id',
  requirePermission('inventory:view'),
  validate(subscriptionValidation.getSubscriptionByIdSchema),
  inventoryController.getSubscriptionById,
);

router.post(
  '/subscriptions',
  requirePermission('inventory:create'),
  validate(subscriptionValidation.createSubscriptionSchema),
  inventoryController.createSubscription,
);

router.patch(
  '/subscriptions/:id',
  requirePermission('inventory:update'),
  validate(subscriptionValidation.updateSubscriptionSchema),
  inventoryController.updateSubscription,
);

router.delete(
  '/subscriptions/:id',
  requirePermission('inventory:delete'),
  validate(subscriptionValidation.deleteSubscriptionSchema),
  inventoryController.deleteSubscription,
);

// View routes (accessible with inventory:view)
router.get(
  '/',
  requirePermission('inventory:view'),
  validate(inventoryValidation.getInventorySchema),
  inventoryController.getInventory,
);

router.get(
  '/stats',
  requirePermission('inventory:view'),
  inventoryController.getInventoryStats,
);

router.get(
  '/:id',
  requirePermission('inventory:view'),
  validate(inventoryValidation.getItemByIdSchema),
  inventoryController.getInventoryItem,
);

// Creation route (accessible with inventory:create)
router.post(
  '/',
  requirePermission('inventory:create'),
  validate(inventoryValidation.createInventoryItemSchema),
  inventoryController.createInventoryItem,
);

// Update routes (accessible with inventory:update)
router.patch(
  '/:id',
  requirePermission('inventory:update'),
  validate(inventoryValidation.updateInventoryItemSchema),
  inventoryController.updateInventoryItem,
);

router.patch(
  '/:id/stock',
  requirePermission('inventory:update'),
  validate(inventoryValidation.adjustStockSchema),
  inventoryController.adjustStock,
);

// Delete route (accessible with inventory:delete)
router.delete(
  '/:id',
  requirePermission('inventory:delete'),
  validate(inventoryValidation.deleteInventoryItemSchema),
  inventoryController.deleteInventoryItem,
);

export default router;
