import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  FolderKanban,
  ImagePlus,
  ListTodo,
  Loader2,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { Employee, Role, Task } from '../../types';
import * as projectApi from '../../services/project';
import type { ProjectDoc } from '../../services/project';
import SubTaskSection from './TaskSubTaskSection';
import TaskDeleteDialog from './TaskDeleteDialog';
import { getClipboardImages } from './clipboardImages';
import { toast } from '../../services/toast';
import {
  PRIORITIES,
  TASK_STATUSES,
  PRIORITY_META,
  TASK_STATUS_META,
  PriorityBadge,
  TaskStatusBadge,
  AssigneeAvatar,
  findEmployee,
  employeeName,
  formatDue,
  formatTimestamp,
  isOverdue,
  isTaskReadyForReview,
} from './projectShared';

interface TaskDetailPageProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentEmployeeId?: string | null;
  currentUserName: string;
  onAddNotification: (title: string, message: string, type: 'attendance' | 'shift' | 'task' | 'hr' | 'leave') => void;
}
export default function TaskDetailPage({
  employees,
  currentRole,
  currentUserId,
  currentEmployeeId,
  currentUserName,
  onAddNotification,
}: TaskDetailPageProps) {
  const navigate = useNavigate();
  const { projectId, taskId } = useParams<{ projectId: string; taskId: string }>();

  const [project, setProject] = useState<ProjectDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const [commentText, setCommentText] = useState('');
  const [commentFiles, setCommentFiles] = useState<File[]>([]);
  const [deletingCommentImageUrl, setDeletingCommentImageUrl] = useState<string | null>(null);
  const [uploadingTaskImage, setUploadingTaskImage] = useState(false);
  const [deletingTaskImageUrl, setDeletingTaskImageUrl] = useState<string | null>(null);
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');

  const [subtasksCollapsed, setSubtasksCollapsed] = useState(false);
  const [commentsCollapsed, setCommentsCollapsed] = useState(false);

  const [confirmDeleteTask, setConfirmDeleteTask] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);

  const load = useCallback(() => {
    if (!projectId) return;
    setLoading(true);
    projectApi
      .getProject(projectId)
      .then(setProject)
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const task = useMemo(
    () => project?.tasks.find((t) => t.id === taskId) ?? null,
    [project, taskId],
  );

  const replaceProject = (server: ProjectDoc) => setProject(server);

  if (!projectId || !taskId) {
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-14 text-center shadow-xs">
        <p className="text-sm font-bold text-slate-500">Task not found.</p>
      </div>
    );
  }

  if (loading && !project) {
    return (
      <div className="space-y-4">
        <div className="h-16 bg-slate-100/70 animate-pulse rounded-2xl" />
        <div className="h-96 bg-slate-100/70 animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (!project || !task) {
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-14 text-center shadow-xs">
        <FolderKanban className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-sm font-black text-slate-900 uppercase">Task not found</h3>
        <button
          onClick={() => navigate(`/projects/${projectId}`)}
          className="mt-4 px-4 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition cursor-pointer"
        >
          Back to Board
        </button>
      </div>
    );
  }

  const taskIndex = project.tasks.findIndex((t) => t.id === task.id);
  const taskKey = taskIndex >= 0 ? `${project.name.slice(0, 4).toUpperCase()}-${taskIndex + 1}` : task.id.slice(-6);
  const assigneeNames = (task.assignedToId || []).map(id => employeeName(findEmployee(employees, id))).filter(Boolean);
  const comments = task.comments ?? [];
  const subtasks = task.subTasks ?? [];

  const updateTask = (patch: Partial<Task>) => {
    projectApi
      .updateProjectTask(project._id, task.id, patch)
      .then(replaceProject)
      .catch(() => load());
  };

  const canReviewTasks = ['Super Admin', 'Admin', 'HR', 'Manager', 'Project Manager', 'PM', 'Team Lead', 'QA', 'QA Lead', 'QA Analyst'].includes(currentRole) || project.manager.trim().toLowerCase() === currentUserName.trim().toLowerCase();
  const canSubmitForReview = (task.assignedToId || []).some((id) => [currentUserId, currentEmployeeId].filter(Boolean).includes(id));

  const submitForReview = async () => {
    try {
      const server = await projectApi.submitProjectTaskForReview(project._id, task.id);
      replaceProject(server);
      toast.success('Task submitted for review.');
    } catch {
      // The API layer displays the error.
    }
  };

  const saveReview = async (decision: 'APPROVED' | 'CHANGES_REQUESTED') => {
    const feedback = decision === 'CHANGES_REQUESTED' ? window.prompt('Add feedback for the team member:') : '';
    if (decision === 'CHANGES_REQUESTED' && feedback === null) return;
    const normalizedFeedback = (feedback ?? '').trim();
    if (decision === 'CHANGES_REQUESTED' && !normalizedFeedback) {
      toast.error('Feedback is required when returning work.'); return;
    }
    try {
      const server = await projectApi.reviewProjectTask(project._id, task.id, decision, normalizedFeedback);
      replaceProject(server);
      toast.success(decision === 'APPROVED' ? 'Task approved and completed.' : 'Task returned with feedback.');
    } catch {
      // The API layer displays the error.
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    projectApi
      .addTaskComment(project._id, task.id, commentText.trim(), commentFiles)
      .then((server) => {
        replaceProject(server);
        setCommentText('');
        setCommentFiles([]);
        toast.success('Comment added.');
      })
      .catch(() => {});
  };

  const handleCommentFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length + commentFiles.length > 5) {
      toast.error('You can attach up to five images per comment.');
    }
    setCommentFiles((current) => [...current, ...files].slice(0, 5));
  };

  const handleCommentPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const files = getClipboardImages(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    if (files.length + commentFiles.length > 5) {
      toast.error('You can attach up to five images per comment.');
    }
    setCommentFiles((current) => [...current, ...files].slice(0, 5));
  };

  const handleCommentImageDelete = async (commentId: string, url: string) => {
    setDeletingCommentImageUrl(url);
    try {
      const server = await projectApi.deleteTaskCommentImage(project._id, task.id, commentId, url);
      replaceProject(server);
      toast.success('Comment image deleted.');
    } catch {
      // The API layer displays the error.
    } finally {
      setDeletingCommentImageUrl(null);
    }
  };

  const handleSaveDesc = (e: React.FormEvent) => {
    e.preventDefault();
    updateTask({ description: descDraft });
    setEditingDesc(false);
    toast.success('Description updated.');
  };

  const handleTaskImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingTaskImage(true);
    try {
      const server = await projectApi.uploadProjectTaskImage(project._id, task.id, file);
      replaceProject(server);
      toast.success('Image attached to task.');
    } catch {
      // The API layer displays the error.
    } finally {
      setUploadingTaskImage(false);
    }
  };

  const handleTaskImageDelete = async (url: string) => {
    setDeletingTaskImageUrl(url);
    try {
      const server = await projectApi.deleteProjectTaskImage(project._id, task.id, url);
      replaceProject(server);
      toast.success('Task image deleted.');
    } catch {
      // The API layer displays the error.
    } finally {
      setDeletingTaskImageUrl(null);
    }
  };

  const handleDeleteTask = () => {
    if (!project || !task) return;
    setDeletingTask(true);
    projectApi
      .deleteProjectTask(project._id, task.id)
      .then(() => {
        toast.success('Task deleted.');
        onAddNotification('Task Removed', `Task "${task.title}" was deleted.`, 'task');
        navigate(`/projects/${project._id}`);
      })
      .catch(() => setDeletingTask(false))
      .finally(() => setDeletingTask(false));
  };

  return (
    <div className="space-y-5 text-slate-800 animate-fadeIn">
      {/* Breadcrumb header */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5">
        <button
          onClick={() => navigate(`/projects/${project._id}`)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-teal-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {project.name} board
        </button>

        <div className="mt-3 flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-800 shrink-0 mt-0.5">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50 border border-slate-100 rounded px-1.5 py-0.5">
                  {taskKey}
                </span>
                <PriorityBadge priority={task.priority} compact />
              </div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight mt-1">{task.title}</h2>
              <p className="text-[11px] text-slate-500 font-semibold mt-1">
                {project.name} · Created by {project.manager || '—'}
              </p>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Created {formatTimestamp(task.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {task.reviewStatus === 'PENDING' && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-black text-amber-800">
                <ClipboardCheck className="h-3.5 w-3.5" /> Awaiting review
              </span>
            )}
            {canSubmitForReview && isTaskReadyForReview(task) && (
              <button
                type="button"
                onClick={() => void submitForReview()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-black text-teal-800 hover:bg-teal-100"
              >
                <ClipboardCheck className="h-3.5 w-3.5" /> Submit completed work
              </button>
            )}
            {canReviewTasks && task.reviewStatus === 'PENDING' && (
              <>
                <button
                  type="button"
                  onClick={() => void saveReview('APPROVED')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-100"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => void saveReview('CHANGES_REQUESTED')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-800 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Return
                </button>
              </>
            )}
            {task.status !== 'Cancelled' && task.reviewStatus !== 'PENDING' && (
              <button
                type="button"
                onClick={() => {
                  updateTask({ status: 'Cancelled' });
                  toast.success('Task marked as cancelled.');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-800 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" /> Cancel task
              </button>
            )}
            {task.status === 'Cancelled' && (
              <button
                type="button"
                onClick={() => {
                  updateTask({ status: 'In Progress' });
                  toast.success('Task restored to In Progress.');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-800 hover:bg-blue-100"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restore task
              </button>
            )}
            <button
              onClick={() => setConfirmDeleteTask(true)}
              className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-rose-600/20"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Description */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Description</h3>
              {!editingDesc && (
                <button
                  onClick={() => {
                    setDescDraft(task.description);
                    setEditingDesc(true);
                  }}
                  className="text-[10px] font-bold text-teal-800 hover:text-teal-600 cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            {editingDesc ? (
              <form onSubmit={handleSaveDesc} className="space-y-2.5">
                <textarea
                  autoFocus
                  rows={5}
                  value={descDraft}
                  onChange={(e) => setDescDraft(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                  placeholder="Add a detailed description..."
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-[11px] font-bold transition cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDesc(false)}
                    className="px-3.5 py-2 bg-slate-50 border border-slate-150 rounded-xl text-[11px] font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">
                {task.description || 'No description provided.'}
              </p>
            )}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                  Images ({task.attachments?.length ?? 0})
                </h3>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 text-teal-800 text-[10px] font-black hover:bg-teal-100 cursor-pointer">
                  {uploadingTaskImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  {uploadingTaskImage ? 'Uploading…' : 'Add image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingTaskImage}
                    onChange={(e) => void handleTaskImageUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>
              {(task.attachments ?? []).length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {task.attachments.map((attachment, index) => (
                    <div key={`${attachment.url}-${index}`} className="group relative overflow-hidden rounded-xl border border-slate-150 bg-slate-50">
                      <a
                        href={projectApi.projectAttachmentUrl(attachment.url)}
                        target="_blank"
                        rel="noreferrer"
                        title={attachment.name}
                      >
                        <img
                          src={projectApi.projectAttachmentUrl(attachment.url)}
                          alt={attachment.name}
                          className="h-32 w-full object-cover transition group-hover:scale-[1.02]"
                        />
                        <span className="block truncate px-2.5 py-2 text-[10px] font-bold text-slate-600">{attachment.name}</span>
                      </a>
                      <button
                        type="button"
                        aria-label={`Delete ${attachment.name}`}
                        title="Delete image"
                        disabled={deletingTaskImageUrl !== null}
                        onClick={() => void handleTaskImageDelete(attachment.url)}
                        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow hover:bg-rose-50 disabled:opacity-50"
                      >
                        {deletingTaskImageUrl === attachment.url
                          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          : <X className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 font-semibold">No images attached to this task.</p>
              )}
            </div>
          </div>

          {/* Sub-tasks */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <ListTodo className="w-3.5 h-3.5 text-teal-700" />
                Sub-tasks ({subtasks.filter((s) => s.status === 'Completed').length}/{subtasks.length})
              </h3>
              <button
                onClick={() => setSubtasksCollapsed((c) => !c)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-slate-50 transition cursor-pointer"
                title={subtasksCollapsed ? 'Expand sub-tasks' : 'Collapse sub-tasks'}
              >
                {subtasksCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
            {!subtasksCollapsed && (
              <SubTaskSection task={task} projectId={project._id} employees={employees} onProjectChange={replaceProject} />
            )}
          </div>

          {/* Comments */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                Comments ({comments.length})
              </h3>
              <button
                onClick={() => setCommentsCollapsed((c) => !c)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-slate-50 transition cursor-pointer"
                title={commentsCollapsed ? 'Expand comments' : 'Collapse comments'}
              >
                {commentsCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!commentsCollapsed && (
              <>
            <div className="space-y-4 mb-5">
              {comments.length === 0 && (
                <p className="text-[11px] text-slate-400 font-semibold">No comments yet. Start the conversation.</p>
              )}
              {comments.map((com) => (
                <div key={com.id} className="flex gap-3">
                  <AssigneeAvatar name={com.authorName} size="h-7 w-7 text-[10px]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-800">{com.authorName}</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-50 border border-slate-100 rounded px-1.5 py-0.5">
                        {com.authorRole || 'Member'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {formatTimestamp(com.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium mt-1 whitespace-pre-wrap leading-relaxed">
                      {com.text}
                    </p>
                    {(com.attachments ?? []).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {com.attachments.map((attachment, index) => (
                          <div key={`${attachment.url}-${index}`} className="relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200">
                            <a
                              href={projectApi.projectAttachmentUrl(attachment.url)}
                              target="_blank"
                              rel="noreferrer"
                              title={attachment.name}
                            >
                              <img
                                src={projectApi.projectAttachmentUrl(attachment.url)}
                                alt={attachment.name}
                                className="h-20 w-20 object-cover"
                              />
                            </a>
                            <button
                              type="button"
                              aria-label={`Remove ${attachment.name} from comment`}
                              title="Remove image from comment"
                              disabled={deletingCommentImageUrl !== null}
                              onClick={() => void handleCommentImageDelete(com.id, attachment.url)}
                              className="absolute right-0.5 top-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow hover:bg-rose-50 disabled:opacity-50"
                            >
                              {deletingCommentImageUrl === attachment.url
                                ? <Loader2 className="h-3 w-3 animate-spin" />
                                : <X className="h-3 w-3" />}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2.5">
              <AssigneeAvatar name={currentUserName} size="h-8 w-8 text-[10px]" />
              <div className="flex-1 space-y-2">
                {commentFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {commentFiles.map((file, index) => (
                      <span key={`${file.name}-${file.lastModified}-${index}`} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span className="max-w-40 truncate">{file.name}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => setCommentFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onPaste={handleCommentPaste}
                    placeholder="Add a comment..."
                    className="flex-1 bg-slate-50 border border-slate-150 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                  />
                  <label className="inline-flex items-center gap-1 rounded-xl border border-slate-150 px-3 text-slate-500 hover:bg-slate-50 cursor-pointer" title="Attach images">
                    <Paperclip className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={handleCommentFiles}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </div>
              </div>
            </form>
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5 space-y-4">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Details</h3>

            <Field label="Status">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-150 rounded-xl px-3 py-2">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${TASK_STATUS_META[task.status]?.chip ?? 'bg-slate-400'}`}
                  />
                  <select
                    value={task.status}
                    disabled={task.reviewStatus === 'PENDING'}
                    onChange={(e) => {
                      updateTask({ status: e.target.value as Task['status'] }); toast.success(`Status changed to ${e.target.value}`);
                    }}
                    className="flex-1 bg-transparent border-none text-xs font-extrabold text-slate-700 focus:outline-none"
                  >
                    {TASK_STATUSES.filter((status) => status !== 'Completed' || task.status === 'Completed').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <TaskStatusBadge status={task.status} compact />
                </div>
                {task.status === 'Blocked' && (
                  <p className="text-[10px] font-bold text-rose-600 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>This task is blocked — resolve blockers to move forward.</span>
                  </p>
                )}
                {task.reviewStatus === 'PENDING' && (
                  <p className="text-[10px] font-bold text-amber-700">Status is locked until the reviewer approves or returns this work.</p>
                )}
              </div>
            </Field>

            <Field label="Priority">
              <div className="flex gap-1.5 flex-wrap">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      updateTask({ priority: p });
                      toast.success(`Priority set to ${p}`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black transition cursor-pointer ${
                      task.priority === p
                        ? `${PRIORITY_META[p].badge} ${PRIORITY_META[p].glow} scale-105`
                        : 'bg-slate-50 text-slate-500 border border-slate-150 hover:bg-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Assignees">
              <div className="max-h-32 overflow-y-auto border border-slate-150 rounded-xl bg-slate-50 p-2 space-y-1">
                {employees.map((emp) => (
                  <label key={emp.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-100 rounded px-1 py-0.5">
                    <input
                      type="checkbox"
                      checked={(task.assignedToId || []).includes(emp.id)}
                      onChange={(e) => {
                        const current = task.assignedToId || [];
                        let updated: string[];
                        if (e.target.checked) {
                          updated = [...current, emp.id];
                        } else {
                          updated = current.filter(id => id !== emp.id);
                        }
                        updateTask({
                          assignedToId: updated,
                          ...(updated.length > 0 ? { assignedByName: updated.map(id => {
                            const e = findEmployee(employees, id);
                            return e ? `${e.firstName} ${e.lastName}` : '';
                          }).filter(Boolean).join(', ') } : {}),
                        } as Partial<Task>);
                        toast.success('Assignees updated.');
                      }}
                      className="w-3 h-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-[10px] font-bold text-slate-700">{emp.firstName} {emp.lastName}</span>
                  </label>
                ))}
              </div>
              {(task.assignedToId || []).length > 0 && (
                <p className="text-[9px] text-slate-400 font-semibold mt-1">{(task.assignedToId || []).length} selected</p>
              )}
            </Field>

            <Field label="Due Date">
              <input
                type="date"
                value={task.dueDate ?? ''}
                onChange={(e) => {
                  updateTask({ dueDate: e.target.value });
                  toast.success('Due date updated.');
                }}
                className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
              />
            </Field>

            <Field label="Estimated Hours">
              <input
                type="number"
                min={0}
                value={task.estimatedHours ?? 0}
                onChange={(e) => updateTask({ estimatedHours: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
              />
            </Field>

            <Field label="Tags">
              <input
                type="text"
                defaultValue={(task.tags ?? []).join(', ')}
                onBlur={(e) => {
                  const tags = e.target.value.split(',').map((t) => t.trim()).filter(Boolean);
                  if (tags.join(', ') !== (task.tags ?? []).join(', ')) {
                    updateTask({ tags });
                    toast.success('Tags updated.');
                  }
                }}
                placeholder="Feature, Bug..."
                className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
              />
            </Field>

            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-[10px] font-semibold text-slate-500">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span className={isOverdue(task.dueDate) && task.status !== 'Completed' ? 'text-rose-600 font-bold' : ''}>
                  {formatDue(task.dueDate)}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400" />
                {task.estimatedHours ?? 0} hours estimated
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-slate-400" />
                {subtasks.filter((s) => s.status === 'Completed').length} of {subtasks.length} sub-tasks done
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5 flex items-center gap-3">
            <AssigneeAvatar name={assigneeNames[0] || ''} size="h-9 w-9 text-xs" />
            <div className="min-w-0">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Assignees</p>
              <p className="text-xs font-extrabold text-slate-800 truncate">{assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Unassigned'}</p>
            </div>
          </div>
        </div>
      </div>

      <TaskDeleteDialog
        open={confirmDeleteTask}
        deleting={deletingTask}
        taskTitle={task.title}
        projectName={project.name}
        onCancel={() => setConfirmDeleteTask(false)}
        onDelete={() => void handleDeleteTask()}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{label}</label>
      {children}
    </div>
  );
}
