import { useEffect, useState } from 'react';
import { ListTodo, Loader2, Paperclip, Search, Trash2, Users, X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { Employee } from '../../types';
import { toast } from '../../services/toast';
import { getClipboardImages } from './clipboardImages';
import type { Project } from './projectTypes';

type DialogContext = Record<string, any> & {
  employees: Employee[];
  activeProject: Project | null;
  newTaskAssigneeIds: string[];
  setNewTaskAssigneeIds: Dispatch<SetStateAction<string[]>>;
};

export default function ProjectTaskDialogs({ context }: { context: Record<string, any> }) {
  const { employees, isAddTaskOpen, setIsAddTaskOpen, newTaskTitle, setNewTaskTitle, newTaskDesc, setNewTaskDesc, newTaskAssigneeIds, setNewTaskAssigneeIds, newTaskPriority, setNewTaskPriority, newTaskDue, setNewTaskDue, newTaskEst, setNewTaskEst, newTaskTagString, setNewTaskTagString, creatingTask, isEditTaskOpen, setIsEditTaskOpen, editingTask, setEditingTask, activeProject, isInviteOpen, setIsInviteOpen, inviteSearch, setInviteSearch, inviteRole, setInviteRole, handleAddScopedTask, handleEditTaskSubmit, handleDeleteTask, handleInviteMember } = context as DialogContext;
  const [taskFiles, setTaskFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!isAddTaskOpen) setTaskFiles([]);
  }, [isAddTaskOpen]);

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
      {/* CREATE WORK TASK DIALOG */}
      {isAddTaskOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-teal-850" />
                <span>Create Project Scoped Task</span>
              </h3>
              <button 
                onClick={() => setIsAddTaskOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddScopedTask(e, taskFiles)} onPaste={handleTaskPaste} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Optimize postgres composite indexes"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description & Specs</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Provide checklist parameters..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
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
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assignees</label>
                  <div className="max-h-32 overflow-y-auto border border-slate-150 rounded-xl bg-slate-50 p-2 space-y-1">
                    {employees.map(emp => (
                      <label key={emp.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-100 rounded px-1 py-0.5">
                        <input
                          type="checkbox"
                          checked={newTaskAssigneeIds.includes(emp.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewTaskAssigneeIds(prev => [...prev, emp.id]);
                            } else {
                              setNewTaskAssigneeIds(prev => prev.filter(id => id !== emp.id));
                            }
                          }}
                          className="w-3 h-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span className="text-[10px] font-bold text-slate-700">{emp.firstName} {emp.lastName}</span>
                      </label>
                    ))}
                  </div>
                  {newTaskAssigneeIds.length > 0 && (
                    <p className="text-[9px] text-slate-400 font-semibold">{newTaskAssigneeIds.length} selected</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Est. Hours</label>
                  <input
                    type="number"
                    required
                    value={newTaskEst}
                    onChange={(e) => setNewTaskEst(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Tags (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Database, Refactor, QA"
                  value={newTaskTagString}
                  onChange={(e) => setNewTaskTagString(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddTaskOpen(false)}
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

      {/* EDIT WORK TASK DIALOG */}
      {isEditTaskOpen && activeProject && editingTask && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-teal-850" />
                <span>Edit Project Scoped Task</span>
              </h3>
              <button 
                onClick={() => {
                  setIsEditTaskOpen(false);
                  setEditingTask(null);
                }}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditTaskSubmit} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Optimize postgres composite indexes"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description & Specs</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Provide checklist parameters..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assignees</label>
                  <div className="max-h-32 overflow-y-auto border border-slate-150 rounded-xl bg-slate-50 p-2 space-y-1">
                    {employees.map(emp => (
                      <label key={emp.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-100 rounded px-1 py-0.5">
                        <input
                          type="checkbox"
                          checked={newTaskAssigneeIds.includes(emp.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewTaskAssigneeIds(prev => [...prev, emp.id]);
                            } else {
                              setNewTaskAssigneeIds(prev => prev.filter(id => id !== emp.id));
                            }
                          }}
                          className="w-3 h-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span className="text-[10px] font-bold text-slate-700">{emp.firstName} {emp.lastName}</span>
                      </label>
                    ))}
                  </div>
                  {newTaskAssigneeIds.length > 0 && (
                    <p className="text-[9px] text-slate-400 font-semibold">{newTaskAssigneeIds.length} selected</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Est. Hours</label>
                  <input
                    type="number"
                    required
                    value={newTaskEst}
                    onChange={(e) => setNewTaskEst(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Tags (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Database, Refactor, QA"
                  value={newTaskTagString}
                  onChange={(e) => setNewTaskTagString(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    void handleDeleteTask(editingTask.id).then((removed: boolean) => {
                      if (!removed) return;
                      setIsEditTaskOpen(false);
                      setEditingTask(null);
                    });
                  }}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 transition cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditTaskOpen(false);
                      setEditingTask(null);
                    }}
                    className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* INVITE MEMBER DIALOG */}
      {isInviteOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-850" />
                <span>Invite Project Member</span>
              </h3>
              <button 
                onClick={() => { setIsInviteOpen(false); setInviteSearch(''); }}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Search User</label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={inviteSearch}
                    onChange={(e) => setInviteSearch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 pl-9 pr-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500"
                  />
                </div>
                {inviteSearch && (
                  <div className="mt-2 max-h-48 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
                    {employees
                      .filter(e => {
                        const query = inviteSearch.toLowerCase();
                        const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                        const isAlreadyMember = activeProject.members?.some(m => m.userId === e.id);
                        return !isAlreadyMember && (fullName.includes(query) || e.email.toLowerCase().includes(query));
                      })
                      .slice(0, 10)
                      .map(emp => (
                        <button
                          key={emp.id}
                          onClick={() => handleInviteMember(emp)}
                          className="w-full text-left px-3 py-2.5 hover:bg-teal-50 transition flex items-center gap-3 cursor-pointer"
                        >
                          <div className="h-7 w-7 shrink-0 rounded-lg bg-teal-50 text-teal-800 font-extrabold flex items-center justify-center text-[10px]">
                            {emp.firstName[0]}{emp.lastName[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{emp.firstName} {emp.lastName}</p>
                            <p className="text-[10px] text-slate-400 truncate">{emp.email}</p>
                          </div>
                          <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                            {emp.designation || 'Employee'}
                          </span>
                        </button>
                      ))}
                    {employees.filter(e => {
                      const query = inviteSearch.toLowerCase();
                      const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                      const isAlreadyMember = activeProject.members?.some(m => m.userId === e.id);
                      return !isAlreadyMember && (fullName.includes(query) || e.email.toLowerCase().includes(query));
                    }).length === 0 && (
                      <div className="text-center py-4 text-slate-400 text-[10px] font-semibold">
                        No users found
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="viewer">Viewer - Can view project only</option>
                  <option value="member">Member - Can view and comment</option>
                  <option value="admin">Admin - Full project access</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => { setIsInviteOpen(false); setInviteSearch(''); }}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </>
  );
}

