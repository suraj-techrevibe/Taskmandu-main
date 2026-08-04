import { apiDelete, apiGet, apiPatch, apiPost, unwrapItems } from './http';
import type { JobApplication, UpcomingInterview } from '../types';

export interface JobApplicationDoc extends Omit<JobApplication, 'id'> {
  _id: string;
  resumeUrl?: string | null;
}

export interface UpcomingInterviewDoc extends Omit<UpcomingInterview, 'id'> {
  _id: string;
  meetingLink?: string | null;
}

function mapApplication(doc: JobApplicationDoc): JobApplication {
  const { _id, resumeUrl, ...rest } = doc;
  return { ...rest, id: _id, resumeUrl: resumeUrl ?? undefined };
}

function mapInterview(doc: UpcomingInterviewDoc): UpcomingInterview {
  const { _id, meetingLink, ...rest } = doc;
  return { ...rest, id: _id, meetingLink: meetingLink ?? undefined };
}

// ---------- Job Applications ----------

export async function listApplications(limit = 100): Promise<JobApplication[]> {
  const res = await apiGet<{ items: JobApplicationDoc[] }>(`/recruitment?limit=${limit}`);
  return unwrapItems(res).map(mapApplication);
}

export async function createApplication(input: Omit<JobApplication, 'id'>): Promise<JobApplication> {
  const res = await apiPost<JobApplicationDoc>('/recruitment', input);
  return mapApplication(res);
}

export async function updateApplication(
  id: string,
  patch: Partial<Omit<JobApplication, 'id'>>,
): Promise<JobApplication> {
  const res = await apiPatch<JobApplicationDoc>(`/recruitment/${id}`, patch);
  return mapApplication(res);
}

export async function deleteApplication(id: string): Promise<void> {
  await apiDelete<void>(`/recruitment/${id}`);
}

// ---------- Upcoming Interviews ----------

export async function listInterviews(limit = 100): Promise<UpcomingInterview[]> {
  const res = await apiGet<{ items: UpcomingInterviewDoc[] }>(`/recruitment/interviews?limit=${limit}`);
  return unwrapItems(res).map(mapInterview);
}

export async function createInterview(input: Omit<UpcomingInterview, 'id'>): Promise<UpcomingInterview> {
  const res = await apiPost<UpcomingInterviewDoc>('/recruitment/interviews', input);
  return mapInterview(res);
}

export async function updateInterview(
  id: string,
  patch: Partial<Omit<UpcomingInterview, 'id'>>,
): Promise<UpcomingInterview> {
  const res = await apiPatch<UpcomingInterviewDoc>(`/recruitment/interviews/${id}`, patch);
  return mapInterview(res);
}

export async function deleteInterview(id: string): Promise<void> {
  await apiDelete<void>(`/recruitment/interviews/${id}`);
}
