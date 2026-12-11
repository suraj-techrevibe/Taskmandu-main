import { apiGet, apiList, apiPatch, apiPost, unwrapItems } from './http';
import type { PaginatedResponse } from './http';
import type { LeaveRequest } from '../types';

export type LeaveStatus = LeaveRequest['status'];
export type LeaveType = LeaveRequest['leaveType'];

export interface LeaveBalance {
  employeeId: string;
  annualLeave: number;
  sickLeave: number;
  casualLeave: number;
  usedAnnualLeave: number;
  usedSickLeave: number;
  usedCasualLeave: number;
  remainingAnnualLeave: number;
  remainingSickLeave: number;
  remainingCasualLeave: number;
}

export interface LeavePolicy {
  annualLeave: number;
  sickLeave: number;
  casualLeave: number;
  updatedAt?: string;
}

export interface CreateLeaveInput {
  employeeId?: string;
  startDate: string;
  endDate: string;
  leaveType: LeaveType;
  reason?: string;
}

export interface LeaveDoc {
  _id: string;
  employeeId: string;
  employeeName: string;
  startDate: string;
  endDate: string;
  leaveType: LeaveType;
  reason: string;
  status: LeaveStatus;
  stage?: 'STAGE_1_MANAGER' | 'STAGE_2_HR' | 'COMPLETED';
  reportingManagerId?: string | null;
  managerApproval?: {
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED';
    actionedAt?: string | null;
    actionedById?: string | null;
    actionedByName?: string | null;
    notes?: string;
  };
  hrApproval?: {
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    actionedAt?: string | null;
    actionedById?: string | null;
    actionedByName?: string | null;
    notes?: string;
  };
  actionedAt?: string | null;
  actionedById?: string | null;
  managerNotes?: string;
  requestedDays?: number;
  netDeductibleDays?: number;
  excludedDays?: Array<{ adDate: string; reason: 'WEEKLY_OFF' | 'HOLIDAY'; holidayId?: string }>;
  correctionStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  correctionReason?: string;
  correctionRequestedAt?: string;
  correctionNotes?: string;
  createdAt?: string;
}

function mapLeave(doc: LeaveDoc): LeaveRequest {
  return {
    id: doc._id,
    employeeId: doc.employeeId,
    employeeName: doc.employeeName,
    startDate: doc.startDate,
    endDate: doc.endDate,
    leaveType: doc.leaveType,
    reason: doc.reason,
    status: doc.status,
    stage: doc.stage,
    reportingManagerId: doc.reportingManagerId,
    managerApproval: doc.managerApproval,
    hrApproval: doc.hrApproval,
    createdAt: doc.createdAt ?? new Date().toISOString(),
    actionedAt: doc.actionedAt ?? undefined,
    managerNotes: doc.managerNotes,
    requestedDays: doc.requestedDays,
    netDeductibleDays: doc.netDeductibleDays,
    excludedDays: Array.isArray(doc.excludedDays) ? doc.excludedDays : [],
    correctionStatus: doc.correctionStatus,
    correctionReason: doc.correctionReason,
    correctionRequestedAt: doc.correctionRequestedAt,
    correctionNotes: doc.correctionNotes,
  };
}

export async function createLeave(input: CreateLeaveInput): Promise<LeaveRequest> {
  const res = await apiPost<LeaveDoc>('/leaves', input);
  return mapLeave(res);
}

export async function getMyLeaves(
  params: { status?: string; limit?: number } = {},
): Promise<LeaveRequest[]> {
  const query = new URLSearchParams();
  query.set('limit', String(params.limit ?? 50));
  if (params.status) query.set('status', params.status);
  const res = await apiGet<LeaveDoc[]>(`/leaves/my?${query.toString()}`);
  return res.map(mapLeave);
}

export async function getLeaveBalance(employeeId: string): Promise<LeaveBalance> {
  return apiGet<LeaveBalance>(`/leaves/balances/${employeeId}`);
}

export async function updateLeaveBalance(employeeId: string, patch: Partial<Omit<LeaveBalance, 'employeeId'>>): Promise<LeaveBalance> {
  return apiPatch<LeaveBalance>(`/leaves/balances/${employeeId}`, patch);
}

export async function getLeavePolicy(): Promise<LeavePolicy> {
  return apiGet<LeavePolicy>('/leaves/policy');
}

export async function updateLeavePolicy(input: LeavePolicy & { applyToExisting?: boolean }): Promise<LeavePolicy> {
  return apiPatch<LeavePolicy>('/leaves/policy', input);
}

export async function listLeaves(
  params: { limit?: number; status?: string; employeeId?: string } = {},
): Promise<LeaveRequest[]> {
  const query = new URLSearchParams();
  query.set('limit', String(params.limit ?? 100));
  if (params.status) query.set('status', params.status);
  if (params.employeeId) query.set('employeeId', params.employeeId);
  const res = await apiGet<{ items: LeaveDoc[] }>(`/leaves?${query.toString()}`);
  return unwrapItems(res).map(mapLeave);
}

export async function actionLeave(
  id: string,
  status: 'Approved' | 'Rejected',
  notes = '',
): Promise<LeaveRequest> {
  const res = await apiPatch<LeaveDoc>(`/leaves/${id}/action`, { status, notes });
  return mapLeave(res);
}

export async function requestLeaveCorrection(id: string, reason: string): Promise<LeaveRequest> {
  const res = await apiPost<LeaveDoc>(`/leaves/${id}/correction-request`, { reason });
  return mapLeave(res);
}

export async function actionLeaveCorrection(id: string, decision: 'Approved' | 'Rejected', notes = ''): Promise<LeaveRequest> {
  const res = await apiPatch<LeaveDoc>(`/leaves/${id}/correction-action`, { decision, notes });
  return mapLeave(res);
}

export interface ListLeavePageParams {
  page?: number;
  limit?: number;
  status?: string;
  leaveType?: string;
  employeeId?: string;
  from?: string;
  to?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export async function listLeavePage(
  params: ListLeavePageParams = {},
): Promise<PaginatedResponse<LeaveRequest>> {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 10));
  query.set('sortBy', params.sortBy ?? 'createdAt');
  query.set('sortOrder', params.sortOrder ?? 'desc');
  if (params.status) query.set('status', params.status);
  if (params.leaveType) query.set('leaveType', params.leaveType);
  if (params.employeeId) query.set('employeeId', params.employeeId);
  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  const res = await apiList<LeaveDoc>(`/leaves?${query.toString()}`);
  return { items: res.items.map(mapLeave), pagination: res.pagination };
}
