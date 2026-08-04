import { apiGet, apiPatch, apiPost, unwrapItems } from './http';
import type { Employee, OffboardingProfile } from '../types';
import type { EmployeeDoc } from './employee';

export interface OffboardingDoc extends Omit<OffboardingProfile, 'id'> {
  _id: string;
}

export type CreateOffboardingInput = Omit<OffboardingProfile, 'id' | 'currentStep' | 'isCompleted'>;

function mapOffboarding(doc: OffboardingDoc): OffboardingProfile {
  const { _id, ...rest } = doc;
  return { ...rest, id: _id };
}

export async function listOffboardings(limit = 100): Promise<OffboardingProfile[]> {
  const res = await apiGet<{ items: OffboardingDoc[] }>(`/offboarding?limit=${limit}`);
  return unwrapItems(res).map(mapOffboarding);
}

export async function createOffboarding(input: CreateOffboardingInput): Promise<OffboardingProfile> {
  const res = await apiPost<OffboardingDoc>('/offboarding', input);
  return mapOffboarding(res);
}

export async function updateOffboarding(
  id: string,
  patch: Partial<OffboardingProfile>,
): Promise<OffboardingProfile> {
  const res = await apiPatch<OffboardingDoc>(`/offboarding/${id}`, patch);
  return mapOffboarding(res);
}

export async function archiveOffboarding(id: string): Promise<{ employee: Employee }> {
  const res = await apiPost<{ employee: EmployeeDoc }>(`/offboarding/${id}/archive`);
  return { employee: { ...res.employee, id: res.employee._id } };
}
