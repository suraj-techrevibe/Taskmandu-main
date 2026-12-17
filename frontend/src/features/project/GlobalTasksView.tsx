import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronsDown, ChevronsUp, Plus, Search } from 'lucide-react';
import type { Employee, Role, Task } from '../../types';
import type { ProjectDoc } from '../../services/project';
import * as taskApi from '../../services/task';
import * as projectApi from '../../services/project';
import { toast } from '../../services/toast';
import { formatDateOnly, TASK_STATUS_META } from './projectShared';

interface GlobalTasksViewProps {
  projects: ProjectDoc[];
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentEmployeeId?: string | null;
  currentUserName: string;
  onProjectUpdated: (project: ProjectDoc) => void;
  onOpenTask: (projectId: string, taskId: string) => void;
}

type TaskWithProject = Task & { projectId: string; projectName: string };
type TaskListView = 'tasks' | 'subtasks' | 'archived';

const COMPLETED_TASK_LIMIT = 50;

function taskKey(task: TaskWithProject): string {
  return `${task.projectId}:${task.id}`;
}

function completionTime(task: Task): number {
  return Date.parse(task.reviewedAt ?? task.completedAt ?? task.createdAt ?? '') || 0;
}

const inputClass = 'h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

export default function GlobalTasksView({ projects, employees, currentRole, currentUserId, currentEmployeeId, currentUserName, onProjectUpdated, onOpenTask }: GlobalTasksViewProps) {
  const [view, setView] = useState<TaskListView>('tasks');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('All projects');
  const [staffFilter, setStaffFilter] = useState('All staff');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [priorityFilter, setPriorityFilter] = useState('All priorities');
  const [expanded, setExpanded] = useState<string[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAssignee, setNewAssignee] = useState('');
  const [newProjectId, setNewProjectId] = useState('');
  const [newPriority, setNewPriority] = useState<Task['priority']>('Medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [newEstimate, setNewEstimate] = useState('2');
  const [standaloneTasks, setStandaloneTasks] = useState<TaskWithProject[]>([]);

  useEffect(() => {
    taskApi.listTasks(100)
      .then((tasks) => setStandaloneTasks(tasks.map((task) => ({ ...task, projectId: '', projectName: 'Standalone task' }))))
      .catch(() => toast.error('Could not load standalone tasks.'));
  }, []);

  const allTasks = useMemo<TaskWithProject[]>(
    () => [...projects.flatMap((project) => project.tasks.map((task) => ({ ...task, projectId: project._id, projectName: project.name }))), ...standaloneTasks],
    [projects, standaloneTasks],
  );
  const archivedTasks = useMemo(
    () => allTasks
      .filter((task) => task.status === 'Completed')
      .sort((left, right) => completionTime(right) - completionTime(left))
      .slice(COMPLETED_TASK_LIMIT),
    [allTasks],
  );
  const activeTasks = useMemo(() => {
    const archivedIds = new Set(archivedTasks.map(taskKey));
    return allTasks.filter((task) => !archivedIds.has(taskKey(task)));
  }, [allTasks, archivedTasks]);
  const listedTasks = view === 'archived' ? archivedTasks : activeTasks;
  const isTaskListView = view !== 'subtasks';
  const completedSubtasks = useMemo(
    () => activeTasks.flatMap((task) => task.subTasks.filter((subtask) => subtask.status === 'Completed').map((subtask) => ({ subtask, task }))),
    [activeTasks],
  );
  const employeeName = (id: string) => {
    const employee = employees.find((item) => item.id === id);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'Unassigned';
  };
  const taskStaff = (task: Task) => task.assignedToId?.map(employeeName).join(', ') || 'Unassigned';
  const canReviewTasks = ['Admin', 'Super Admin'].includes(currentRole);
  const isAssignedToMe = (task: Task) => [currentUserId, currentEmployeeId].filter(Boolean).some((id) => task.assignedToId.includes(id as string));
  const submitForReview = async (task: TaskWithProject) => {
    try {
      if (task.projectId) onProjectUpdated(await projectApi.submitProjectTaskForReview(task.projectId, task.id));
      else {
        const updated = await taskApi.submitTaskForReview(task.id);
        setStandaloneTasks((current) => current.map((item) => item.id === task.id ? { ...item, ...updated } : item));
      }
      toast.success('Task submitted for QA review.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit task for QA review.');
    }
  };
  const reviewTask = async (task: TaskWithProject, decision: 'APPROVED' | 'CHANGES_REQUESTED') => {
    const feedback = decision === 'CHANGES_REQUESTED' ? window.prompt('Add feedback for the team member:')?.trim() ?? '' : '';
    if (decision === 'CHANGES_REQUESTED' && !feedback) return;
    try {
      if (task.projectId) onProjectUpdated(await projectApi.reviewProjectTask(task.projectId, task.id, decision, feedback));
      else {
        const updated = await taskApi.reviewTask(task.id, decision, feedback);
        setStandaloneTasks((current) => current.map((item) => item.id === task.id ? { ...item, ...updated } : item));
      }
      toast.success(decision === 'APPROVED' ? 'QA passed. Task completed.' : 'QA failed. Task returned to Assigned.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save task review.');
    }
  };
  const matchingTasks = listedTasks.filter((task) => {
    const query = search.trim().toLowerCase();
    const matchesQuickStatus = statusFilter === 'All statuses'
      || statusFilter === 'Open' && task.status !== 'Completed'
      || statusFilter === 'Overdue' && task.status !== 'Completed' && !!task.dueDate && new Date(`${task.dueDate}T00:00:00`) < new Date()
      || statusFilter === 'Due this week' && !!task.dueDate && new Date(task.dueDate).getTime() - Date.now() < 7 * 86400000
      || statusFilter === 'No owner' && !task.assignedToId?.length
      || statusFilter === 'Blocked' && task.status === 'Blocked'
      || statusFilter === 'Completed' && task.status === 'Completed'
      || Object.keys(TASK_STATUS_META).includes(statusFilter) && task.status === statusFilter;
    return (!query || `${task.title} ${task.description} ${task.projectName} ${taskStaff(task)}`.toLowerCase().includes(query))
      && (projectFilter === 'All projects' || task.projectName === projectFilter)
      && (staffFilter === 'All staff' || taskStaff(task).includes(staffFilter))
      && matchesQuickStatus
      && (priorityFilter === 'All priorities' || task.priority === priorityFilter);
  });
  const filteredSubtasks = completedSubtasks.filter(({ subtask, task }) => {
    const query = search.trim().toLowerCase();
    return (!query || `${subtask.title} ${task.title} ${task.projectName} ${taskStaff(task)}`.toLowerCase().includes(query))
      && (projectFilter === 'All projects' || task.projectName === projectFilter)
      && (staffFilter === 'All staff' || taskStaff(task).includes(staffFilter));
  });
  const toggleTask = (id: string) => setExpanded((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const handleCreateTask = async (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const input = {
        title: newTitle.trim(),
        description: newDescription.trim(),
        assignedToId: newAssignee ? [newAssignee] : [],
        assignedByName: currentUserName,
        priority: newPriority,
        dueDate: newDueDate,
        estimatedHours: Number(newEstimate) || 0,
        tags: [],
      };
      if (newProjectId) {
        const project = projects.find((item) => item._id === newProjectId);
        if (!project) return;
        const updated = await projectApi.addProjectTask(newProjectId, {
          ...input,
          assignedByName: currentUserName,
        });
        onProjectUpdated(updated);
      } else {
        const created = await taskApi.createTask(input);
        setStandaloneTasks((current) => [...current, { ...created, projectId: '', projectName: 'Standalone task' }]);
      }
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewAssignee('');
      setNewProjectId('');
      setNewPriority('Medium');
      setNewDueDate('');
      setNewEstimate('2');
      toast.success('Task created successfully.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-start md:justify-between md:p-6">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{view === 'tasks' ? 'All tasks' : view === 'archived' ? 'Archived completed tasks' : 'Completed subtasks'}</h2>
          <p className="mt-1 text-xs font-semibold text-slate-400">{view === 'tasks' ? 'The newest 50 completed tasks stay visible; older completed tasks are archived automatically.' : view === 'archived' ? 'Completed tasks beyond the newest 50 are preserved here.' : 'Finished in Taskmandu, newest first. Filter by project or staff, and open one to review it in its parent task.'}</p>
        </div>
        {view === 'tasks' && <button type="button" onClick={() => setIsCreateOpen(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-800 px-4 text-xs font-black text-white shadow-sm transition hover:bg-teal-700"><Plus className="h-4 w-4" /> New task</button>}
      </div>

      <div className="flex gap-6 border-b border-slate-100 px-5 md:px-6">
        {([['tasks', 'All tasks', activeTasks.length], ['subtasks', 'Completed subtasks', completedSubtasks.length], ['archived', 'Archived', archivedTasks.length]] as const).map(([tab, label, count]) => <button key={tab} type="button" onClick={() => { setView(tab); setStatusFilter('All statuses'); }} className={`border-b-2 px-1 py-3 text-xs font-extrabold transition ${view === tab ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-400 hover:text-slate-700'}`}>{label}<span className={`ml-2 rounded-full px-2 py-0.5 ${view === tab ? 'bg-teal-50 text-teal-800' : 'bg-slate-50 text-slate-500'}`}>{count}</span></button>)}
      </div>

      {isTaskListView && <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-4 md:px-6">
        {[
          ['All', listedTasks.length],
          ['Open', listedTasks.filter((task) => task.status !== 'Completed').length],
          ['Overdue', listedTasks.filter((task) => task.status !== 'Completed' && task.dueDate && new Date(`${task.dueDate}T00:00:00`) < new Date()).length],
          ['Due this week', listedTasks.filter((task) => task.dueDate && new Date(task.dueDate).getTime() - Date.now() < 7 * 86400000).length],
          ['No owner', listedTasks.filter((task) => !task.assignedToId?.length).length],
          ['Blocked', listedTasks.filter((task) => task.status === 'Blocked').length],
          ['Completed', listedTasks.filter((task) => task.status === 'Completed').length],
        ].map(([label, count], index) => <button key={String(label)} type="button" onClick={() => setStatusFilter(label === 'All' ? 'All statuses' : String(label))} className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${((index === 0 && statusFilter === 'All statuses') || statusFilter === String(label)) ? 'border-teal-800 bg-teal-800 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800'}`}><span>{label}</span><span className="ml-2 opacity-70">{count}</span></button>)}
      </div>}

      <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-5 md:grid-cols-2 xl:grid-cols-5 md:p-6">
        <label className="relative xl:col-span-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isTaskListView ? 'Search tasks and sub-tasks' : 'Search completed subtasks...'} className={`${inputClass} w-full pl-10`} /></label>
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className={inputClass}><option>All projects</option>{projects.map((project) => <option key={project._id}>{project.name}</option>)}</select>
        <select value={staffFilter} onChange={(event) => setStaffFilter(event.target.value)} className={inputClass}><option>All staff</option>{employees.map((employee) => <option key={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select>
        {isTaskListView && <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={inputClass}><option>All statuses</option>{Object.keys(TASK_STATUS_META).map((status) => <option key={status}>{status}</option>)}</select>}
        {isTaskListView && <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className={inputClass}><option>All priorities</option>{['Low', 'Medium', 'High', 'Critical'].map((priority) => <option key={priority}>{priority}</option>)}</select>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 text-xs font-semibold text-slate-400 md:px-6"><span>Showing {isTaskListView ? matchingTasks.length : filteredSubtasks.length} matching · {isTaskListView ? listedTasks.length : completedSubtasks.length} total</span>{isTaskListView && <div className="flex gap-2"><button type="button" onClick={() => setExpanded(matchingTasks.map((task) => task.id))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><ChevronsDown className="mr-1 inline h-3.5 w-3.5" />Expand all</button><button type="button" onClick={() => setExpanded([])} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><ChevronsUp className="mr-1 inline h-3.5 w-3.5" />Collapse all</button></div>}</div>

      {isTaskListView ? (
        <div className="overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[minmax(420px,1fr)_180px_150px_150px] bg-slate-50 px-5 py-3 text-[10px] font-black uppercase tracking-wide text-slate-500 md:px-6">
            <span>Task</span><span>Staff</span><span>Status</span><span>Due ↑</span>
          </div>
          {matchingTasks.map((task) => {
            const isExpanded = expanded.includes(task.id);
            const canSubmit = isAssignedToMe(task)
              && !['Awaiting Review', 'Completed', 'Cancelled'].includes(task.status)
              && task.reviewStatus !== 'PENDING';
            const canReview = canReviewTasks && task.reviewStatus === 'PENDING';
            return (
              <div key={`${task.projectId}-${task.id}`} className="grid min-w-[760px] grid-cols-[minmax(420px,1fr)_180px_150px_150px] border-t border-slate-100 px-5 py-4 md:px-6">
                <div>
                  <button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-left text-sm font-extrabold leading-5 text-slate-900 hover:text-teal-800">{task.title}</button>
                  <div className="mt-1 text-xs font-semibold text-slate-400">{task.projectName}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-400">
                    <span className={`rounded-lg border px-2 py-1 ${task.priority === 'Critical' ? 'border-rose-200 bg-rose-50 text-rose-700' : task.priority === 'High' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>{task.priority}</span>
                    {task.subTasks.length > 0 && <button type="button" onClick={() => toggleTask(task.id)} className="font-extrabold text-teal-800 hover:text-teal-700">{isExpanded ? <ChevronDown className="mr-1 inline h-3 w-3" /> : <ChevronRight className="mr-1 inline h-3 w-3" />}{task.subTasks.length} sub-tasks</button>}
                    <span>{task.comments.length} comments</span><span>{task.estimatedHours}h</span>
                    {task.reviewStatus === 'PENDING' && <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-amber-800">Awaiting QA</span>}
                  </div>
                  {(canSubmit || canReview) && <div className="mt-3 flex flex-wrap gap-2">
                    {canSubmit && <button type="button" onClick={() => void submitForReview(task)} className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-[10px] font-black text-teal-800 hover:bg-teal-100">Submit for QA</button>}
                    {canReview && <>
                      <button type="button" onClick={() => void reviewTask(task, 'APPROVED')} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-black text-emerald-800 hover:bg-emerald-100">QA Pass</button>
                      <button type="button" onClick={() => void reviewTask(task, 'CHANGES_REQUESTED')} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-black text-rose-800 hover:bg-rose-100">QA Fail</button>
                    </>}
                  </div>}
                  {task.reviewFeedback && <p className="mt-2 text-[10px] font-semibold text-rose-700">QA feedback: {task.reviewFeedback}</p>}
                  {isExpanded && <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-600">
                    {task.subTasks.map((subtask) => <div key={subtask.id} className="flex items-center gap-2 py-1"><span className={`h-2 w-2 rounded-full ${subtask.status === 'Completed' ? 'bg-emerald-500' : 'bg-slate-300'}`} />{subtask.title}</div>)}
                    {task.reviewHistory?.map((entry) => <div key={entry.id} className="py-1">{entry.action.replace('_', ' ')} · {entry.actorName} · {formatDateOnly(entry.createdAt)}{entry.feedback && <div className="text-rose-700">{entry.feedback}</div>}</div>)}
                  </div>}
                </div>
                <div className="self-center text-xs font-semibold text-slate-600">{taskStaff(task)}</div>
                <div className="self-center"><span className={`rounded-lg border px-2 py-1 text-[10px] font-black ${TASK_STATUS_META[task.status]?.soft ?? 'border-slate-200 bg-slate-50 text-slate-600'}`}>{task.status}</span></div>
                <div className="self-center text-xs font-semibold text-slate-500">{formatDateOnly(task.dueDate)}</div>
              </div>
            );
          })}
        </div>
      ) : <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 md:p-6 xl:grid-cols-3">{filteredSubtasks.map(({ subtask, task }) => <article key={`${task.id}-${subtask.id}`} className="rounded-2xl border border-slate-100 p-4 shadow-xs"><div className="flex gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-sm font-black text-teal-800">✓</div><div className="min-w-0"><button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-left text-sm font-extrabold leading-5 text-slate-900 hover:text-teal-800">{subtask.title}</button><p className="mt-1 text-xs font-semibold text-slate-400">{task.projectName}</p></div></div><div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs font-semibold leading-5 text-slate-600"><span className="text-slate-400">Parent task · </span>{task.title}</div><p className="mt-3 text-xs font-semibold text-slate-500"><span className="text-slate-400">Staff · </span>{taskStaff(task)}</p><div className="mt-4 flex items-center justify-between text-xs font-extrabold"><span className="text-teal-800">Completed · {subtask.completedAt ? formatDateOnly(subtask.completedAt) : 'Date not recorded'}</span><button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-teal-800 hover:text-teal-700">Review</button></div></article>)}</div>}
      {isCreateOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="Create new task">
        <form onSubmit={handleCreateTask} className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl md:p-6">
          <div><h3 className="text-lg font-extrabold tracking-tight text-slate-900">Create new task</h3><p className="mt-1 text-xs font-semibold text-slate-400">Choose a project or leave it standalone. Tasks must pass QA before completion.</p></div>
          <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Task title<input required value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="What needs to be done?" className={`${inputClass} mt-1.5 w-full`} /></label>
          <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Description<textarea value={newDescription} onChange={(event) => setNewDescription(event.target.value)} rows={3} placeholder="Add context or acceptance criteria..." className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100" /></label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Project<select value={newProjectId} onChange={(event) => setNewProjectId(event.target.value)} className={`${inputClass} mt-1.5 w-full`}><option value="">Standalone task</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label><label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Assignee<select value={newAssignee} onChange={(event) => setNewAssignee(event.target.value)} className={`${inputClass} mt-1.5 w-full`}><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select></label><label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Priority<select value={newPriority} onChange={(event) => setNewPriority(event.target.value as Task['priority'])} className={`${inputClass} mt-1.5 w-full`}>{['Low', 'Medium', 'High', 'Critical'].map((priority) => <option key={priority}>{priority}</option>)}</select></label><label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Due date<input type="date" value={newDueDate} onChange={(event) => setNewDueDate(event.target.value)} className={`${inputClass} mt-1.5 w-full`} /></label><label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Estimated hours<input type="number" min="0" step="0.5" value={newEstimate} onChange={(event) => setNewEstimate(event.target.value)} className={`${inputClass} mt-1.5 w-full`} /></label></div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setIsCreateOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={creating} type="submit" className="rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-black text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">{creating ? 'Creating...' : 'Create task'}</button></div>
        </form>
      </div>}
    </section>
  );
}
