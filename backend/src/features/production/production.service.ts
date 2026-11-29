import { Types, type FilterQuery } from 'mongoose';
import { ProductionDesign, type ProductionDesign as ProductionDesignDoc } from './production.model';
import { ApiError } from '../../utils/ApiError';
import { ProductionBusiness } from './production-business.model';
import { User } from '../auth/auth.model';
import { removeProductionFile } from './production-upload';
import fs from 'fs';
import path from 'path';
import { UPLOAD_ROOT } from '../../middlewares/upload';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';

export interface ListProductionOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  search?: string;
  businessId?: string;
  campaign?: string;
  status?: string;
  designer?: string;
  productionDate?: string;
  archived?: boolean;
}

function buildFilter(options: ListProductionOptions): FilterQuery<ProductionDesignDoc> {
  const filter: FilterQuery<ProductionDesignDoc> = {
    isArchived: options.archived ? true : { $ne: true },
  };

  if (options.search) {
    filter.$text = { $search: options.search };
  }
  if (options.businessId) {
    filter.businessId = new Types.ObjectId(options.businessId);
  }
  if (options.campaign) {
    filter.campaign = options.campaign;
  }
  if (options.status) {
    filter.status = options.status;
  }
  if (options.designer) {
    filter.designer = options.designer;
  }
  if (options.productionDate) {
    const startOfNepalDay = new Date(`${options.productionDate}T00:00:00+05:45`);
    const endOfNepalDay = new Date(startOfNepalDay.getTime() + 24 * 60 * 60 * 1000);
    // Keep date filtering useful for designs created before productionDate was
    // introduced. New rows use the explicit field; legacy rows fall back to
    // their creation timestamp for the selected Nepal calendar day.
    filter.$or = [
      { productionDate: options.productionDate },
      { productionDate: { $exists: false }, createdAt: { $gte: startOfNepalDay, $lt: endOfNepalDay } },
    ];
  }

  return filter;
}

const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'updatedAt', 'campaign', 'status', 'publishDate', 'productionDate']);

function currentNepalDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export async function listDesigners() {
  const users = await User.find({ isActive: true, isDeleted: { $ne: true } }).select('name email').sort({ name: 1, _id: 1 }).lean();
  return users.map((user) => ({ id: user._id.toString(), name: user.name, email: user.email }));
}

async function ensureActiveDesigner(designerId: unknown) {
  if (typeof designerId !== 'string' || !Types.ObjectId.isValid(designerId)) throw ApiError.badRequest('Select a user from the designer list');
  const exists = await User.exists({ _id: designerId, isActive: true, isDeleted: { $ne: true } });
  if (!exists) throw ApiError.badRequest('Selected designer is no longer active');
}

