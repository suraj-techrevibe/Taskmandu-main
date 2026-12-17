import type { FilterQuery } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { Project, type Project as ProjectDoc } from './project.model';
import { User } from '../auth/auth.model';
import { Employee } from '../employee/employee.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import { UPLOAD_ROOT } from '../../middlewares/upload';
import { addEmailJob } from '../../services/queue-manager';
import { dispatchNotification } from '../../services/notification-dispatch.service';
import {
  resolveRecipientById,
  resolveUsersByEmployeeIds,
} from '../../services/recipient-resolver.service';
import { env } from '../../config/env';
import logger from '../../config/logger';
import type { Lean } from '../../types/lean';

function removeUploadedFile(relativePath?: string): void {
  if (!relativePath) return;
  const absolute = path.resolve(UPLOAD_ROOT, relativePath);
  if (absolute.startsWith(UPLOAD_ROOT)) {
    fs.unlink(absolute, () => undefined);
  }
}

async function removeTaskAttachmentFile(relativePath: string, expectedPrefix: string): Promise<void> {
  if (!relativePath.startsWith(expectedPrefix)) return;
  const filename = relativePath.slice(expectedPrefix.length);
  if (!filename || filename.includes('/') || filename.includes('\\')) {
    throw ApiError.badRequest('Invalid task image path');
  }
  const absolute = path.resolve(UPLOAD_ROOT, relativePath);
  if (!absolute.startsWith(`${UPLOAD_ROOT}${path.sep}`)) {
    throw ApiError.badRequest('Invalid task image path');
  }
  try {
    await fs.promises.unlink(absolute);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    logger.error({ err: error, path: relativePath }, 'Could not delete uploaded task image');
    throw ApiError.internal('Could not delete uploaded task image');
  }
}

async function notifyAssignee(
  project: { _id: unknown; name: string },
  task: { _id: unknown; title: string },
  assigneeIds: unknown,
  assignedByName?: string,
): Promise<void> {
  const ids = Array.isArray(assigneeIds) ? assigneeIds : typeof assigneeIds === 'string' ? [assigneeIds] : [];
  for (const assigneeId of ids) {
    if (!assigneeId || typeof assigneeId !== 'string') continue;
    try {
      const assignee = await Employee.findById(assigneeId)
        .select('firstName lastName email')
        .lean();
      if (!assignee?.email) continue;

      const emails: string[] = [assignee.email];
      const user = await User.findOne({ email: assignee.email.trim().toLowerCase() })
        .select('email')
        .lean();
      if (user?.email) {
        emails.push(user.email);
      }
      const uniqueEmails = [...new Set(emails.map((e) => e.trim().toLowerCase()))];

      const taskLink = `${env.FRONTEND_URL}/projects/${String(project._id)}/tasks/${String(task._id)}`;
      for (const email of uniqueEmails) {
        await addEmailJob({
          kind: 'task-assignment',
          to: email,
          name: `${assignee.firstName} ${assignee.lastName}`,
          taskTitle: task.title || 'Untitled task',
          projectName: project.name,
          taskLink,
          assignedByName,
        });
      }
    } catch (err) {
      logger.warn({ err }, 'Failed to enqueue task assignment email');
    }
  }
}

function projectTaskLink(projectId: unknown, taskId: unknown): string {
  return `${env.FRONTEND_URL}/projects/${String(projectId)}/tasks/${String(taskId)}`;
}

/**
 * In-app notification for newly assigned project tasks. The assignment email
 * itself is enqueued separately by notifyAssignee (template email).
 */
