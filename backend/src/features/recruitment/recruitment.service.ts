import type { FilterQuery } from 'mongoose';
import {
  JobApplication,
  UpcomingInterview,
  type JobApplication as ApplicationDoc,
  type UpcomingInterview as InterviewDoc,
} from './recruitment.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';

// ---------- Job Applications ----------

export interface ListApplicationsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  search?: string;
  stage?: string;
  roleApplied?: string;
  source?: string;
}

function buildApplicationFilter(options: ListApplicationsOptions): FilterQuery<ApplicationDoc> {
  const filter: FilterQuery<ApplicationDoc> = {};

  if (options.search) {
    filter.$text = { $search: options.search };
  }
  if (options.stage) {
    filter.stage = options.stage;
  }
  if (options.roleApplied) {
    filter.roleApplied = options.roleApplied;
  }
  if (options.source) {
    filter.source = options.source;
  }

  return filter;
}

export async function listApplications(
  options: ListApplicationsOptions,
): Promise<PaginatedResult<Lean<JobApplication>>> {
  const filter = buildApplicationFilter(options);

  const [items, totalItems] = await Promise.all([
    JobApplication.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    JobApplication.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getApplicationById(id: string): Promise<Lean<JobApplication>> {
  const application = await JobApplication.findById(id).lean();
  if (!application) {
    throw ApiError.notFound('Job application not found');
  }
  return application;
}

export async function createApplication(
  data: Record<string, unknown>,
): Promise<Lean<JobApplication>> {
  const application = await JobApplication.create(data);
  return application.toObject();
}

export async function updateApplication(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<JobApplication>> {
  const application = await JobApplication.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!application) {
    throw ApiError.notFound('Job application not found');
  }
  return application;
}

export async function updateApplicationStage(
  id: string,
  stage: string,
): Promise<Lean<JobApplication>> {
  return updateApplication(id, { stage });
}

export async function deleteApplication(id: string): Promise<void> {
  const result = await JobApplication.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Job application not found');
  }
  await UpcomingInterview.deleteMany({ applicationId: id });
}

// ---------- Upcoming Interviews ----------

export interface ListInterviewsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  status?: string;
  from?: string;
  to?: string;
  applicationId?: string;
  search?: string;
}

function buildInterviewFilter(options: ListInterviewsOptions): FilterQuery<InterviewDoc> {
  const filter: FilterQuery<InterviewDoc> = {};

  if (options.search) {
    filter.$or = [
      { candidateName: { $regex: new RegExp(options.search, 'i') } },
      { roleApplied: { $regex: new RegExp(options.search, 'i') } },
      { interviewers: { $regex: new RegExp(options.search, 'i') } },
    ];
  }
  if (options.status) {
    filter.status = options.status;
  }
  if (options.applicationId) {
    filter.applicationId = options.applicationId;
  }
  if (options.from || options.to) {
    filter.interviewDate = {};
    if (options.from) filter.interviewDate.$gte = options.from;
    if (options.to) filter.interviewDate.$lte = options.to;
  }

  return filter;
}

export async function listInterviews(
  options: ListInterviewsOptions,
): Promise<PaginatedResult<Lean<UpcomingInterview>>> {
  const filter = buildInterviewFilter(options);

  const [items, totalItems] = await Promise.all([
    UpcomingInterview.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    UpcomingInterview.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getInterviewById(id: string): Promise<Lean<UpcomingInterview>> {
  const interview = await UpcomingInterview.findById(id).lean();
  if (!interview) {
    throw ApiError.notFound('Interview not found');
  }
  return interview;
}

export async function createInterview(
  data: Record<string, unknown>,
): Promise<Lean<UpcomingInterview>> {
  const applicationId = data.applicationId as string;
  const application = await JobApplication.findById(applicationId);
  if (!application) {
    throw ApiError.badRequest('Referenced job application does not exist');
  }

  const interview = await UpcomingInterview.create(data);
  return interview.toObject();
}

export async function updateInterview(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<UpcomingInterview>> {
  const interview = await UpcomingInterview.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!interview) {
    throw ApiError.notFound('Interview not found');
  }
  return interview;
}

export async function deleteInterview(id: string): Promise<void> {
  const result = await UpcomingInterview.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Interview not found');
  }
}

export function buildApplicationListOptions(query: Record<string, unknown>): ListApplicationsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    search: query.search as string | undefined,
    stage: query.stage as string | undefined,
    roleApplied: query.roleApplied as string | undefined,
    source: query.source as string | undefined,
  };
}

export function buildInterviewListOptions(query: Record<string, unknown>): ListInterviewsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    search: query.search as string | undefined,
    status: query.status as string | undefined,
    from: query.from as string | undefined,
    to: query.to as string | undefined,
    applicationId: query.applicationId as string | undefined,
  };
}