export async function listDesigns(
  options: ListProductionOptions,
): Promise<PaginatedResult<Lean<ProductionDesign>>> {
  const filter = buildFilter(options);
  const sortField = ALLOWED_SORT_FIELDS.has(options.sortBy) ? options.sortBy : 'createdAt';
  const sort: Record<string, 1 | -1> = { [sortField]: options.sortOrder, _id: 1 };

  const [items, totalItems] = await Promise.all([
    ProductionDesign.find(filter)
      .sort(sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    ProductionDesign.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getDesignById(id: string): Promise<Lean<ProductionDesign>> {
  const design = await ProductionDesign.findById(id).lean();
  if (!design) {
    throw ApiError.notFound('Production design not found');
  }
  return design;
}

export async function createDesign(
  data: Record<string, unknown>,
  actor: { id: string },
): Promise<Lean<ProductionDesign>> {
  const business = await ProductionBusiness.exists({ _id: data.businessId, isActive: true });
  if (!business) throw ApiError.notFound('Business not found');
  await ensureActiveDesigner(data.designer);
  const design = await ProductionDesign.create({
    businessId: data.businessId,
    productionDate: currentNepalDate(),
    campaign: data.campaign,
    brief: data.brief ?? '',
    contentTitle: data.contentTitle ?? '',
    contentBody: data.contentBody ?? '',
    designer: data.designer,
    screenshotVersion: data.screenshotVersion ?? 0,
    status: data.status ?? 'Idea',
    statusNote: data.statusNote ?? '',
    feedback: data.feedback ?? '',
    feedbackBy: data.feedbackBy ?? '',
    feedbackCount: data.feedbackCount ?? 0,
    finalPath: data.finalPath ?? '',
    publishDate: data.publishDate ?? '',
    createdBy: actor.id,
  });
  return design.toObject();
}

export async function updateDesign(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<ProductionDesign>> {
  const existing = await ProductionDesign.findById(id).lean();
  if (!existing) throw ApiError.notFound('Production design not found');
  if (existing.isArchived) throw ApiError.conflict('Restore this archived campaign before modifying designs');
  if (existing.status === 'Final uploaded' && Object.keys(data).some((key) => key !== 'publishDate')) {
    throw ApiError.conflict('Finalized designs can only change their publish date');
  }
  if (data.designer !== undefined) await ensureActiveDesigner(data.designer);
  const design = await ProductionDesign.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!design) {
    throw ApiError.notFound('Production design not found');
  }
  return design;
}

export async function moveDesign(id: string, businessId: string): Promise<Lean<ProductionDesign>> {
  const [existing, business] = await Promise.all([
    ProductionDesign.findById(id).lean(),
    ProductionBusiness.exists({ _id: businessId, isActive: true }),
  ]);
  if (!existing) throw ApiError.notFound('Production design not found');
  if (existing.isArchived) throw ApiError.conflict('Restore this archived campaign before moving designs');
  if (!business) throw ApiError.notFound('Business not found');
  if (String(existing.businessId) === businessId) return existing;
  const design = await ProductionDesign.findByIdAndUpdate(id, { $set: { businessId } }, { new: true, runValidators: true }).lean();
  if (!design) throw ApiError.notFound('Production design not found');
  return design;
}

export async function attachFeedbackImage(id: string, filePath: string): Promise<Lean<ProductionDesign>> {
  const existing = await ProductionDesign.findById(id).lean();
  if (!existing) throw ApiError.notFound('Production design not found');
  if (existing.isArchived) throw ApiError.conflict('Restore this archived campaign before uploading feedback images');
  if (existing.status === 'Final uploaded') throw ApiError.conflict('Finalized designs cannot receive feedback');
  const updated = await ProductionDesign.findByIdAndUpdate(id, { $set: { feedbackImagePath: filePath } }, { new: true, runValidators: true }).lean();
  if (!updated) throw ApiError.notFound('Production design not found');
  removeProductionFile(existing.feedbackImagePath);
  return updated;
}

export async function deleteDesign(id: string): Promise<void> {
  const result = await ProductionDesign.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Production design not found');
  }
  fs.rm(path.join(UPLOAD_ROOT, 'production', id), { recursive: true, force: true }, () => undefined);
}

export async function deleteCampaign(businessId: string, campaign: string): Promise<number> {
  const designs = await ProductionDesign.find({ businessId, campaign }).select('_id').lean();
  if (designs.length === 0) throw ApiError.notFound('Campaign not found');
  await ProductionDesign.deleteMany({ businessId, campaign });
  designs.forEach((design) => fs.rm(path.join(UPLOAD_ROOT, 'production', String(design._id)), { recursive: true, force: true }, () => undefined));
  return designs.length;
}

export async function renameCampaign(businessId: string, campaign: string, name: string): Promise<number> {
  const existing = await ProductionDesign.countDocuments({ businessId, campaign });
  if (existing === 0) throw ApiError.notFound('Campaign not found');
  const duplicate = await ProductionDesign.exists({ businessId, campaign: name });
  if (duplicate) throw ApiError.conflict('A campaign with that name already exists');
  await ProductionDesign.updateMany({ businessId, campaign }, { $set: { campaign: name } });
  return existing;
}

export async function archiveCampaign(
  businessId: string,
  campaign: string,
  isArchived: boolean,
  actorId: string,
): Promise<number> {
  const filter: FilterQuery<ProductionDesignDoc> = {
    businessId,
    campaign,
    isArchived: isArchived ? { $ne: true } : true,
  };
  const result = await ProductionDesign.updateMany(filter, {
    $set: {
      isArchived,
      archivedAt: isArchived ? new Date() : null,
      archivedBy: isArchived ? actorId : null,
    },
  });
  if (result.matchedCount === 0) throw ApiError.notFound('Campaign not found');
  return result.modifiedCount;
}

export async function archiveDesign(
  id: string,
  isArchived: boolean,
  actorId: string,
): Promise<Lean<ProductionDesign>> {
  const existing = await ProductionDesign.findById(id).lean();
  if (!existing) throw ApiError.notFound('Production design not found');

  const updated = await ProductionDesign.findByIdAndUpdate(
    id,
    {
      $set: {
        isArchived,
        archivedAt: isArchived ? new Date() : null,
        archivedBy: isArchived ? actorId : null,
      },
    },
    { new: true },
  ).lean();
  if (!updated) throw ApiError.notFound('Production design not found');
  return updated;
}

export async function attachScreenshot(id: string, filePath: string): Promise<Lean<ProductionDesign>> {
  const existing = await ProductionDesign.findById(id).lean();
  if (!existing) throw ApiError.notFound('Production design not found');
  if (existing.isArchived) throw ApiError.conflict('Restore this archived campaign before uploading screenshots');
  if (!existing.contentTitle?.trim() && !existing.contentBody?.trim()) throw ApiError.conflict('Add content before uploading a screenshot');
  if (existing.status === 'Final uploaded') throw ApiError.conflict('Finalized designs cannot receive new screenshots');
  if (existing.screenshotVersion >= 99) throw ApiError.conflict('Screenshot version limit reached');
  const updated = await ProductionDesign.findByIdAndUpdate(id, {
    $set: { screenshotPath: filePath },
    $inc: { screenshotVersion: 1 },
  }, { new: true, runValidators: true }).lean();
  if (!updated) throw ApiError.notFound('Production design not found');
  removeProductionFile(existing.screenshotPath);
  return updated;
}

export async function attachFinal(id: string, filePath: string, fileName: string): Promise<Lean<ProductionDesign>> {
  const existing = await ProductionDesign.findById(id).lean();
  if (!existing) throw ApiError.notFound('Production design not found');
  if (existing.isArchived) throw ApiError.conflict('Restore this archived campaign before uploading final files');
  if (existing.status !== 'Approved') throw ApiError.conflict('Approve the design before uploading final files');
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const updated = await ProductionDesign.findByIdAndUpdate(id, {
    $set: { finalPath: filePath, finalName: fileName.slice(0, 200), status: 'Final uploaded', statusNote: `since ${today}` },
  }, { new: true, runValidators: true }).lean();
  if (!updated) throw ApiError.notFound('Production design not found');
  removeProductionFile(existing.finalPath);
  return updated;
}

export function buildStatusPatch(
  status: string,
  actorName: string,
): Record<string, unknown> {
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const patch: Record<string, unknown> = { status };

  if (status === 'Approved') patch.statusNote = `by ${actorName} · ${today}`;
  else if (status === 'In review') patch.statusNote = `waiting since ${today}`;
  else if (status === 'Changes requested' || status === 'Final uploaded') patch.statusNote = `since ${today}`;
  else patch.statusNote = '';

  return patch;
}

export function buildListOptions(query: Record<string, unknown>): ListProductionOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    search: query.search as string | undefined,
    businessId: query.businessId as string | undefined,
    campaign: query.campaign as string | undefined,
    status: query.status as string | undefined,
    designer: query.designer as string | undefined,
    productionDate: query.productionDate as string | undefined,
    archived: query.archived === 'true',
  };
}