async function dispatchTaskAssignedInApp(
  project: { _id: unknown; name: string },
  task: { _id: unknown; title: string },
  assigneeIds: unknown,
  assignedByName?: string,
): Promise<void> {
  try {
    const taskLink = projectTaskLink(project._id, task._id);
    const recipients = await resolveUsersByEmployeeIds(assigneeIds);
    for (const recipient of recipients) {
      await dispatchNotification({
        title: 'New task assigned',
        message: `${assignedByName || 'A team member'} assigned you the task "${task.title}" in project "${project.name}".`,
        type: 'task',
        recipientId: recipient.userId,
        link: taskLink,
        sendEmail: false,
        emailData: { email: recipient.email, name: recipient.name },
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to dispatch task assignment notification');
  }
}

/**
 * Notify the project creator (in-app only) when a task's status changes.
 */
async function dispatchTaskStatusChange(
  project: { _id: unknown; createdBy?: unknown },
  task: { _id: unknown; title: string; status?: string },
  newStatus: string,
  actor: { id: string; name: string },
): Promise<void> {
  try {
    const createdBy = project.createdBy ? String(project.createdBy) : '';
    if (!createdBy || createdBy === actor.id) return;

    const creator = await resolveRecipientById(createdBy);
    if (!creator || creator.userId === actor.id) return;

    await dispatchNotification({
      title: 'Task status updated',
      message: `"${task.title}" moved from ${task.status ?? 'Assigned'} to ${newStatus} by ${actor.name}.`,
      type: 'task',
      recipientId: creator.userId,
      link: projectTaskLink(project._id, task._id),
      sendEmail: false,
      emailData: { email: creator.email, name: creator.name },
    });
  } catch (err) {
    logger.warn({ err }, 'Failed to dispatch task status notification');
  }
}

function resolveUserProjectIds(userId: string): string[] {
  return [userId];
}

async function ensureAssigneeIsMember(
  projectId: string,
  assignedToIds: unknown,
): Promise<void> {
  const ids = Array.isArray(assignedToIds) ? assignedToIds : typeof assignedToIds === 'string' ? [assignedToIds] : [];
  for (const assigneeId of ids) {
    if (!assigneeId || typeof assigneeId !== 'string' || assigneeId === '') continue;
    try {
      const employee = await Employee.findById(assigneeId).select('email').lean();
      if (!employee?.email) continue;
      const user = await User.findOne({ email: employee.email.toLowerCase() }).lean();
      if (!user) continue;
      const project = await Project.findById(projectId).lean();
      if (!project) continue;
      const isAlreadyMember = project.members?.some(
        (m: any) => m.userId && m.userId.toString() === user._id.toString(),
      );
      if (isAlreadyMember) continue;
      await Project.findByIdAndUpdate(projectId, {
        $push: {
          members: {
            userId: user._id,
            role: 'member',
            joinedAt: new Date(),
          },
        },
      });
    } catch (err) {
      logger.warn({ err }, 'Failed to auto-add task assignee as project member');
    }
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

function buildFilter(options: ListProjectsOptions, userIds?: string[]): FilterQuery<ProjectDoc> {
  const filter: FilterQuery<ProjectDoc> = {};
  if (options.search) {
    filter.$text = { $search: options.search };
  }
  if (options.status) {
    filter.status = options.status;
  }
  if (userIds && userIds.length > 0) {
    filter.$or = [
      { createdBy: { $in: userIds } },
      { 'members.userId': { $in: userIds } },
    ];
  }
  return filter;
}

export async function listProjects(
  options: ListProjectsOptions,
  userId?: string,
  _userRole?: string,
  permissions?: string[],
): Promise<PaginatedResult<Lean<Project>>> {
  const userIds =
    userId && !permissions?.includes('projects:manage') ? resolveUserProjectIds(userId) : undefined;
  const filter = buildFilter(options, userIds);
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

export async function getProjectById(
  id: string,
  userId?: string,
  userRole?: string,
  permissions?: string[],
  assignedToId?: string,
  employeeId?: string | null,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  if (userId && !permissions?.includes('projects:manage')) {
    const userIds = resolveUserProjectIds(userId);
    const isMember =
      userIds.includes(project.createdBy?.toString() ?? '') ||
      project.members?.some((m: any) => m.userId && userIds.includes(m.userId.toString()));
    if (!isMember) {
      throw ApiError.forbidden('You do not have access to this project');
    }
  }
  const canViewAllTasks = canViewAllProjectTasks(userRole, permissions);
  const requestedAssigneeIds = assignedToId?.split(',').map((value) => value.trim()).filter(Boolean) ?? [];

  // When no assignee filter is requested (e.g. "My tasks only" is OFF), return all project tasks
  if (requestedAssigneeIds.length === 0) {
    return project;
  }

  const assigneeIds = canViewAllTasks
    ? requestedAssigneeIds
    : requestedAssigneeIds.filter((value) => [userId, employeeId].filter(Boolean).includes(value));

  if (assigneeIds.length === 0) {
    return {
      ...project,
      tasks: [],
    } as unknown as Lean<Project>;
  }

  return {
    ...project,
    tasks: project.tasks.filter((task: any) => {
      const taskAssignees = Array.isArray(task.assignedToId) ? task.assignedToId : [task.assignedToId];
      return taskAssignees.some((id: unknown) => assigneeIds.includes(String(id)));
    }),
  } as unknown as Lean<Project>;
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
  if (data.status === 'Completed' || data.status === 'Awaiting Review') {
    throw ApiError.badRequest('New tasks must start in an actionable status');
  }
  const createdAt = new Date().toISOString();
  const project = await Project.findByIdAndUpdate(
    id,
    { $push: { tasks: { ...data, createdAt } } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const created = project.tasks[project.tasks.length - 1];
  void notifyAssignee(project, created, data.assignedToId, data.assignedByName as string | undefined);
  void dispatchTaskAssignedInApp(project, created, data.assignedToId, data.assignedByName as string | undefined);
  void ensureAssigneeIsMember(id, data.assignedToId);
  return project;
}

export async function updateTask(
  id: string,
  taskId: string,
  data: Record<string, unknown>,
  actor?: { id: string; name: string; role?: string; permissions?: string[] },
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const target = project.tasks.find((t) => t._id.toString() === taskId);
  if (!target) {
    throw ApiError.notFound('Task not found');
  }
  const nextData = { ...data };
  if (typeof nextData.status === 'string' && nextData.status !== target.status) {
    if (target.status === 'Awaiting Review' || target.reviewStatus === 'PENDING') {
      throw ApiError.conflict('Task status cannot change while review is pending');
    }
    if (nextData.status === 'Completed') {
      throw ApiError.forbidden('A task becomes completed only after an Admin or Super Admin passes QA');
    }
    if (nextData.status === 'Awaiting Review') {
      throw ApiError.conflict('Use Submit for review to move a task to Awaiting Review');
    }
    if (target.status === 'Completed') {
      throw ApiError.conflict('Completed tasks cannot be reopened by a status update');
    }
  }
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $set: { 'tasks.$': { ...target, ...nextData } } },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project or task not found');
  }
  const newAssigneeIds = nextData.assignedToId as string[] | undefined;
  if (Array.isArray(newAssigneeIds)) {
    const oldIds = Array.isArray(target.assignedToId) ? target.assignedToId : [];
    const addedIds = newAssigneeIds.filter((id) => !oldIds.includes(id));
    if (addedIds.length) {
      void notifyAssignee(updated, target, addedIds, nextData.assignedByName as string | undefined);
      void dispatchTaskAssignedInApp(updated, target, addedIds, nextData.assignedByName as string | undefined);
      void ensureAssigneeIsMember(id, addedIds);
    }
  }
  if (actor && typeof nextData.status === 'string' && nextData.status !== target.status) {
    void dispatchTaskStatusChange(updated, target, nextData.status, actor);
  }
  return updated;
}

interface TaskReviewActor {
  id: string;
  name: string;
  employeeId?: string | null;
  role: string;
  permissions: string[];
}

const TASK_REVIEWER_ROLES = new Set(['Super Admin', 'Admin']);

const ALL_PROJECT_TASK_VIEWER_ROLES = new Set([
  'Super Admin', 'Admin', 'HR', 'Manager', 'Project Manager', 'PM',
  'Team Lead', 'QA', 'QA Lead', 'QA Analyst',
]);

function canViewAllProjectTasks(role = '', permissions: string[] = []): boolean {
  return ALL_PROJECT_TASK_VIEWER_ROLES.has(role)
    || permissions.includes('tasks:manage')
    || permissions.includes('projects:manage');
}

function canReviewTask(actor: TaskReviewActor, projectManager: string): boolean {
  void projectManager;
  return TASK_REVIEWER_ROLES.has(actor.role);
}

export async function submitTaskForReview(
  id: string,
  taskId: string,
  actor: TaskReviewActor,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) throw ApiError.notFound('Project not found');

  const target = project.tasks.find((task) => task._id.toString() === taskId);
  if (!target) throw ApiError.notFound('Task not found');

  const actorIds = new Set([actor.id, actor.employeeId].filter(Boolean).map(String));
  const assignees = Array.isArray(target.assignedToId) ? target.assignedToId.map(String) : [];
  if (!assignees.some((assigneeId) => actorIds.has(assigneeId)) && !canReviewTask(actor, project.manager)) {
    throw ApiError.forbidden('Only an assigned team member or authorized reviewer can submit this task for review');
  }
  if (['Awaiting Review', 'Completed', 'Cancelled'].includes(target.status)) {
    throw ApiError.conflict('This task cannot be submitted from its current status');
  }
  if (target.reviewStatus === 'PENDING') {
    throw ApiError.conflict('This task is already awaiting review');
  }

  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    {
      $set: {
        'tasks.$.status': 'Awaiting Review',
        'tasks.$.reviewStatus': 'PENDING',
        'tasks.$.completionSubmittedAt': new Date(),
        'tasks.$.completionSubmittedBy': actor.employeeId || actor.id,
        'tasks.$.reviewFeedback': '',
        'tasks.$.reviewedAt': null,
      },
      $push: {
        'tasks.$.reviewHistory': {
          action: 'SUBMITTED',
          actorId: actor.employeeId || actor.id,
          actorName: actor.name,
          createdAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) throw ApiError.notFound('Project or task not found');
  return updated;
}

export async function reviewTask(
  id: string,
  taskId: string,
  decision: 'APPROVED' | 'CHANGES_REQUESTED',
  feedback: string,
  actor: TaskReviewActor,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) throw ApiError.notFound('Project not found');
  if (!canReviewTask(actor, project.manager)) {
    throw ApiError.forbidden('Only an authorized project reviewer can review tasks');
  }
  const target = project.tasks.find((task) => task._id.toString() === taskId);
  if (!target) throw ApiError.notFound('Task not found');
  if (target.reviewStatus !== 'PENDING') {
    throw ApiError.conflict('This task has no pending review');
  }
  // Older tasks were marked Completed when submitted, before the workflow used
  // Awaiting Review. Their PENDING review state is authoritative and must stay actionable.
  if (!['Awaiting Review', 'In Review'].includes(String(target.status))
    && !(target.status === 'Completed' && target.reviewStatus === 'PENDING')) {
    throw ApiError.conflict('The task status is out of sync with its pending review');
  }

  const approved = decision === 'APPROVED';
  const normalizedFeedback = feedback.trim();
  if (!approved && !normalizedFeedback) {
    throw ApiError.badRequest('Feedback is required when returning work for changes');
  }
  const reviewedAt = new Date();
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    {
      $set: {
        'tasks.$.reviewStatus': approved ? 'APPROVED' : 'CHANGES_REQUESTED',
        'tasks.$.status': approved ? 'Completed' : 'Assigned',
        'tasks.$.reviewFeedback': normalizedFeedback,
        'tasks.$.reviewedAt': reviewedAt,
        'tasks.$.reviewedBy': actor.id,
        'tasks.$.completedAt': approved ? reviewedAt : null,
      },
      $push: {
        'tasks.$.reviewHistory': {
          action: approved ? 'QA_PASS' : 'QA_FAIL',
          actorId: actor.id,
          actorName: actor.name,
          feedback: normalizedFeedback,
          createdAt: reviewedAt,
        },
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) throw ApiError.notFound('Project or task not found');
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
  attachments: { name: string; size: string; url: string }[] = [],
): Promise<Lean<Project>> {
  const comment = {
    authorId: actor.id,
    authorName: actor.name,
    authorRole: actor.role,
    text,
    attachments,
    createdAt: new Date().toISOString(),
  };
  try {
    const project = await Project.findOneAndUpdate(
      { _id: id, 'tasks._id': taskId },
      { $push: { 'tasks.$.comments': comment } },
      { new: true, runValidators: true },
    ).lean();
    if (!project) throw ApiError.notFound('Project or task not found');
    return project;
  } catch (error) {
    attachments.forEach((attachment) => removeUploadedFile(attachment.url));
    throw error;
  }
}

export async function deleteTaskCommentAttachment(
  id: string,
  taskId: string,
  commentId: string,
  url: string,
): Promise<Lean<Project>> {
  const current = await Project.findById(id).lean();
  if (!current) throw ApiError.notFound('Project not found');
  const task = current.tasks.find((item) => item._id.toString() === taskId);
  if (!task) throw ApiError.notFound('Task not found');
  const comment = task.comments.find((item) => item._id.toString() === commentId);
  if (!comment) throw ApiError.notFound('Comment not found');
  const target = comment.attachments?.find((attachment) => attachment.url === url);
  if (!target) throw ApiError.notFound('Comment image not found');

  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId, 'tasks.comments._id': commentId },
    { $pull: { 'tasks.$[task].comments.$[comment].attachments': { url } } },
    {
      new: true,
      arrayFilters: [{ 'task._id': taskId }, { 'comment._id': commentId }],
    },
  ).lean();
  if (!updated) throw ApiError.notFound('Project, task, or comment not found');

  try {
    await removeTaskAttachmentFile(url, `projects/${id}/tasks/${taskId}/comments/`);
  } catch (error) {
    await Project.findOneAndUpdate(
      { _id: id, 'tasks._id': taskId, 'tasks.comments._id': commentId },
      { $addToSet: { 'tasks.$[task].comments.$[comment].attachments': target } },
      { new: true, arrayFilters: [{ 'task._id': taskId }, { 'comment._id': commentId }] },
    );
    throw error;
  }
  return updated;
}

export async function addTaskAttachment(
  id: string,
  taskId: string,
  attachment: { name: string; size: string; url: string },
): Promise<Lean<Project>> {
  const project = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $push: { 'tasks.$.attachments': attachment } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) throw ApiError.notFound('Project or task not found');
  return project;
}

export async function deleteTaskAttachment(
  id: string,
  taskId: string,
  url: string,
): Promise<Lean<Project>> {
  const current = await Project.findById(id).lean();
  if (!current) throw ApiError.notFound('Project not found');
  const task = current.tasks.find((item) => item._id.toString() === taskId);
  if (!task) throw ApiError.notFound('Task not found');
  const target = task.attachments?.find((attachment) => attachment.url === url);
  if (!target) throw ApiError.notFound('Task image not found');

  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $pull: { 'tasks.$.attachments': { url } } },
    { new: true },
  ).lean();
  if (!updated) throw ApiError.notFound('Project or task not found');

  try {
    await removeTaskAttachmentFile(url, `projects/${id}/tasks/${taskId}/`);
  } catch (error) {
    await Project.findOneAndUpdate(
      { _id: id, 'tasks._id': taskId },
      { $addToSet: { 'tasks.$.attachments': target } },
      { new: true },
    );
    throw error;
  }
  return updated;
}

export async function addSubTask(
  id: string,
  taskId: string,
  data: Record<string, unknown>,
): Promise<Lean<Project>> {
  const project = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $push: { 'tasks.$.subTasks': { ...data, createdAt: new Date().toISOString() } } },
    { new: true, runValidators: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project or task not found');
  }
  void ensureAssigneeIsMember(id, data.assignedToId as string | undefined);
  return project;
}

export async function addSubTaskAttachment(
  id: string,
  taskId: string,
  subTaskId: string,
  attachment: { name: string; size: string; url: string },
): Promise<Lean<Project>> {
  const project = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId, 'tasks.subTasks._id': subTaskId },
    { $push: { 'tasks.$[task].subTasks.$[subTask].attachments': attachment } },
    {
      new: true,
      runValidators: true,
      arrayFilters: [{ 'task._id': taskId }, { 'subTask._id': subTaskId }],
    },
  ).lean();
  if (!project) throw ApiError.notFound('Project, task, or sub-task not found');
  return project;
}

