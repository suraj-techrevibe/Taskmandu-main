import React, { useState } from 'react';
import { CheckCircle2, Clock, ImagePlus, Loader2, MessageSquare, Paperclip, Plus, Trash2, X } from 'lucide-react';
import type { Employee, SubTask, Task } from '../../types';
import * as projectApi from '../../services/project';
import { projectAttachmentUrl, type ProjectDoc } from '../../services/project';
import { getClipboardImages } from './clipboardImages';
import { toast } from '../../services/toast';
import { AssigneeAvatar, findEmployee, employeeName, formatTimestamp } from './projectShared';

interface SubTaskSectionProps {
  task: Task;
  projectId: string;
  employees: Employee[];
  onProjectChange: (server: ProjectDoc) => void;
}


export default function SubTaskSection({ task, projectId, employees, onProjectChange }: SubTaskSectionProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newAssigneeIds, setNewAssigneeIds] = useState<string[]>([]);
  const [collapsedComments, setCollapsedComments] = useState<Set<string>>(new Set());
  const [commentTextBySubTask, setCommentTextBySubTask] = useState<Record<string, string>>({});
  const [commentFilesBySubTask, setCommentFilesBySubTask] = useState<Record<string, File[]>>({});
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SubTask | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [uploadingSubTaskId, setUploadingSubTaskId] = useState<string | null>(null);
  const [deletingAttachmentUrl, setDeletingAttachmentUrl] = useState<string | null>(null);
  const [deletingCommentImageUrl, setDeletingCommentImageUrl] = useState<string | null>(null);

  const subtasks = task.subTasks ?? [];

  const toggleComments = (subId: string) => {
    setCollapsedComments((prev) => {
      const next = new Set(prev);
      if (next.has(subId)) {
        next.delete(subId);
      } else {
        next.add(subId);
      }
      return next;
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const assigneeNames = newAssigneeIds.map(id => {
      const emp = findEmployee(employees, id);
      return emp ? `${emp.firstName} ${emp.lastName}` : '';
    }).filter(Boolean);
    projectApi
      .addSubTask(projectId, task.id, {
        title: newTitle.trim(),
        assignedToId: newAssigneeIds,
        assignedByName: assigneeNames.join(', '),
      })
      .then((server) => {
        onProjectChange(server);
        setNewTitle('');
        setNewAssigneeIds([]);
        setAdding(false);
      })
      .catch(() => {});
  };

  const toggleStatus = (sub: SubTask) => {
    const next = sub.status === 'Completed' ? 'In Progress' : 'Completed';
    projectApi
      .updateSubTask(projectId, task.id, sub.id, {
        status: next,
        completedAt: next === 'Completed' ? new Date().toISOString() : null,
      })
      .then(onProjectChange)
      .catch(() => {});
  };

  const handleDelete = (sub: SubTask) => {
    setDeleting(true);
    projectApi
      .deleteSubTask(projectId, task.id, sub.id)
      .then(onProjectChange)
      .catch(() => setDeleting(false))
      .finally(() => {
        setDeleting(false);
        setDeleteTarget(null);
      });
  };

  const handleComment = (e: React.FormEvent, subId: string) => {
    e.preventDefault();
    const text = commentTextBySubTask[subId]?.trim() ?? '';
    if (!text) return;
    projectApi
      .addSubTaskComment(projectId, task.id, subId, text, commentFilesBySubTask[subId] ?? [])
      .then((server) => {
        onProjectChange(server);
        setCommentTextBySubTask((current) => ({ ...current, [subId]: '' }));
        setCommentFilesBySubTask((current) => ({ ...current, [subId]: [] }));
        setCollapsedComments((prev) => {
          const next = new Set(prev);
          next.delete(subId);
          return next;
        });
        toast.success('Comment added.');
      })
      .catch(() => {});
  };

  const handleCommentFiles = (e: React.ChangeEvent<HTMLInputElement>, subTaskId: string) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length + (commentFilesBySubTask[subTaskId]?.length ?? 0) > 5) {
      toast.error('You can attach up to five images per comment.');
    }
    setCommentFilesBySubTask((current) => ({
      ...current,
      [subTaskId]: [...(current[subTaskId] ?? []), ...files].slice(0, 5),
    }));
  };

  const handleCommentImageDelete = async (subTaskId: string, commentId: string, url: string) => {
    setDeletingCommentImageUrl(url);
    try {
      const server = await projectApi.deleteSubTaskCommentImage(projectId, task.id, subTaskId, commentId, url);
      onProjectChange(server);
      toast.success('Comment image deleted.');
    } catch {
      // The API layer displays the error.
    } finally {
      setDeletingCommentImageUrl(null);
    }
  };

  const handleCommentPaste = (e: React.ClipboardEvent<HTMLInputElement>, subTaskId: string) => {
    const files = getClipboardImages(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    if (files.length + (commentFilesBySubTask[subTaskId]?.length ?? 0) > 5) {
      toast.error('You can attach up to five images per comment.');
    }
    setCommentFilesBySubTask((current) => ({
      ...current,
      [subTaskId]: [...(current[subTaskId] ?? []), ...files].slice(0, 5),
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, subTaskId: string) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSubTaskId(subTaskId);
    try {
      const server = await projectApi.uploadProjectSubTaskImage(projectId, task.id, subTaskId, file);
      onProjectChange(server);
      toast.success('Image attached to sub-task.');
    } catch {
      // The API layer displays the error.
    } finally {
      setUploadingSubTaskId(null);
    }
  };

  const handleImageDelete = async (subTaskId: string, url: string) => {
    setDeletingAttachmentUrl(url);
    try {
      const server = await projectApi.deleteProjectSubTaskImage(projectId, task.id, subTaskId, url);
      onProjectChange(server);
      toast.success('Sub-task image deleted.');
    } catch {
      // The API layer displays the error.
    } finally {
      setDeletingAttachmentUrl(null);
    }
  };

  if (subtasks.length === 0 && !adding) {
    return (
      <div className="border border-dashed border-slate-200 rounded-xl py-6 text-center">
        <p className="text-[11px] text-slate-400 font-semibold">No sub-tasks yet.</p>
        <button
          onClick={() => setAdding(true)}
          className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-[11px] font-bold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Sub-task
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {subtasks.map((sub) => {
        const isDone = sub.status === 'Completed';
        const isCollapsed = collapsedComments.has(sub.id);
        return (
          <div key={sub.id} className="border border-slate-150 rounded-xl p-3 bg-slate-50/40 space-y-2">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => toggleStatus(sub)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition shrink-0 cursor-pointer ${
                  isDone
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'bg-white border-slate-300 hover:border-teal-500'
                }`}
                title={isDone ? 'Mark as in progress' : 'Mark as done'}
              >
                {isDone && <CheckCircle2 className="w-3 h-3" />}
              </button>

              <span
                className={`flex-1 text-xs font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-700'}`}
              >
                {sub.title}
              </span>

              <div className="flex items-center gap-1 shrink-0">
                <label
                  aria-label="Upload sub-task image"
                  className={`inline-flex items-center gap-1 p-1 rounded transition cursor-pointer ${
                    uploadingSubTaskId === sub.id ? 'text-teal-700' : 'text-slate-400 hover:text-teal-700'
                  }`}
                  title="Upload image"
                >
                  {uploadingSubTaskId === sub.id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <ImagePlus className="w-3.5 h-3.5" />}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingSubTaskId !== null}
                    onChange={(e) => void handleImageUpload(e, sub.id)}
                    className="sr-only"
                  />
                </label>
                <button
                  onClick={() => toggleComments(sub.id)}
                  className="inline-flex items-center gap-1 p-1 text-slate-400 hover:text-teal-700 rounded transition cursor-pointer"
                  title={isCollapsed ? 'Show comments' : 'Hide comments'}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-bold">{sub.comments?.length ?? 0}</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(sub)}
                  className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition cursor-pointer"
                  title="Delete sub-task"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pl-6.5">
              <AssigneeAvatar name={sub.assignedByName || (sub.assignedToId || []).map(id => employeeName(findEmployee(employees, id))).filter(Boolean)[0] || ''} size="h-5 w-5 text-[7px]" />
              <span className="text-[9px] font-bold text-slate-400">
                {sub.assignedByName || (sub.assignedToId || []).map(id => employeeName(findEmployee(employees, id))).filter(Boolean).join(', ') || 'Unassigned'}
              </span>
              <span className="text-[9px] font-bold text-slate-400 flex items-center gap-0.5 ml-auto">
                <Clock className="w-2.5 h-2.5" />
                Created {formatTimestamp(sub.createdAt)}
              </span>
              {isDone && (
                <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  {formatTimestamp(sub.completedAt)}
                </span>
              )}
            </div>

            {(sub.attachments ?? []).length > 0 && (
              <div className="pl-6.5 flex flex-wrap gap-2">
                {sub.attachments.map((attachment, index) => (
                  <div key={`${attachment.url}-${index}`} className="relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200">
                    <a
                      href={projectAttachmentUrl(attachment.url)}
                      target="_blank"
                      rel="noreferrer"
                      title={attachment.name}
                    >
                      <img
                        src={projectAttachmentUrl(attachment.url)}
                        alt={attachment.name}
                        className="h-16 w-16 object-cover"
                      />
                    </a>
                    <button
                      type="button"
                      aria-label={`Delete ${attachment.name}`}
                      title="Delete image"
                      disabled={deletingAttachmentUrl !== null}
                      onClick={() => void handleImageDelete(sub.id, attachment.url)}
                      className="absolute right-0.5 top-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow hover:bg-rose-50 disabled:opacity-50"
                    >
                      {deletingAttachmentUrl === attachment.url
                        ? <Loader2 className="h-3 w-3 animate-spin" />
                        : <X className="h-3 w-3" />}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!isCollapsed && (
              <div className="pl-6.5 space-y-2">
                {(sub.comments ?? []).map((c) => (
                  <div key={c.id} className="text-[10px] bg-white border border-slate-100 rounded-lg p-2">
                    <div className="flex items-center justify-between text-[8px] font-black uppercase text-slate-400 mb-0.5">
                      <span>{c.authorName}</span>
                      <span>{formatTimestamp(c.createdAt)}</span>
                    </div>
                    <p className="font-semibold text-slate-700">{c.text}</p>
                    {(c.attachments ?? []).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {c.attachments.map((attachment, index) => (
                          <div key={`${attachment.url}-${index}`} className="relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200">
                            <a
                              href={projectAttachmentUrl(attachment.url)}
                              target="_blank"
                              rel="noreferrer"
                              title={attachment.name}
                            >
                              <img
                                src={projectAttachmentUrl(attachment.url)}
                                alt={attachment.name}
                                className="h-16 w-16 object-cover"
                              />
                            </a>
                            <button
                              type="button"
                              aria-label={`Remove ${attachment.name} from comment`}
                              title="Remove image from comment"
                              disabled={deletingCommentImageUrl !== null}
                              onClick={() => void handleCommentImageDelete(sub.id, c.id, attachment.url)}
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
                ))}
                <form onSubmit={(e) => handleComment(e, sub.id)} className="space-y-1.5">
                  {(commentFilesBySubTask[sub.id] ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(commentFilesBySubTask[sub.id] ?? []).map((file, index) => (
                        <span key={`${file.name}-${file.lastModified}-${index}`} className="inline-flex max-w-full items-center gap-1 rounded bg-white px-1.5 py-1 text-[9px] font-semibold text-slate-600">
                          <Paperclip className="h-2.5 w-2.5 shrink-0" />
                          <span className="max-w-32 truncate">{file.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() => setCommentFilesBySubTask((current) => ({
                              ...current,
                              [sub.id]: (current[sub.id] ?? []).filter((_, fileIndex) => fileIndex !== index),
                            }))}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={commentTextBySubTask[sub.id] ?? ''}
                      onChange={(e) => setCommentTextBySubTask((current) => ({ ...current, [sub.id]: e.target.value }))}
                      onPaste={(e) => handleCommentPaste(e, sub.id)}
                      placeholder="Comment..."
                      className="flex-1 bg-white border border-slate-150 px-2 py-1.5 rounded-lg text-[10px] font-semibold focus:outline-none"
                    />
                    <label className="inline-flex items-center rounded-lg border border-slate-150 px-2 text-slate-500 hover:bg-white cursor-pointer" title="Attach images">
                      <Paperclip className="h-3 w-3" />
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        onChange={(e) => handleCommentFiles(e, sub.id)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!(commentTextBySubTask[sub.id] ?? '').trim()}
                      className="px-2.5 py-1.5 bg-teal-800 hover:bg-teal-700 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold transition cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })}

      {adding && (
        <form onSubmit={handleAdd} className="border border-slate-150 rounded-xl p-3 bg-white space-y-2">
          <input
            type="text"
            autoFocus
            required
            placeholder="Sub-task title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-lg text-xs font-semibold focus:outline-none focus:border-teal-500"
          />
          <div className="max-h-24 overflow-y-auto border border-slate-150 rounded-lg bg-slate-50 p-1.5 space-y-0.5">
            {employees.map((emp) => (
              <label key={emp.id} className="flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 rounded px-1 py-0.5">
                <input
                  type="checkbox"
                  checked={newAssigneeIds.includes(emp.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setNewAssigneeIds(prev => [...prev, emp.id]);
                    } else {
                      setNewAssigneeIds(prev => prev.filter(id => id !== emp.id));
                    }
                  }}
                  className="w-2.5 h-2.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-[9px] font-bold text-slate-700">{emp.firstName} {emp.lastName}</span>
              </label>
            ))}
          </div>
          {newAssigneeIds.length > 0 && (
            <p className="text-[8px] text-slate-400 font-semibold">{newAssigneeIds.length} selected</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-3 py-1.5 bg-teal-800 hover:bg-teal-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-150 rounded-lg text-[10px] font-bold text-slate-500 transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!adding && subtasks.length > 0 && (
        <button
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-800 hover:text-teal-600 transition cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add Sub-task
        </button>
      )}

      {/* Delete sub-task confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-5 animate-fadeIn">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">Delete sub-task?</h4>
                <p className="text-[11px] text-slate-500 font-semibold mt-1 leading-relaxed">
                  <span className="text-slate-700">{deleteTarget.title}</span> and all its comments will be
                  permanently removed.
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDelete(deleteTarget)}
                disabled={deleting}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3 h-3 animate-spin" />}
                Delete Sub-task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


