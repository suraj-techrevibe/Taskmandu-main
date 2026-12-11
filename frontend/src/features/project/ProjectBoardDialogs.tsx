import { useEffect, useState } from 'react';
import { Loader2, Paperclip, Plus, Trash2, X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { Employee, Task } from '../../types';
import { toast } from '../../services/toast';
import { getClipboardImages } from './clipboardImages';
import { PRIORITIES, TASK_STATUSES } from './projectShared';

type ProjectBoardDialogsContext = Record<string, any> & {
  employees: Employee[];
  newAssigneeIds: string[];
  setNewAssigneeIds: Dispatch<SetStateAction<string[]>>;
};

export default function ProjectBoardDialogs({ context }: { context: ProjectBoardDialogsContext }) {
  const { project, employees, isCreateOpen, setIsCreateOpen, prefillStatus, setPrefillStatus, newTitle, setNewTitle, newDesc, setNewDesc, newAssigneeIds, setNewAssigneeIds, newPriority, setNewPriority, newDue, setNewDue, newEst, setNewEst, newTags, setNewTags, creatingTask, handleCreateTask, confirmDeleteProject, setConfirmDeleteProject, deletingProject, handleDeleteProject } = context;
  const [taskFiles, setTaskFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!isCreateOpen) setTaskFiles([]);
  }, [isCreateOpen]);

  const addTaskFiles = (files: File[]) => {
    if (files.length + taskFiles.length > 5) toast.error('You can attach up to five images per task.');
    setTaskFiles((current) => [...current, ...files].slice(0, 5));
  };

  const handleTaskFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    addTaskFiles(Array.from(e.target.files ?? []));
    e.target.value = '';
  };

  const handleTaskPaste = (e: React.ClipboardEvent<HTMLFormElement>) => {
    const files = getClipboardImages(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    addTaskFiles(files);
  };

  return (
    <>
      {/* Create task modal */}
      {isCreateOpen && project && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-lg w-full overflow-hidden animate-fadeIn text-left">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-800" />
                Create Task · {project.name}
              </h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateTask(e, taskFiles)} onPaste={handleTaskPaste} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Summary
                </label>
                <input
                  type="text"
                  required
                  placeholder="What needs to be done?"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the task in detail..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                />
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Attachments</label>
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-150 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
                      <Paperclip className="h-3 w-3" />
                      Add images
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        disabled={creatingTask}
                        onChange={handleTaskFiles}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {taskFiles.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {taskFiles.map((file, index) => (
                        <span key={`${file.name}-${file.lastModified}-${index}`} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                          <Paperclip className="h-3 w-3 shrink-0" />
                          <span className="max-w-40 truncate">{file.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() => setTaskFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9px] font-semibold text-slate-400">Choose images or paste one into this description.</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Assignees
                  </label>
                  <div className="max-h-32 overflow-y-auto border border-slate-150 rounded-xl bg-slate-50 p-2 space-y-1">
                    {employees.map((emp) => (
                      <label key={emp.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-100 rounded px-1 py-0.5">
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
                          className="w-3 h-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span className="text-[10px] font-bold text-slate-700">{emp.firstName} {emp.lastName}</span>
                      </label>
                    ))}
                  </div>
                  {newAssigneeIds.length > 0 && (
                    <p className="text-[9px] text-slate-400 font-semibold">{newAssigneeIds.length} selected</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Status
                  </label>
                  <select
                    value={prefillStatus}
                    onChange={(e) => setPrefillStatus(e.target.value as Task['status'])}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    {TASK_STATUSES.filter((status) => !['Awaiting Review', 'Completed'].includes(status)).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Priority
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as Task['priority'])}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newDue}
                    onChange={(e) => setNewDue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newEst}
                    onChange={(e) => setNewEst(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Feature, Bug, UI"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingTask}
                  className="inline-flex min-w-28 items-center justify-center gap-2 px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creatingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {creatingTask ? 'Creating…' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete project confirmation */}
      {confirmDeleteProject && project && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-5 animate-fadeIn">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">Delete project?</h4>
                <p className="text-[11px] text-slate-500 font-semibold mt-1 leading-relaxed">
                  <span className="text-slate-700">{project.name}</span> and all its tasks, comments, documents and
                  shared variables will be permanently removed. This cannot be undone.
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setConfirmDeleteProject(false)}
                disabled={deletingProject}
                className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDeleteProject()}
                disabled={deletingProject}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deletingProject && <Loader2 className="w-3 h-3 animate-spin" />}
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

