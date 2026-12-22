import { apiDelete, apiGet, apiPatch, apiPost, type PaginationMeta } from './http';
import type {
  InventoryItem,
  InventoryStats,
  SubscriptionItem,
  SubscriptionStats,
} from '../types';

export interface InventoryQueryParams {
  search?: string;
  category?: string;
  condition?: string;
  availability?: string;
  lowStockOnly?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface InventoryListResponse {
  items: InventoryItem[];
  pagination: PaginationMeta;
}

export async function getInventory(params?: InventoryQueryParams): Promise<InventoryListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.category && params.category !== 'ALL') searchParams.set('category', params.category);
  if (params?.condition && params.condition !== 'ALL') searchParams.set('condition', params.condition);
  if (params?.availability && params.availability !== 'ALL') searchParams.set('availability', params.availability);
  if (params?.lowStockOnly) searchParams.set('lowStockOnly', 'true');
  if (params?.sortBy) searchParams.set('sortBy', params.sortBy);
  if (params?.sortOrder) searchParams.set('sortOrder', params.sortOrder);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));

  const query = searchParams.toString();
  const url = query ? `/inventory?${query}` : '/inventory';
  return apiGet<InventoryListResponse>(url);
}

export async function getInventoryStats(): Promise<InventoryStats> {
  const res = await apiGet<{ stats: InventoryStats }>('/inventory/stats');
  return res.stats;
}

export async function getInventoryItem(id: string): Promise<InventoryItem> {
  const res = await apiGet<{ item: InventoryItem }>(`/inventory/${id}`);
  return res.item;
}

export async function createInventoryItem(data: Partial<InventoryItem>): Promise<InventoryItem> {
  const res = await apiPost<{ item: InventoryItem }>('/inventory', data);
  return res.item;
}

export async function updateInventoryItem(id: string, data: Partial<InventoryItem>): Promise<InventoryItem> {
  const res = await apiPatch<{ item: InventoryItem }>(`/inventory/${id}`, data);
  return res.item;
}

export async function adjustStock(
  id: string,
  payload: { delta?: number; quantity?: number; notes?: string },
): Promise<InventoryItem> {
  const res = await apiPatch<{ item: InventoryItem }>(`/inventory/${id}/stock`, payload);
  return res.item;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  await apiDelete(`/inventory/${id}`);
}

export interface SubscriptionQueryParams {
  search?: string;
  category?: string;
  billingCycle?: string;
  status?: string;
  alertFilter?: 'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface SubscriptionListResponse {
  items: SubscriptionItem[];
  pagination: PaginationMeta;
}

export async function getSubscriptions(
  params?: SubscriptionQueryParams,
): Promise<SubscriptionListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.category && params.category !== 'ALL') searchParams.set('category', params.category);
  if (params?.billingCycle && params.billingCycle !== 'ALL') {
    searchParams.set('billingCycle', params.billingCycle);
  }
  if (params?.status && params.status !== 'ALL') searchParams.set('status', params.status);
  if (params?.alertFilter && params.alertFilter !== 'ALL') {
    searchParams.set('alertFilter', params.alertFilter);
  }
  if (params?.sortBy) searchParams.set('sortBy', params.sortBy);
  if (params?.sortOrder) searchParams.set('sortOrder', params.sortOrder);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));

  const query = searchParams.toString();
  const url = query ? `/inventory/subscriptions?${query}` : '/inventory/subscriptions';
  return apiGet<SubscriptionListResponse>(url);
}

export async function getSubscriptionStats(): Promise<SubscriptionStats> {
  const res = await apiGet<{ stats: SubscriptionStats }>('/inventory/subscriptions/stats');
  return res.stats;
}

export async function createSubscription(
  data: Partial<SubscriptionItem>,
): Promise<SubscriptionItem> {
  const res = await apiPost<{ subscription: SubscriptionItem }>('/inventory/subscriptions', data);
  return res.subscription;
}

export async function updateSubscription(
  id: string,
  data: Partial<SubscriptionItem>,
): Promise<SubscriptionItem> {
  const res = await apiPatch<{ subscription: SubscriptionItem }>(
    `/inventory/subscriptions/${id}`,
    data,
  );
  return res.subscription;
}

export async function deleteSubscription(id: string): Promise<void> {
  await apiDelete(`/inventory/subscriptions/${id}`);
}
