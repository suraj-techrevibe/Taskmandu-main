import { ChevronRight, ClipboardCheck, Edit2, ListTodo, Plus, RotateCcw, Trash2, Users, X } from 'lucide-react';
import type { Employee, Task } from '../../types';
import { formatTimestamp, getTaskMemberOptions, isTaskReadyForReview } from './projectShared';

type TaskManagementContext = Record<string, any> & {
  employees: Employee[];
  visibleProjectTasks: Task[];
};

export default function ProjectTaskManagementSection({ context }: { context: Record<string, any> }) {
  const { employees, currentUserId, currentEmployeeId, workspaceTab, setIsAddTaskOpen, newTaskComment, setNewTaskComment, activeTaskId, setActiveTaskId, taskMemberFilter, setTaskMemberFilter, activeSubTaskTaskId, setActiveSubTaskTaskId, newSubTaskTitle, setNewSubTaskTitle, canReviewTasks, canFilterTasksByMember, activeProject, visibleProjectTasks, handleUpdateTaskStatus, handleSubmitTaskReview, handleReviewTask, handleOpenEditTask, handleDeleteTask, handleAddCommentToTask, handleAddSubTask, handleUpdateSubTaskStatus, handleDeleteSubTask, getPriorityBadgeColor } = context as TaskManagementContext;
  const taskMembers = getTaskMemberOptions(activeProject?.tasks ?? [], employees);
  return (
    <>
              {/* TAB 4: TASK MANAGEMENT */}
              {workspaceTab === 'tasks' && (
                <div className="space-y-4 animate-fadeIn text-left">
                  
                  {/* Task Actions header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project-Scoped Task Board</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Manage, review comments, and assign tasks specifically for this project.</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {canFilterTasksByMember && (
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-black text-slate-600">
                          <Users className="h-3 w-3 text-slate-400" />
                          <span className="sr-only">Filter tasks by team member</span>
                          <select
                            value={taskMemberFilter}
                            onChange={(event) => setTaskMemberFilter(event.target.value)}
                            className="max-w-32 bg-transparent font-black outline-none"
                            aria-label="Filter tasks by team member"
                          >
                            <option value="All">All assigned members ({activeProject?.tasks.length ?? 0})</option>
                            {taskMembers.map(({ employee, taskCount }) => (
                              <option key={employee.id} value={employee.id}>
                                {employee.firstName} {employee.lastName} ({taskCount})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <button
                        onClick={() => setIsAddTaskOpen(true)}
                        className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Create Task</span>
                      </button>
                    </div>
                  </div>

                  {/* Scoped Task Lists */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[380px] overflow-y-auto pr-1">
                    {visibleProjectTasks.map(task => {
                      const assigneeNames = (task.assignedToId || []).map(id => {
                        const emp = employees.find(e => e.id === id);
                        return emp ? `${emp.firstName} ${emp.lastName}` : '';
                      }).filter(Boolean);
                      const isTaskSelected = activeTaskId === task.id;

                      return (
                        <div 
                          key={task.id}
                          className={`p-4 rounded-xl border text-left transition flex flex-col gap-3 ${
                            isTaskSelected 
                              ? 'bg-teal-50/20 border-teal-200 ring-1 ring-teal-100' 
                              : 'bg-slate-50/20 border-slate-150 hover:bg-slate-50/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`text-[8px] px-2 py-0.5 rounded border uppercase font-black ${getPriorityBadgeColor(task.priority)}`}>
                              {task.priority} Priority
                            </span>

                            <div className="flex items-center gap-1.5">
                              {/* Dropdown status switcher */}
                              <select
                                value={task.status}
                                onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value as any)}
                                disabled={task.status === 'Awaiting Review' || task.status === 'Completed'}
                                className="text-[9px] font-extrabold bg-white border border-slate-200 px-1.5 py-0.5 rounded focus:outline-none"
                              >
                                <option value="Assigned">Assigned</option>
                                <option value="In Progress">In Progress</option>
                                {task.status === 'Awaiting Review' && <option value="Awaiting Review">Awaiting Review</option>}
                                <option value="Blocked">Blocked</option>
                                <option value="Cancelled">Cancelled</option>
                                {task.status === 'Completed' && <option value="Completed">Completed</option>}
                              </select>

                              <button
                                onClick={() => handleOpenEditTask(task)}
                                className="p-1 bg-white hover:bg-slate-100 text-slate-400 hover:text-teal-850 rounded border border-slate-150 transition shrink-0 cursor-pointer"
                                title="Edit Task"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>

                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                className="p-1 bg-white hover:bg-rose-50 hover:border-rose-150 text-slate-400 hover:text-rose-600 rounded border border-slate-150 transition shrink-0 cursor-pointer"
                                title="Delete Task"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <h5 className="font-extrabold text-xs text-slate-900 leading-snug">{task.title}</h5>
                            <p className="text-[11px] text-slate-500 font-semibold line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          </div>

                          {/* Assignee Details */}
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase border-t border-slate-100 pt-2.5">
                            <span>Assignee: {assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Unassigned'}</span>
                            <span className="text-slate-500">Due: {task.dueDate}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {task.status === 'Awaiting Review' && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[9px] font-black text-amber-800">
                                <ClipboardCheck className="h-3 w-3" /> Awaiting review
                              </span>
                            )}
                            {task.reviewStatus === 'CHANGES_REQUESTED' && task.reviewFeedback && (
                              <span className="rounded-lg border border-rose-100 bg-rose-50 px-2 py-1 text-[9px] font-semibold text-rose-700">
                                <span className="font-black">Feedback:</span> {task.reviewFeedback}
                              </span>
                            )}
                            {[currentUserId, currentEmployeeId].filter(Boolean).some((id) => (task.assignedToId ?? []).includes(id as string)) && isTaskReadyForReview(task) && (
                              <button
                                type="button"
                                onClick={() => void handleSubmitTaskReview(task.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[9px] font-black text-teal-800 hover:bg-teal-100"
                              >
                                <ClipboardCheck className="h-3 w-3" /> Submit work for QA
                              </button>
                            )}
                            {canReviewTasks && task.status === 'Awaiting Review' && task.reviewStatus === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleReviewTask(task.id, 'APPROVED')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-black text-emerald-800 hover:bg-emerald-100"
                                >
                                  <ClipboardCheck className="h-3 w-3" /> QA Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleReviewTask(task.id, 'CHANGES_REQUESTED')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[9px] font-black text-rose-800 hover:bg-rose-100"
                                >
                                  <RotateCcw className="h-3 w-3" /> QA Fail
                                </button>
                              </>
                            )}
                          </div>

                          {/* Sub-Tasks Section */}
                          <div className="border-t border-slate-100 pt-2">
                            <div className="flex items-center justify-between mb-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveSubTaskTaskId(activeSubTaskTaskId === task.id ? null : task.id)}
                                className="text-[10px] font-extrabold text-teal-850 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
                              >
                                <ListTodo className="w-3 h-3" />
                                <span>Sub-Tasks ({task.subTasks?.length || 0})</span>
                                <ChevronRight className={`w-3 h-3 transition ${activeSubTaskTaskId === task.id ? 'rotate-90' : ''}`} />
                              </button>
                              {activeSubTaskTaskId === task.id && (
                                <button
                                  type="button"
                                  onClick={() => { setActiveSubTaskTaskId(task.id); setNewSubTaskTitle(''); }}
                                  className="text-[9px] font-bold text-teal-850 hover:text-teal-700 cursor-pointer"
                                >
                                  + Add
                                </button>
                              )}
                            </div>

                            {/* Sub-Tasks List */}
                            {activeSubTaskTaskId === task.id && (
                              <div className="space-y-1.5 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-150 animate-fadeIn">
                                {(task.subTasks || []).map(subTask => (
                                  <div key={subTask.id} className="flex items-center gap-2 p-1.5 bg-white rounded border border-slate-100">
                                    <input
                                      type="checkbox"
                                      checked={subTask.status === 'Completed'}
                                      onChange={(e) => handleUpdateSubTaskStatus(task.id, subTask.id, e.target.checked ? 'Completed' : 'In Progress')}
                                      className="w-3 h-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                                    />
                                    <span className={`flex-1 text-[10px] font-semibold ${subTask.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                                      {subTask.title}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSubTask(task.id, subTask.id)}
                                      className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                ))}

                                {/* Add Sub-Task Form */}
                                <form onSubmit={(e) => handleAddSubTask(e, task.id)} className="flex gap-1.5 pt-1 border-t border-slate-150">
                                  <input
                                    type="text"
                                    required
                                    placeholder="New sub-task..."
                                    value={newSubTaskTitle}
                                    onChange={(e) => setNewSubTaskTitle(e.target.value)}
                                    className="flex-1 bg-white border border-slate-150 px-2 py-1 rounded text-[10px] font-semibold focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="px-2 py-1 bg-teal-850 hover:bg-teal-750 text-white rounded text-[10px] font-bold transition cursor-pointer"
                                  >
                                    Add
                                  </button>
                                </form>
                              </div>
                            )}
                          </div>

                          {/* Expand Comment Drawer */}
                          <div className="border-t border-slate-100 pt-2 flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveTaskId(isTaskSelected ? null : task.id)}
                              className="text-[10px] font-extrabold text-teal-850 hover:text-teal-700 flex items-center gap-1 cursor-pointer self-start"
                            >
                              <span>Comments ({task.comments?.length || 0})</span>
                              <ChevronRight className={`w-3.5 h-3.5 transition ${isTaskSelected ? 'rotate-90' : ''}`} />
                            </button>

                            {/* Comments Expanded inside task card */}
                            {isTaskSelected && (
                              <div className="space-y-2 mt-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-150 animate-fadeIn">
                                <div className="space-y-2 max-h-24 overflow-y-auto">
                                  {(task.comments || []).map(com => (
                                    <div key={com.id} className="text-[10px] border-b border-slate-100 pb-1.5 last:border-0">
                                      <div className="flex items-center justify-between text-[8px] font-black uppercase text-slate-400 mb-0.5">
                                        <span>{com.authorName} ({com.authorRole})</span>
                                        <span>{formatTimestamp(com.createdAt)}</span>
                                      </div>
                                      <p className="font-semibold text-slate-700 leading-normal">{com.text}</p>
                                    </div>
                                  ))}

                                  {(task.comments || []).length === 0 && (
                                    <p className="text-[10px] text-slate-400 font-semibold text-center py-1">No comments yet.</p>
                                  )}
                                </div>

                                <form onSubmit={(e) => handleAddCommentToTask(e, task.id)} className="flex gap-1.5 pt-1.5 border-t border-slate-150">
                                  <input
                                    type="text"
                                    required
                                    placeholder="Write a comment..."
                                    value={newTaskComment}
                                    onChange={(e) => setNewTaskComment(e.target.value)}
                                    className="flex-1 bg-white border border-slate-150 px-2 py-1 rounded text-[10px] font-semibold focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="px-2.5 py-1 bg-teal-850 hover:bg-teal-750 text-white rounded text-[10px] font-bold transition cursor-pointer"
                                  >
                                    Add
                                  </button>
                                </form>
                              </div>
                            )}
                          </div>

                        </div>
                      );
                    })}

                    {visibleProjectTasks.length === 0 && (
                      <div className="col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">{taskMemberFilter === 'All' ? 'No tasks are scoped specifically to this project yet.' : 'No tasks found for this team member.'}</p>
                      </div>
                    )}
                  </div>

                </div>
              )}


    </>
  );
}

