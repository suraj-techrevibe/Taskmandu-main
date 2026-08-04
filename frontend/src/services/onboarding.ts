import { apiGet, apiPatch, apiPost, unwrapItems } from './http';
import type { Employee, OnboardingProfile } from '../types';
import type { EmployeeDoc } from './employee';

export interface OnboardingDoc extends Omit<OnboardingProfile, 'id'> {
  _id: string;
}

export type CreateOnboardingInput = Omit<OnboardingProfile, 'id' | 'currentStep' | 'isCompleted'>;

function mapOnboarding(doc: OnboardingDoc): OnboardingProfile {
  const { _id, ...rest } = doc;
  return { ...rest, id: _id };
}

export async function listOnboardings(limit = 100): Promise<OnboardingProfile[]> {
  const res = await apiGet<{ items: OnboardingDoc[] }>(`/onboarding?limit=${limit}`);
  return unwrapItems(res).map(mapOnboarding);
}

export async function createOnboarding(input: CreateOnboardingInput): Promise<OnboardingProfile> {
  const res = await apiPost<OnboardingDoc>('/onboarding', input);
  return mapOnboarding(res);
}

export async function updateOnboarding(
  id: string,
  patch: Partial<OnboardingProfile>,
): Promise<OnboardingProfile> {
  const res = await apiPatch<OnboardingDoc>(`/onboarding/${id}`, patch);
  return mapOnboarding(res);
}

export async function activateOnboarding(id: string): Promise<{ employee: Employee }> {
  const res = await apiPost<{ employee: EmployeeDoc }>(`/onboarding/${id}/activate`);
  return { employee: { ...res.employee, id: res.employee._id } };
}