export async function deleteSubTaskAttachment(
  id: string,
  taskId: string,
  subTaskId: string,
  url: string,
): Promise<Lean<Project>> {
  const current = await Project.findById(id).lean();
  if (!current) throw ApiError.notFound('Project not found');
  const task = current.tasks.find((item) => item._id.toString() === taskId);
  if (!task) throw ApiError.notFound('Task not found');
  const subTask = task.subTasks.find((item) => item._id.toString() === subTaskId);
  if (!subTask) throw ApiError.notFound('Sub-task not found');
  const target = subTask.attachments?.find((attachment) => attachment.url === url);
  if (!target) throw ApiError.notFound('Sub-task image not found');

  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId, 'tasks.subTasks._id': subTaskId },
    { $pull: { 'tasks.$[task].subTasks.$[subTask].attachments': { url } } },
    {
      new: true,
      arrayFilters: [{ 'task._id': taskId }, { 'subTask._id': subTaskId }],
    },
  ).lean();
  if (!updated) throw ApiError.notFound('Project, task, or sub-task not found');

  try {
    await removeTaskAttachmentFile(url, `projects/${id}/tasks/${taskId}/subtasks/${subTaskId}/`);
  } catch (error) {
    await Project.findOneAndUpdate(
      { _id: id, 'tasks._id': taskId, 'tasks.subTasks._id': subTaskId },
      { $addToSet: { 'tasks.$[task].subTasks.$[subTask].attachments': target } },
      { new: true, arrayFilters: [{ 'task._id': taskId }, { 'subTask._id': subTaskId }] },
    );
    throw error;
  }
  return updated;
}

