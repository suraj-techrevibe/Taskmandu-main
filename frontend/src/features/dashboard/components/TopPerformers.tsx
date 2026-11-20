import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, FileText, Info, MoreVertical, Calendar } from 'lucide-react';
import { Employee, Task } from '../../../types';

type TimeFilter = '1d' | '7d' | '1m' | '1y' | 'All';

interface TopPerformersProps {
  employees: Employee[];
  tasks: Task[];
  selectedTimeFilter: TimeFilter;
  setSelectedTimeFilter: (filter: TimeFilter) => void;
  activePerformerId: string | null;
  setActivePerformerId: (id: string | null) => void;
  onNavigateTab?: (tabId: string) => void;
}

interface PerformanceMetrics {
  assigned: number;
  completed: number;
  onTime: number;
  overdue: number;
  completionRate: number;
  onTimeRate: number;
  score: number;
}

const FILTERS: TimeFilter[] = ['1d', '7d', '1m', '1y', 'All'];
const COLORS = [
  'bg-teal-50 text-teal-800',
  'bg-indigo-50 text-indigo-800',
  'bg-emerald-50 text-emerald-800',
  'bg-violet-50 text-violet-800',
  'bg-amber-50 text-amber-800',
  'bg-rose-50 text-rose-800',
];

function startOfFilter(filter: TimeFilter, now: Date): Date | null {
  if (filter === 'All') return null;
  const start = new Date(now);
  if (filter === '1d') start.setHours(0, 0, 0, 0);
  if (filter === '7d') start.setDate(start.getDate() - 6);
  if (filter === '1m') start.setMonth(start.getMonth() - 1);
  if (filter === '1y') start.setFullYear(start.getFullYear() - 1);
  start.setHours(0, 0, 0, 0);
  return start;
}

function taskIsInPeriod(task: Task, filter: TimeFilter, now: Date): boolean {
  const start = startOfFilter(filter, now);
  if (!start) return true;
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const activityDates = [
    task.createdAt ? new Date(task.createdAt) : null,
    task.completedAt ? new Date(task.completedAt) : null,
  ];
  const dueDate = new Date(`${task.dueDate}T23:59:59`);
  return activityDates.some((date) => date && !Number.isNaN(date.getTime()) && date >= start && date <= endOfToday)
    || (!Number.isNaN(dueDate.getTime()) && dueDate >= start && dueDate <= endOfToday);
}

function getMetrics(tasks: Task[], employeeId: string): PerformanceMetrics {
  const assignedTasks = tasks.filter((task) => task.assignedToId.includes(employeeId));
  const completedTasks = assignedTasks.filter((task) => task.status === 'Completed');
  const onTimeTasks = completedTasks.filter((task) => {
    if (!task.completedAt) return false;
    const completedAt = new Date(task.completedAt).getTime();
    const deadline = new Date(`${task.dueDate}T23:59:59`).getTime();
    return !Number.isNaN(completedAt) && !Number.isNaN(deadline) && completedAt <= deadline;
  });
  const now = new Date();
  const overdueTasks = assignedTasks.filter((task) => (
    task.status !== 'Completed' &&
    task.status !== 'Cancelled' &&
    new Date(`${task.dueDate}T23:59:59`).getTime() < now.getTime()
  ));
  const completionRate = assignedTasks.length ? completedTasks.length / assignedTasks.length : 0;
  const onTimeRate = completedTasks.length ? onTimeTasks.length / completedTasks.length : 0;
  const overdueRate = assignedTasks.length ? overdueTasks.length / assignedTasks.length : 0;
  const score = assignedTasks.length
    ? Math.round(completionRate * 50 + onTimeRate * 40 + (1 - overdueRate) * 10)
    : 0;
  return {
    assigned: assignedTasks.length,
    completed: completedTasks.length,
    onTime: onTimeTasks.length,
    overdue: overdueTasks.length,
    completionRate,
    onTimeRate,
    score,
  };
}

