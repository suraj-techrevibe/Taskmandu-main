import type { FilterQuery } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { Project, type Project as ProjectDoc } from './project.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import { UPLOAD_ROOT } from '../../middlewares/upload';
import type { Lean } from '../../types/lean';

function removeUploadedFile(relativePath?: string): void {
  if (!relativePath) return;
  const absolute = path.resolve(UPLOAD_ROOT, relativePath);
  if (absolute.startsWith(UPLOAD_ROOT)) {
    fs.unlink(absolute, () => undefined);
  }
}

export interface ListProjectsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  search?: string;
  status?: string;
}

function buildFilter(options: ListProjectsOptions): FilterQuery<ProjectDoc> {
  const filter: FilterQuery<ProjectDoc> = {};
  if (options.search) {
    filter.$text = { $search: options.search };
  }
  if (options.status) {
    filter.status = options.status;
  }
  return filter;
}

export async function listProjects(
  options: ListProjectsOptions,
): Promise<PaginatedResult<Lean<Project>>> {
  const filter = buildFilter(options);
  const sort: Record<string, 1 | -1> = { [options.sortBy]: options.sortOrder };

  const [items, totalItems] = await Promise.all([
    Project.find(filter)
      .sort(sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getProjectById(id: string): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function createProject(data: Record<string, unknown>): Promise<Lean<Project>> {
  const project = await Project.create(data);
  return project.toObject();
}

export async function updateProject(id: string, data: Record<string, unknown>): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  const result = await Project.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Project not found');
  }
  const dir = path.resolve(UPLOAD_ROOT, 'projects', id);
  if (dir.startsWith(UPLOAD_ROOT)) {
    fs.rm(dir, { recursive: true, force: true }, () => undefined);
  }
}

export async function addDocument(id: string, data: Record<string, unknown>): Promise<Lean<Project>> {
  try {
    const project = await Project.findByIdAndUpdate(
      id,
      { $push: { documents: data } },
      { new: true, runValidators: true },
    ).lean();
    if (!project) {
      throw ApiError.notFound('Project not found');
    }
    return project;
  } catch (err) {
    removeUploadedFile(typeof data.filePath === 'string' ? data.filePath : undefined);
    throw err;
  }
}

export async function deleteDocument(id: string, docId: string): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const target = project.documents?.find((doc) => doc._id.toString() === docId);
  const updated = await Project.findByIdAndUpdate(
    id,
    { $pull: { documents: { _id: docId } } },
    { new: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project not found');
  }
  if (target?.filePath) {
    removeUploadedFile(target.filePath);
  }
  return updated;
}

export async function updateDocument(
  id: string,
  docId: string,
  data: Record<string, unknown>,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const target = project.documents.find((d) => d._id.toString() === docId);
  if (!target) {
    throw ApiError.notFound('Document not found');
  }
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'documents._id': docId },
    { $set: { 'documents.$': { ...target, ...data } } },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project or document not found');
  }
  return updated;
}

export async function addVariable(id: string, data: Record<string, unknown>): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(
    id,
    { $push: { sharedVariables: data } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function updateVariable(
  id: string,
  varId: string,
  data: Record<string, unknown>,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const target = project.sharedVariables.find((v) => v._id.toString() === varId);
  if (!target) {
    throw ApiError.notFound('Variable not found');
  }
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'sharedVariables._id': varId },
    { $set: { 'sharedVariables.$': { ...target, ...data } } },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project or variable not found');
  }
  return updated;
}

export async function deleteVariable(id: string, varId: string): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(
    id,
    { $pull: { sharedVariables: { _id: varId } } },
    { new: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function addTask(id: string, data: Record<string, unknown>): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(
    id,
    { $push: { tasks: data } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function updateTask(
  id: string,
  taskId: string,
  data: Record<string, unknown>,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const target = project.tasks.find((t) => t._id.toString() === taskId);
  if (!target) {
    throw ApiError.notFound('Task not found');
  }
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $set: { 'tasks.$': { ...target, ...data } } },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project or task not found');
  }
  return updated;
}

export async function deleteTask(id: string, taskId: string): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(
    id,
    { $pull: { tasks: { _id: taskId } } },
    { new: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function addComment(
  id: string,
  taskId: string,
  text: string,
  actor: { id: string; name: string; role: string },
): Promise<Lean<Project>> {
  const comment = {
    authorId: actor.id,
    authorName: actor.name,
    authorRole: actor.role,
    text,
  };
  const project = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $push: { 'tasks.$.comments': comment } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project or task not found');
  }
  return project;
}

export function buildListOptions(query: Record<string, unknown>): ListProjectsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    search: query.search as string | undefined,
    status: query.status as string | undefined,
  };
}
