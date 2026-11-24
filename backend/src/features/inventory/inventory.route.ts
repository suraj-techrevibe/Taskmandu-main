import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { validate } from '../../middlewares/validate';
import * as inventoryController from './inventory.controller';
import * as inventoryValidation from './inventory.validation';

const router = Router();

router.use(authenticate);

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
