import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronsDown, ChevronsUp, Plus, Search } from 'lucide-react';
import type { Employee, Task } from '../../types';
import type { ProjectDoc } from '../../services/project';
import { formatDateOnly, TASK_STATUS_META } from './projectShared';

interface GlobalTasksViewProps {
  projects: ProjectDoc[];
  employees: Employee[];
  onOpenTask: (projectId: string, taskId: string) => void;
}

type TaskWithProject = Task & { projectId: string; projectName: string };

const inputClass = 'h-12 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100';

export default function GlobalTasksView({ projects, employees, onOpenTask }: GlobalTasksViewProps) {
  const [view, setView] = useState<'tasks' | 'subtasks'>('tasks');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('All projects');
  const [staffFilter, setStaffFilter] = useState('All staff');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [priorityFilter, setPriorityFilter] = useState('All priorities');
  const [expanded, setExpanded] = useState<string[]>([]);

  const allTasks = useMemo<TaskWithProject[]>(
    () => projects.flatMap((project) => project.tasks.map((task) => ({ ...task, projectId: project._id, projectName: project.name }))),
    [projects],
  );
  const completedSubtasks = useMemo(
    () => allTasks.flatMap((task) => task.subTasks.filter((subtask) => subtask.status === 'Completed').map((subtask) => ({ subtask, task }))),
    [allTasks],
  );
  const employeeName = (id: string) => {
    const employee = employees.find((item) => item.id === id);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'Unassigned';
  };
  const taskStaff = (task: Task) => task.assignedToId?.map(employeeName).join(', ') || 'Unassigned';
  const matchingTasks = allTasks.filter((task) => {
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

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 md:flex-row md:items-start md:justify-between md:p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{view === 'tasks' ? 'All tasks' : 'Completed subtasks'}</h2>
          <p className="mt-1 text-sm text-slate-500">{view === 'tasks' ? 'Every task from your Taskmandu projects with its sub-tasks, plus standalone tasks.' : 'Finished in Taskmandu, newest first. Filter by project or staff, and open one to review it in its parent task.'}</p>
        </div>
        {view === 'tasks' && <button type="button" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"><Plus className="h-4 w-4" /> New task</button>}
      </div>

      {view === 'tasks' && <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-4 md:px-6">
        {[
          ['All', allTasks.length],
          ['Open', allTasks.filter((task) => task.status !== 'Completed').length],
          ['Overdue', allTasks.filter((task) => task.status !== 'Completed' && task.dueDate && new Date(`${task.dueDate}T00:00:00`) < new Date()).length],
          ['Due this week', allTasks.filter((task) => task.dueDate && new Date(task.dueDate).getTime() - Date.now() < 7 * 86400000).length],
          ['No owner', allTasks.filter((task) => !task.assignedToId?.length).length],
          ['Blocked', allTasks.filter((task) => task.status === 'Blocked').length],
          ['Completed', allTasks.filter((task) => task.status === 'Completed').length],
        ].map(([label, count], index) => <button key={String(label)} type="button" onClick={() => setStatusFilter(label === 'All' ? 'All statuses' : String(label))} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${index === 0 && statusFilter === 'All statuses' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}><span>{label}</span><span className="ml-2 opacity-70">{count}</span></button>)}
      </div>}

      <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-5 md:grid-cols-2 xl:grid-cols-5 md:p-6">
        <label className="relative xl:col-span-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={view === 'tasks' ? 'Search tasks and sub-tasks' : 'Search completed subtasks...'} className={`${inputClass} w-full pl-10`} /></label>
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className={inputClass}><option>All projects</option>{projects.map((project) => <option key={project._id}>{project.name}</option>)}</select>
        <select value={staffFilter} onChange={(event) => setStaffFilter(event.target.value)} className={inputClass}><option>All staff</option>{employees.map((employee) => <option key={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select>
        {view === 'tasks' && <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={inputClass}><option>All statuses</option>{Object.keys(TASK_STATUS_META).map((status) => <option key={status}>{status}</option>)}</select>}
        {view === 'tasks' && <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className={inputClass}><option>All priorities</option>{['Low', 'Medium', 'High', 'Critical'].map((priority) => <option key={priority}>{priority}</option>)}</select>}
      </div>

      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 text-sm text-slate-500 md:px-6"><span>Showing {view === 'tasks' ? matchingTasks.length : filteredSubtasks.length} matching · {view === 'tasks' ? allTasks.length : completedSubtasks.length} total</span>{view === 'tasks' && <div className="flex gap-2"><button type="button" onClick={() => setExpanded(matchingTasks.map((task) => task.id))} className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-600 hover:bg-slate-50"><ChevronsDown className="mr-1 inline h-4 w-4" />Expand all</button><button type="button" onClick={() => setExpanded([])} className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-600 hover:bg-slate-50"><ChevronsUp className="mr-1 inline h-4 w-4" />Collapse all</button></div>}</div>

      {view === 'tasks' ? <div className="overflow-x-auto"><div className="grid min-w-[760px] grid-cols-[minmax(420px,1fr)_180px_150px_150px] bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 md:px-6"><span>Task</span><span>Staff</span><span>Status</span><span>Due ↑</span></div>{matchingTasks.map((task) => { const isExpanded = expanded.includes(task.id); return <div key={`${task.projectId}-${task.id}`} className="grid min-w-[760px] grid-cols-[minmax(420px,1fr)_180px_150px_150px] border-t border-slate-100 px-5 py-5 md:px-6"><div><button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-left text-base font-semibold leading-6 text-slate-900 hover:text-indigo-700">{task.title}</button><div className="mt-1 text-sm text-slate-500">{task.projectName}</div><div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400"><span className={`rounded-full border px-2 py-1 ${task.priority === 'Critical' ? 'border-rose-200 bg-rose-50 text-rose-700' : task.priority === 'High' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>{task.priority}</span>{task.subTasks.length > 0 && <button type="button" onClick={() => toggleTask(task.id)} className="font-semibold text-indigo-600 hover:text-indigo-800">{isExpanded ? <ChevronDown className="mr-1 inline h-3 w-3" /> : <ChevronRight className="mr-1 inline h-3 w-3" />}{task.subTasks.length} sub-tasks</button>}<span>{task.comments.length} comments</span><span>{task.estimatedHours}h</span></div>{isExpanded && <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{task.subTasks.map((subtask) => <div key={subtask.id} className="flex items-center gap-2 py-1"><span className={`h-2 w-2 rounded-full ${subtask.status === 'Completed' ? 'bg-emerald-500' : 'bg-slate-300'}`} />{subtask.title}</div>)}</div>}</div><div className="self-center text-sm text-slate-600">{taskStaff(task)}</div><div className="self-center"><span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${TASK_STATUS_META[task.status]?.soft ?? 'border-slate-200 bg-slate-50 text-slate-600'}`}>{task.status}</span></div><div className="self-center text-sm text-slate-600">{formatDateOnly(task.dueDate)}</div></div>; })}</div> : <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 md:p-6 xl:grid-cols-3">{filteredSubtasks.map(({ subtask, task }) => <article key={`${task.id}-${subtask.id}`} className="rounded-2xl border border-slate-200 p-5 shadow-sm"><div className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">✓</div><div className="min-w-0"><button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-left text-base font-semibold leading-6 text-slate-900 hover:text-indigo-700">{subtask.title}</button><p className="mt-1 text-sm text-slate-500">{task.projectName}</p></div></div><div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-5 text-slate-600"><span className="text-slate-400">Parent task · </span>{task.title}</div><p className="mt-4 text-sm text-slate-500"><span className="text-slate-400">Staff · </span>{taskStaff(task)}</p><div className="mt-5 flex items-center justify-between text-sm font-semibold"><span className="text-emerald-700">Completed · {subtask.completedAt ? formatDateOnly(subtask.completedAt) : 'Date not recorded'}</span><button type="button" onClick={() => onOpenTask(task.projectId, task.id)} className="text-indigo-600 hover:text-indigo-800">Review</button></div></article>)}</div>}
    </section>
  );
}
