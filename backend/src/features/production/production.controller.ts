import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as productionService from './production.service';
import * as businessService from './production-business.service';
import { ApiError } from '../../utils/ApiError';
import { productionFilePath } from './production-upload';
import fs from 'fs';

export const getBusinesses = catchAsync(async (_req: Request, res: Response) => {
  const businesses = await businessService.listBusinesses();
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production businesses fetched', businesses));
});

export const getDesigners = catchAsync(async (_req: Request, res: Response) => {
  const designers = await productionService.listDesigners();
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production designers fetched', designers));
});

export const createBusiness = catchAsync(async (req: Request, res: Response) => {
  const business = await businessService.createBusiness(req.body.name, req.user!.id);
  res.status(StatusCodes.CREATED).json(new ApiResponse(StatusCodes.CREATED, 'Business created', business));
});

export const renameBusiness = catchAsync(async (req: Request, res: Response) => {
  const business = await businessService.renameBusiness(req.params.id, req.body.name);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Business renamed', business));
});

export const deleteBusiness = catchAsync(async (req: Request, res: Response) => {
  await businessService.deleteBusiness(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Business deleted'));
});

export const createDesign = catchAsync(async (req: Request, res: Response) => {
  const design = await productionService.createDesign(req.body, { id: req.user!.id });
  res.status(StatusCodes.CREATED).json(new ApiResponse(StatusCodes.CREATED, 'Production design created', design));
});

export const getDesigns = catchAsync(async (req: Request, res: Response) => {
  const options = productionService.buildListOptions(req.query);
  const result = await productionService.listDesigns(options);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production designs fetched', result.items, result));
});

export const getDesign = catchAsync(async (req: Request, res: Response) => {
  const design = await productionService.getDesignById(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production design fetched', design));
});

export const updateDesign = catchAsync(async (req: Request, res: Response) => {
  const design = await productionService.updateDesign(req.params.id, req.body);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production design updated', design));
});

export const moveDesign = catchAsync(async (req: Request, res: Response) => {
  const design = await productionService.moveDesign(req.params.id, req.body.businessId);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production design moved', design));
});

export const deleteDesign = catchAsync(async (req: Request, res: Response) => {
  await productionService.deleteDesign(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Production design deleted'));
});

export const deleteCampaign = catchAsync(async (req: Request, res: Response) => {
  const deletedCount = await productionService.deleteCampaign(req.query.businessId as string, req.query.campaign as string);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Campaign deleted', { deletedCount }));
});

export const renameCampaign = catchAsync(async (req: Request, res: Response) => {
  const updatedCount = await productionService.renameCampaign(req.query.businessId as string, req.query.campaign as string, req.body.name);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Campaign renamed', { updatedCount, name: req.body.name }));
});

export const archiveCampaign = catchAsync(async (req: Request, res: Response) => {
  const isArchived = Boolean(req.body.isArchived);
  const updatedCount = await productionService.archiveCampaign(
    req.query.businessId as string,
    req.query.campaign as string,
    isArchived,
    req.user!.id,
  );
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, isArchived ? 'Campaign archived' : 'Campaign restored', { updatedCount, isArchived }),
  );
});

export const archiveDesign = catchAsync(async (req: Request, res: Response) => {
  const isArchived = Boolean(req.body.isArchived);
  const design = await productionService.archiveDesign(req.params.id, isArchived, req.user!.id);
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, isArchived ? 'Design archived' : 'Design restored', design),
  );
});

export const transitionDesign = catchAsync(async (req: Request, res: Response) => {
  if (['Approved', 'Changes requested', 'Final uploaded'].includes(req.body.status)) throw ApiError.badRequest('Use the review or final upload action for this status');
  const existing = await productionService.getDesignById(req.params.id);
  if (existing.status === 'Final uploaded') throw ApiError.conflict('Finalized designs cannot change status');
  if (req.body.status === 'Content ready' && !existing.contentTitle?.trim() && !existing.contentBody?.trim()) throw ApiError.conflict('Add content before marking it ready');
  if (req.body.status === 'In review' && existing.screenshotVersion < 1) throw ApiError.conflict('Upload a screenshot before sending it for review');
  const patch = productionService.buildStatusPatch(
    req.body.status,
    req.user!.name,
  );
  if (typeof req.body.contentTitle === 'string') patch.contentTitle = req.body.contentTitle;
  if (typeof req.body.contentBody === 'string') patch.contentBody = req.body.contentBody;
  const design = await productionService.updateDesign(req.params.id, patch);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, `Design moved to ${req.body.status}`, design));
});

export const approveDesign = catchAsync(async (req: Request, res: Response) => {
  const existing = await productionService.getDesignById(req.params.id);
  if (existing.status !== 'In review') throw ApiError.conflict('Only designs in review can be approved');
  const patch = productionService.buildStatusPatch(
    'Approved',
    req.user!.name,
  );
  if (typeof req.body.feedback === 'string' && req.body.feedback.trim()) {
    patch.feedback = req.body.feedback.trim();
    patch.feedbackBy = req.user!.name;
    patch.feedbackCount = (existing.feedbackCount ?? 0) + 1;
  }
  const design = await productionService.updateDesign(req.params.id, patch);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Design approved', design));
});

export const requestChanges = catchAsync(async (req: Request, res: Response) => {
  const existing = await productionService.getDesignById(req.params.id);
  if (existing.status !== 'In review') throw ApiError.conflict('Only designs in review can request changes');
  const patch = productionService.buildStatusPatch(
    'Changes requested',
    req.user!.name,
  );
  patch.feedback = req.body.feedback.trim();
  patch.feedbackBy = req.user!.name;
  patch.feedbackCount = (existing.feedbackCount ?? 0) + 1;
  const design = await productionService.updateDesign(req.params.id, patch);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Changes requested', design));
});

export const uploadScreenshot = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest('Select a screenshot to upload');
  try {
    const design = await productionService.attachScreenshot(req.params.id, productionFilePath(req.params.id, 'screenshots', req.file.filename));
    res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Screenshot uploaded', design));
  } catch (error) {
    fs.rm(req.file.path, { force: true }, () => undefined);
    throw error;
  }
});

export const uploadFinal = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest('Select a final file to upload');
  try {
    const design = await productionService.attachFinal(req.params.id, productionFilePath(req.params.id, 'finals', req.file.filename), req.file.originalname);
    res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Final file uploaded', design));
  } catch (error) {
    fs.rm(req.file.path, { force: true }, () => undefined);
    throw error;
  }
});

export const uploadFeedbackImage = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest('Select an image to upload');
  try {
    const design = await productionService.attachFeedbackImage(req.params.id, productionFilePath(req.params.id, 'feedback', req.file.filename));
    res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Feedback image uploaded', design));
  } catch (error) {
    fs.rm(req.file.path, { force: true }, () => undefined);
    throw error;
  }
});