export async function updateSubTask(
  id: string,
  taskId: string,
  subTaskId: string,
  data: Record<string, unknown>,
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  const task = project.tasks.find((t) => t._id.toString() === taskId);
  if (!task) {
    throw ApiError.notFound('Task not found');
  }
  const subTask = (task.subTasks as any[])?.find((st: any) => st._id.toString() === subTaskId);
  if (!subTask) {
    throw ApiError.notFound('Sub-task not found');
  }
  const nextData = { ...data };
  if (data.status === 'Completed') {
    // Completion time is server-owned so every client and list receives the
    // same durable timestamp. Preserve the first completion time on re-saves.
    nextData.completedAt = subTask.completedAt ?? new Date();
  } else if (typeof data.status === 'string' && subTask.status === 'Completed') {
    nextData.completedAt = null;
  }
  const updated = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId, 'tasks.subTasks._id': subTaskId },
    { $set: { 'tasks.$[task].subTasks.$[subTask]': { ...subTask, ...nextData } } },
    { new: true, runValidators: true, arrayFilters: [
      { 'task._id': taskId },
      { 'subTask._id': subTaskId },
    ] },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project, task, or sub-task not found');
  }
  return updated;
}

export async function deleteSubTask(
  id: string,
  taskId: string,
  subTaskId: string,
): Promise<Lean<Project>> {
  const project = await Project.findOneAndUpdate(
    { _id: id, 'tasks._id': taskId },
    { $pull: { 'tasks.$.subTasks': { _id: subTaskId } } },
    { new: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project or task not found');
  }
  return project;
}

export async function addSubTaskComment(
  id: string,
  taskId: string,
  subTaskId: string,
  text: string,
  actor: { id: string; name: string; role: string },
  attachments: { name: string; size: string; url: string }[] = [],
): Promise<Lean<Project>> {
  const comment = {
    authorId: actor.id,
    authorName: actor.name,
    authorRole: actor.role,
    text,
    attachments,
    createdAt: new Date().toISOString(),
  };
  try {
    const project = await Project.findOneAndUpdate(
      { _id: id, 'tasks._id': taskId, 'tasks.subTasks._id': subTaskId },
      { $push: { 'tasks.$[task].subTasks.$[subTask].comments': comment } },
      { new: true, runValidators: true, arrayFilters: [
        { 'task._id': taskId },
        { 'subTask._id': subTaskId },
      ] },
    ).lean();
    if (!project) throw ApiError.notFound('Project, task, or sub-task not found');
    return project;
  } catch (error) {
    attachments.forEach((attachment) => removeUploadedFile(attachment.url));
    throw error;
  }
}

export async function deleteSubTaskCommentAttachment(
  id: string,
  taskId: string,
  subTaskId: string,
  commentId: string,
  url: string,
): Promise<Lean<Project>> {
  const current = await Project.findById(id).lean();
  if (!current) throw ApiError.notFound('Project not found');
  const task = current.tasks.find((item) => item._id.toString() === taskId);
  if (!task) throw ApiError.notFound('Task not found');
  const subTask = task.subTasks.find((item) => item._id.toString() === subTaskId);
  if (!subTask) throw ApiError.notFound('Sub-task not found');
  const comment = subTask.comments.find((item) => item._id.toString() === commentId);
  if (!comment) throw ApiError.notFound('Comment not found');
  const target = comment.attachments?.find((attachment) => attachment.url === url);
  if (!target) throw ApiError.notFound('Comment image not found');

  const updated = await Project.findOneAndUpdate(
    {
      _id: id,
      'tasks._id': taskId,
      'tasks.subTasks._id': subTaskId,
      'tasks.subTasks.comments._id': commentId,
    },
    { $pull: { 'tasks.$[task].subTasks.$[subTask].comments.$[comment].attachments': { url } } },
    {
      new: true,
      arrayFilters: [
        { 'task._id': taskId },
        { 'subTask._id': subTaskId },
        { 'comment._id': commentId },
      ],
    },
  ).lean();
  if (!updated) throw ApiError.notFound('Project, task, sub-task, or comment not found');

  try {
    await removeTaskAttachmentFile(
      url,
      `projects/${id}/tasks/${taskId}/subtasks/${subTaskId}/comments/`,
    );
  } catch (error) {
    await Project.findOneAndUpdate(
      {
        _id: id,
        'tasks._id': taskId,
        'tasks.subTasks._id': subTaskId,
        'tasks.subTasks.comments._id': commentId,
      },
      { $addToSet: { 'tasks.$[task].subTasks.$[subTask].comments.$[comment].attachments': target } },
      {
        new: true,
        arrayFilters: [
          { 'task._id': taskId },
          { 'subTask._id': subTaskId },
          { 'comment._id': commentId },
        ],
      },
    );
    throw error;
  }
  return updated;
}

export async function addMember(
  id: string,
  data: Record<string, unknown>,
  actor?: { id: string; name: string },
): Promise<Lean<Project>> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  // Resolve the user account: try userId directly as a User, then resolve
  // through the Employee record by email so employee-driven invites still
  // link to the correct User account.
  let user = typeof data.userId === 'string' ? await User.findById(data.userId).lean() : null;
  if (!user && typeof data.userId === 'string') {
    const employee = await Employee.findById(data.userId).select('email').lean();
    if (employee?.email) {
      user = await User.findOne({ email: employee.email.trim().toLowerCase() }).lean();
    }
  }
  if (!user && typeof data.email === 'string') {
    user = await User.findOne({ email: data.email.trim().toLowerCase() }).lean();
  }
  if (!user) {
    throw ApiError.badRequest('No user account found for this person. They need to sign up first.');
  }

  const existingMember = project.members?.find(
    (m: any) => m.userId && m.userId.toString() === user!._id.toString(),
  );
  if (existingMember) {
    throw ApiError.conflict('User is already a member of this project');
  }

  const updated = await Project.findByIdAndUpdate(
    id,
    {
      $push: {
        members: {
          userId: user._id,
          role: (data.role as string) || 'member',
          joinedAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    throw ApiError.notFound('Project not found');
  }

  // Send project invitation email to Employee and User (deduplicated)
  try {
    const emails: string[] = [user.email];
    if (typeof data.userId === 'string') {
      const employee = await Employee.findById(data.userId).select('email').lean();
      if (employee?.email) {
        emails.push(employee.email);
      }
    }
    const uniqueEmails = [...new Set(emails.map((e) => e.trim().toLowerCase()))];
    if (uniqueEmails.length) {
      void addEmailJob({
        kind: 'project-member',
        to: uniqueEmails,
        name: (data.name as string) || user.name || 'Member',
        projectName: project.name,
        projectLink: `${env.FRONTEND_URL}/projects/${String(project._id)}`,
        addedByName: actor?.name,
      });
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to enqueue project member email');
  }

  return updated;
}

export async function removeMember(
  id: string,
  memberId: string,
): Promise<Lean<Project>> {
  const project = await Project.findByIdAndUpdate(
    id,
    { $pull: { members: { _id: memberId } } },
    { new: true },
  ).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
}

export async function listMembers(id: string): Promise<any[]> {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project.members || [];
}

export function buildListOptions(query: Record<string, unknown>): ListProjectsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    search: query.search as string | undefined,
    status: query.status as string | undefined,
  };
}