export default function TopPerformers({
  employees,
  tasks,
  selectedTimeFilter,
  setSelectedTimeFilter,
  activePerformerId,
  setActivePerformerId,
  onNavigateTab,
}: TopPerformersProps) {
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const now = new Date();
  const periodTasks = useMemo(
    () => tasks.filter((task) => taskIsInPeriod(task, selectedTimeFilter, now)),
    [tasks, selectedTimeFilter, now.getTime()],
  );
  const performers = useMemo(() => employees
    .map((employee) => ({ employee, metrics: getMetrics(periodTasks, employee.id) }))
    .filter(({ metrics }) => metrics.assigned > 0)
    .sort((a, b) => b.metrics.score - a.metrics.score || b.metrics.onTime - a.metrics.onTime || b.metrics.completed - a.metrics.completed)
    .slice(0, 6), [employees, periodTasks]);

  const handleActionClick = (tabId: string) => {
    setActivePerformerId(null);
    if (onNavigateTab) onNavigateTab(tabId);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
      <div className="flex flex-col gap-3 mb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Top Performers</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Task completion and deadline performance</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button type="button" onClick={() => setShowHowItWorks((shown) => !shown)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-expanded={showHowItWorks}>
            <Info className="h-3.5 w-3.5" />
            How this works
          </button>
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px]">
            {FILTERS.map((filter) => (
              <button key={filter} type="button" onClick={() => setSelectedTimeFilter(filter)} className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${selectedTimeFilter === filter ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}>
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {showHowItWorks && (
        <div className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-[10px] text-indigo-900">
          <p className="font-black uppercase tracking-wider">Performance score</p>
          <p className="mt-1 leading-relaxed">50% completion rate + 40% on-time completion rate + 10% for avoiding overdue work. Completed tasks are on time when finished by 11:59 PM on their due date. The selected period includes tasks created, completed, or due during that period.</p>
        </div>
      )}

      {performers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <p className="text-xs font-bold text-slate-600">No task performance data for this period.</p>
          <p className="mt-1 text-[10px] text-slate-400">Assign tasks or choose a wider time range to see rankings.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {performers.map(({ employee, metrics }, idx) => {
            const initials = `${employee.firstName[0] ?? ''}${employee.lastName[0] ?? ''}`;
            return (
              <div key={employee.id} className="relative flex items-center justify-between gap-3 p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 hover:border-slate-200 transition">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center font-black text-xs border border-slate-100 shadow-2xs ${COLORS[idx % COLORS.length]}`}>
                    {initials}
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold text-slate-900 leading-none">{employee.firstName} {employee.lastName}</p>
                      <span className="text-[9px] font-black text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded">{metrics.score}% score</span>
                    </div>
                    <p className="truncate text-[10px] text-slate-400 font-semibold mt-1">{employee.designation} &bull; {employee.email}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9px] font-bold">
                      <span className="inline-flex items-center gap-1 text-slate-600"><CheckCircle2 className="h-3 w-3 text-emerald-500" />{metrics.completed}/{metrics.assigned} done</span>
                      <span className="inline-flex items-center gap-1 text-slate-600"><Clock3 className="h-3 w-3 text-indigo-500" />{Math.round(metrics.onTimeRate * 100)}% on time</span>
                      {metrics.overdue > 0 && <span className="inline-flex items-center gap-1 text-rose-600"><AlertTriangle className="h-3 w-3" />{metrics.overdue} overdue</span>}
                    </div>
                  </div>
                </div>

                <div className="relative shrink-0">
                  <button type="button" aria-label={`Actions for ${employee.firstName} ${employee.lastName}`} onClick={() => setActivePerformerId(activePerformerId === employee.id ? null : employee.id)} className="p-1 text-slate-450 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  {activePerformerId === employee.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setActivePerformerId(null)} />
                      <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-150 rounded-xl shadow-lg py-1.5 z-20 animate-fadeIn text-left">
                        <button type="button" onClick={() => handleActionClick('projects')} className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"><FileText className="w-3.5 h-3.5 text-violet-500" />Assign Project Task</button>
                        <button type="button" onClick={() => handleActionClick('roster')} className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"><Calendar className="w-3.5 h-3.5 text-teal-500" />Assign Roster Shift</button>
                        <button type="button" onClick={() => handleActionClick('attendance')} className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"><Clock3 className="w-3.5 h-3.5 text-indigo-500" />Review Check-Ins</button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
