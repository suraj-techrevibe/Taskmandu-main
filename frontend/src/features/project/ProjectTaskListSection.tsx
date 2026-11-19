import { ChevronRight, ListChecks, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Employee, Task } from '../../types';
import type { Project } from './projectTypes';
import { getTaskMemberOptions } from './projectShared';

interface ProjectTaskListSectionProps {
  project: Project;
  employees: Employee[];
  canFilterByMember: boolean;
  onOpenTask: (taskId: string) => void;
}

export default function ProjectTaskListSection({ project, employees, canFilterByMember, onOpenTask }: ProjectTaskListSectionProps) {
  const [memberFilter, setMemberFilter] = useState('All');
  const [showAll, setShowAll] = useState(false);
  const taskMembers = useMemo(() => getTaskMemberOptions(project.tasks, employees), [employees, project.tasks]);

  useEffect(() => {
    const selectedMemberStillHasTasks = taskMembers.some(({ employee }) => employee.id === memberFilter);
    if ((!canFilterByMember || !selectedMemberStillHasTasks) && memberFilter !== 'All') {
      setMemberFilter('All');
      setShowAll(false);
    }
  }, [canFilterByMember, memberFilter, taskMembers]);

  const visibleTasks = useMemo(() => {
    const filtered = project.tasks.filter((task) =>
      memberFilter === 'All' || (task.assignedToId ?? []).includes(memberFilter),
    );
    return showAll ? filtered : filtered.slice(0, 10);
  }, [memberFilter, project.tasks, showAll]);

  const hasMoreTasks = project.tasks.filter((task) =>
    memberFilter === 'All' || (task.assignedToId ?? []).includes(memberFilter),
  ).length > 10;

  const employeeName = (id: string) => {
    const employee = employees.find((item) => item.id === id);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown member';
  };

  return (
    <div className="space-y-4 animate-fadeIn text-left">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project Task List</h4>
          <p className="text-[10px] text-slate-400 font-bold">Open a task to view its full details, comments, and subtasks.</p>
        </div>
        {canFilterByMember && (
        <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-black text-slate-600">
          <Users className="h-3 w-3 text-slate-400" />
          <span className="sr-only">Filter tasks by team member</span>
          <select
            value={memberFilter}
            onChange={(event) => { setMemberFilter(event.target.value); setShowAll(false); }}
            className="max-w-44 bg-transparent font-black outline-none"
            aria-label="Filter tasks by team member"
          >
            <option value="All">All assigned members ({project.tasks.length})</option>
            {taskMembers.map(({ employee, taskCount }) => (
              <option key={employee.id} value={employee.id}>
                {employee.firstName} {employee.lastName} ({taskCount})
              </option>
            ))}
          </select>
        </label>
        )}
      </div>

      {visibleTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
          <ListChecks className="mx-auto mb-2 h-6 w-6 text-slate-300" />
          <p className="text-xs font-semibold text-slate-400">No tasks match this team member.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
          {visibleTasks.map((task: Task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onOpenTask(task.id)}
              className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-teal-50/50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-teal-300"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
                <ListChecks className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-slate-900">{task.title}</span>
                <span className="mt-0.5 block truncate text-[10px] font-semibold text-slate-400">
                  {(task.assignedToId ?? []).length > 0
                    ? task.assignedToId.map(employeeName).join(', ')
                    : 'Unassigned'}
                </span>
              </span>
              <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-black text-slate-600 sm:inline-block">
                {task.status}
              </span>
              <span className="text-[10px] font-bold text-slate-400">{task.dueDate || 'No due date'}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
            </button>
          ))}
        </div>
      )}

      {hasMoreTasks && (
        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          className="mx-auto block rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-[10px] font-black text-teal-800 transition hover:bg-teal-100"
        >
          {showAll ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
}
