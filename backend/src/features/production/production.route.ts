import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { validate } from '../../middlewares/validate';
import * as productionController from './production.controller';
import * as productionValidation from './production.validation';
import { feedbackUpload, finalUpload, screenshotUpload } from './production-upload';

const router = Router();

router.use(authenticate);

router.get('/businesses', requirePermission('production:view'), validate(productionValidation.getBusinessesSchema), productionController.getBusinesses);
router.get('/designers', requirePermission('production:view'), validate(productionValidation.getDesignersSchema), productionController.getDesigners);
router.post('/businesses', requirePermission('production:manage'), validate(productionValidation.createBusinessSchema), productionController.createBusiness);
router.patch('/businesses/:id', requirePermission('production:manage'), validate(productionValidation.updateBusinessSchema), productionController.renameBusiness);
router.delete('/businesses/:id', requirePermission('production:manage'), validate(productionValidation.deleteBusinessSchema), productionController.deleteBusiness);

router.get('/', requirePermission('production:view'), validate(productionValidation.getDesignsSchema), productionController.getDesigns);
router.get('/:id', requirePermission('production:view'), validate(productionValidation.getDesignSchema), productionController.getDesign);
router.post('/', requirePermission('production:manage'), validate(productionValidation.createDesignSchema), productionController.createDesign);
router.patch('/campaign/archive', requirePermission('production:manage'), validate(productionValidation.archiveCampaignSchema), productionController.archiveCampaign);
router.patch('/campaign', requirePermission('production:manage'), validate(productionValidation.renameCampaignSchema), productionController.renameCampaign);
router.patch('/:id', requirePermission('production:manage'), validate(productionValidation.updateDesignSchema), productionController.updateDesign);
router.patch('/:id/move', requirePermission('production:manage'), validate(productionValidation.moveDesignSchema), productionController.moveDesign);
router.patch('/:id/archive', requirePermission('production:manage'), validate(productionValidation.archiveDesignSchema), productionController.archiveDesign);
router.delete('/campaign', requirePermission('production:manage'), validate(productionValidation.deleteCampaignSchema), productionController.deleteCampaign);
router.delete('/:id', requirePermission('production:manage'), validate(productionValidation.deleteDesignSchema), productionController.deleteDesign);

router.post('/:id/transition', requirePermission('production:manage'), validate(productionValidation.transitionDesignSchema), productionController.transitionDesign);
router.post('/:id/approve', requirePermission('production:manage'), validate(productionValidation.approveDesignSchema), productionController.approveDesign);
router.post('/:id/request-changes', requirePermission('production:manage'), validate(productionValidation.requestChangesSchema), productionController.requestChanges);
router.post('/:id/screenshot', requirePermission('production:manage'), screenshotUpload.single('file'), validate(productionValidation.getDesignSchema), productionController.uploadScreenshot);
router.post('/:id/upload-final', requirePermission('production:manage'), finalUpload.single('file'), validate(productionValidation.getDesignSchema), productionController.uploadFinal);
router.post('/:id/feedback-image', requirePermission('production:manage'), feedbackUpload.single('file'), validate(productionValidation.getDesignSchema), productionController.uploadFeedbackImage);

export default router;
