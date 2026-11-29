import { API_BASE_URL, apiGet, apiPost, apiPatch, apiDelete, apiList, unwrapItems } from './http';

export type ProductionStatus =
  | 'Idea'
  | 'Content ready'
  | 'Designing'
  | 'In review'
  | 'Changes requested'
  | 'Approved'
  | 'Final uploaded';

export type ProductionDesigner = string;
export type ProductionLens = 'Boss' | 'Writer' | 'Designer';

export interface ProductionBusinessDoc {
  id: string;
  name: string;
  designCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionDesignerOption { id: string; name: string; email: string; }

export async function listProductionDesigners(): Promise<ProductionDesignerOption[]> {
  const data = await apiGet<ProductionDesignerOption[]>('/production/designers');
  return data;
}

function mapBusiness(doc: Record<string, any>): ProductionBusinessDoc {
  return {
    id: doc._id ?? doc.id,
    name: doc.name,
    designCount: doc.designCount ?? 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listProductionBusinesses(): Promise<ProductionBusinessDoc[]> {
  const data = await apiGet<Record<string, any>[] | { items: Record<string, any>[] }>('/production/businesses');
  return unwrapItems<Record<string, any>>(data).map(mapBusiness);
}

export async function createProductionBusiness(name: string): Promise<ProductionBusinessDoc> {
  const data = await apiPost<Record<string, any>>('/production/businesses', { name });
  return mapBusiness(data);
}

export async function renameProductionBusiness(id: string, name: string): Promise<ProductionBusinessDoc> {
  const data = await apiPatch<Record<string, any>>(`/production/businesses/${id}`, { name });
  return mapBusiness(data);
}

export async function deleteProductionBusiness(id: string): Promise<void> {
  await apiDelete(`/production/businesses/${id}`);
}

export interface ProductionDesignDoc {
  id: string;
  businessId: string;
  productionDate: string;
  campaign: string;
  brief: string;
  contentTitle: string;
  contentBody: string;
  designer: ProductionDesigner;
  screenshotVersion: number;
  screenshotPath: string;
  status: ProductionStatus;
  statusNote: string;
  feedback: string;
  feedbackBy: string;
  feedbackCount: number;
  feedbackImagePath: string;
  finalPath: string;
  finalName: string;
  publishDate: string;
  isArchived?: boolean;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductionDesignInput {
  businessId: string;
  campaign: string;
  brief?: string;
  contentTitle?: string;
  contentBody?: string;
  designer?: ProductionDesigner;
  screenshotVersion?: number;
  status?: ProductionStatus;
  statusNote?: string;
  feedback?: string;
  feedbackBy?: string;
  feedbackCount?: number;
  finalPath?: string;
  publishDate?: string;
}

function mapDesign(doc: Record<string, any>): ProductionDesignDoc {
  return {
    id: doc._id ?? doc.id,
    businessId: doc.businessId,
    productionDate: doc.productionDate ?? (doc.createdAt ? String(doc.createdAt).slice(0, 10) : ''),
    campaign: doc.campaign,
    brief: doc.brief ?? '',
    contentTitle: doc.contentTitle ?? '',
    contentBody: doc.contentBody ?? '',
    designer: doc.designer ?? 'Designer 1',
    screenshotVersion: doc.screenshotVersion ?? 0,
    screenshotPath: doc.screenshotPath ?? '',
    status: doc.status ?? 'Idea',
    statusNote: doc.statusNote ?? '',
    feedback: doc.feedback ?? '',
    feedbackBy: doc.feedbackBy ?? '',
    feedbackCount: doc.feedbackCount ?? 0,
    feedbackImagePath: doc.feedbackImagePath ?? '',
    finalPath: doc.finalPath ?? '',
    finalName: doc.finalName ?? '',
    publishDate: doc.publishDate ?? '',
    isArchived: Boolean(doc.isArchived),
    archivedAt: doc.archivedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export interface ListProductionParams {
  businessId?: string;
  campaign?: string;
  status?: string;
  designer?: string;
  productionDate?: string;
  search?: string;
  archived?: boolean;
  limit?: number;
}

export async function listProductionDesigns(params: ListProductionParams = {}): Promise<ProductionDesignDoc[]> {
  const query = new URLSearchParams();
  if (params.businessId) query.set('businessId', params.businessId);
  if (params.campaign) query.set('campaign', params.campaign);
  if (params.status) query.set('status', params.status);
  if (params.designer) query.set('designer', params.designer);
  if (params.productionDate) query.set('productionDate', params.productionDate);
  if (params.search) query.set('search', params.search);
  if (params.archived !== undefined) query.set('archived', params.archived ? 'true' : 'false');
  const limit = Math.min(Math.max(params.limit ?? 100, 1), 100);
  query.set('limit', String(limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const first = await apiList<Record<string, any>>(`/production${suffix}`);
  const all = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = new URLSearchParams(query);
    next.set('page', String(page));
    const result = await apiList<Record<string, any>>(`/production?${next.toString()}`);
    all.push(...result.items);
  }
  return all.map(mapDesign);
}

export function productionFileUrl(relativePath: string): string {
  return new URL(`/uploads/${relativePath}`, new URL(API_BASE_URL, window.location.origin)).toString();
}

export async function uploadProductionScreenshot(id: string, file: File): Promise<ProductionDesignDoc> {
  const form = new FormData();
  form.append('file', file, file.name || 'screenshot');
  const data = await apiPost<Record<string, any>>(`/production/${id}/screenshot`, form);
  return mapDesign(data);
}

export async function createProductionDesign(input: CreateProductionDesignInput): Promise<ProductionDesignDoc> {
  const data = await apiPost<Record<string, any>>('/production', input);
  return mapDesign(data);
}

export async function updateProductionDesign(
  id: string,
  patch: Partial<CreateProductionDesignInput>,
): Promise<ProductionDesignDoc> {
  const data = await apiPatch<Record<string, any>>(`/production/${id}`, patch);
  return mapDesign(data);
}

export async function moveProductionDesign(id: string, businessId: string): Promise<ProductionDesignDoc> {
  const data = await apiPatch<Record<string, any>>(`/production/${id}/move`, { businessId });
  return mapDesign(data);
}

export async function uploadProductionFeedbackImage(id: string, file: File): Promise<ProductionDesignDoc> {
  const form = new FormData();
  form.append('file', file, file.name || 'feedback-image');
  const data = await apiPost<Record<string, any>>(`/production/${id}/feedback-image`, form);
  return mapDesign(data);
}

export async function deleteProductionDesign(id: string): Promise<void> {
  await apiDelete(`/production/${id}`);
}

export async function deleteProductionCampaign(businessId: string, campaign: string): Promise<number> {
  const query = new URLSearchParams({ businessId, campaign });
  const data = await apiDelete<{ deletedCount: number }>(`/production/campaign?${query.toString()}`);
  return data.deletedCount;
}

export async function renameProductionCampaign(businessId: string, campaign: string, name: string): Promise<number> {
  const query = new URLSearchParams({ businessId, campaign });
  const data = await apiPatch<{ updatedCount: number }>(`/production/campaign?${query.toString()}`, { name });
  return data.updatedCount;
}

export async function archiveProductionCampaign(
  businessId: string,
  campaign: string,
  isArchived: boolean,
): Promise<number> {
  const query = new URLSearchParams({ businessId, campaign });
  const data = await apiPatch<{ updatedCount: number }>(`/production/campaign/archive?${query.toString()}`, {
    isArchived,
  });
  return data.updatedCount;
}

export async function archiveProductionDesign(
  id: string,
  isArchived: boolean,
): Promise<ProductionDesignDoc> {
  const data = await apiPatch<Record<string, any>>(`/production/${id}/archive`, { isArchived });
  return mapDesign(data);
}

export async function transitionProductionDesign(
  id: string,
  status: ProductionStatus,
  extra?: { contentTitle?: string; contentBody?: string },
): Promise<ProductionDesignDoc> {
  const data = await apiPost<Record<string, any>>(`/production/${id}/transition`, { status, ...extra });
  return mapDesign(data);
}

export async function approveProductionDesign(id: string, feedback?: string): Promise<ProductionDesignDoc> {
  const data = await apiPost<Record<string, any>>(`/production/${id}/approve`, { feedback: feedback ?? '' });
  return mapDesign(data);
}

export async function requestProductionChanges(id: string, feedback: string): Promise<ProductionDesignDoc> {
  const data = await apiPost<Record<string, any>>(`/production/${id}/request-changes`, { feedback });
  return mapDesign(data);
}

export async function uploadProductionFinal(id: string, file: File): Promise<ProductionDesignDoc> {
  const form = new FormData();
  form.append('file', file, file.name || 'final-file');
  const data = await apiPost<Record<string, any>>(`/production/${id}/upload-final`, form);
  return mapDesign(data);
}
