import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Plus,
  Search,
  UserRound,
  Trash2,
} from 'lucide-react';
import type { Employee, Role, Task } from '../../types';
import * as projectApi from '../../services/project';
import type { ProjectDoc } from '../../services/project';
import TaskCard from './ProjectTaskCard';
import ProjectBoardDialogs from './ProjectBoardDialogs';
import { toast } from '../../services/toast';
import { canViewAllProjectTasks, findEmployee, employeeName } from './projectShared';

interface ProjectBoardPageProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentEmployeeId?: string | null;
  currentUserName: string;
  permissions?: string[];
  onAddNotification: (title: string, message: string, type: 'attendance' | 'shift' | 'task' | 'hr' | 'leave') => void;
}
const BOARD_COLUMNS: {
  title: string;
  statuses: Task['status'][];
  reviewStatus?: Task['reviewStatus'];
  readOnly?: boolean;
  accent: string;
  count: string;
  header: string;
  border: string;
}[] = [
  {
    title: 'Backlog',
    statuses: ['Assigned', 'Pending'],
    accent: 'bg-slate-500',
    count: 'bg-slate-600 text-white',
    header: 'bg-slate-100 text-slate-800 border-slate-200',
    border: 'border-t-slate-500',
  },
  {
    title: 'In Progress',
    statuses: ['In Progress'],
    accent: 'bg-blue-500',
    count: 'bg-blue-500 text-white',
    header: 'bg-blue-50 text-blue-800 border-blue-200',
    border: 'border-t-blue-500',
  },
  {
    title: 'Blocked',
    statuses: ['Blocked'],
    accent: 'bg-rose-500',
    count: 'bg-rose-500 text-white',
    header: 'bg-rose-50 text-rose-800 border-rose-200',
    border: 'border-t-rose-500',
  },
  {
    title: 'Completed / Cancelled',
    statuses: ['Completed', 'Cancelled'],
    accent: 'bg-emerald-500',
    count: 'bg-emerald-500 text-white',
    header: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    border: 'border-t-emerald-500',
  },
  {
    title: 'In Review',
    statuses: ['Completed'],
    reviewStatus: 'PENDING',
    readOnly: true,
    accent: 'bg-amber-500',
    count: 'bg-amber-500 text-white',
    header: 'bg-amber-50 text-amber-800 border-amber-200',
    border: 'border-t-amber-500',
  },
  {
    title: 'Done',
    statuses: ['Completed'],
    reviewStatus: 'APPROVED',
    readOnly: true,
    accent: 'bg-teal-600',
    count: 'bg-teal-600 text-white',
    header: 'bg-teal-50 text-teal-800 border-teal-200',
    border: 'border-t-teal-600',
  },
];

export default function ProjectBoardPage({
  employees,
  currentRole,
  currentUserId,
  currentEmployeeId,
  currentUserName,
  permissions = [],
  onAddNotification,
}: ProjectBoardPageProps) {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const canViewAllTasks = canViewAllProjectTasks(currentRole, permissions);
  const initialAssignee = searchParams.get('assignee');

  const [project, setProject] = useState<ProjectDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [myTasksOnly, setMyTasksOnly] = useState(!canViewAllTasks || initialAssignee === 'mine');
  const [teamMemberFilter, setTeamMemberFilter] = useState(
    canViewAllTasks && initialAssignee && initialAssignee !== 'mine' ? initialAssignee : 'All',
  );
  const [memberSearch, setMemberSearch] = useState('');
  const [memberPage, setMemberPage] = useState(1);
  const [completedBoardView, setCompletedBoardView] = useState<'completed' | 'cancelled'>('completed');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [prefillStatus, setPrefillStatus] = useState<Task['status']>('Assigned');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAssigneeIds, setNewAssigneeIds] = useState<string[]>([]);
  const [newPriority, setNewPriority] = useState<Task['priority']>('Medium');
  const [newDue, setNewDue] = useState(new Date().toISOString().slice(0, 10));
  const [newEst, setNewEst] = useState(4);
  const [newTags, setNewTags] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  const load = useCallback(() => {
    if (!projectId) return;
    setLoading(true);
    const selfIds = [currentEmployeeId, currentUserId].filter(Boolean).join(',');
    const assignedToId = myTasksOnly
      ? selfIds
      : teamMemberFilter !== 'All'
        ? teamMemberFilter
        : undefined;
    projectApi
      .getProject(projectId, assignedToId)
      .then(setProject)
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
  }, [projectId, currentEmployeeId, currentUserId, myTasksOnly, teamMemberFilter]);

  useEffect(() => {
    load();
  }, [load]);

  if (!projectId) {
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-14 text-center shadow-xs">
        <p className="text-sm font-bold text-slate-500">Project not found.</p>
        <button
          onClick={() => navigate('/projects')}
          className="mt-4 px-4 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition cursor-pointer"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  const filterProjectForView = (server: ProjectDoc): ProjectDoc => {
    const filterIds = myTasksOnly
      ? new Set([currentEmployeeId, currentUserId].filter(Boolean))
      : teamMemberFilter !== 'All'
        ? new Set([teamMemberFilter])
        : null;
    if (!filterIds) return server;
    return { ...server, tasks: server.tasks.filter((task) => (task.assignedToId || []).some((id) => filterIds.has(id))) };
  };

  const replaceProject = (server: ProjectDoc) => setProject(filterProjectForView(server));

  const updateTaskFilterUrl = (filter: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('tab', 'board');
      next.set('assignee', filter);
      return next;
    });
  };

  const toggleMyTasks = () => {
    const nextMyTasksOnly = !myTasksOnly;
    setMyTasksOnly(nextMyTasksOnly);
    setTeamMemberFilter('All');
    updateTaskFilterUrl(nextMyTasksOnly ? 'mine' : 'all');
  };

  const isNamedProjectManager = project?.manager.trim().toLowerCase() === currentUserName.trim().toLowerCase();
  const canReviewTasks = ['Super Admin', 'Admin', 'HR', 'Manager', 'Project Manager', 'PM', 'Team Lead', 'QA', 'QA Lead', 'QA Analyst'].includes(currentRole)
    || isNamedProjectManager;
  const canFilterByTeamMember = canViewAllTasks;
  const taskCounts = new Map<string, number>();
  (project?.tasks ?? []).forEach((task) => {
    new Set(task.assignedToId ?? []).forEach((employeeId) => {
      taskCounts.set(employeeId, (taskCounts.get(employeeId) ?? 0) + 1);
    });
  });
  const normalizedMemberSearch = memberSearch.trim().toLowerCase();
  const matchingMembers = employees
    .filter((employee) => !normalizedMemberSearch || `${employee.firstName} ${employee.lastName} ${employee.email}`.toLowerCase().includes(normalizedMemberSearch))
    .sort((left, right) => `${left.firstName} ${left.lastName}`.localeCompare(`${right.firstName} ${right.lastName}`));
  const memberPageSize = 8;
  const memberPageCount = Math.max(1, Math.ceil(matchingMembers.length / memberPageSize));
  const pagedMembers = matchingMembers.slice((memberPage - 1) * memberPageSize, memberPage * memberPageSize);
  const effectiveTeamMemberFilter = canFilterByTeamMember && !myTasksOnly ? teamMemberFilter : 'All';
  const isAssignedToCurrentUser = (task: Task) => {
    const selfIds = new Set([currentEmployeeId, currentUserId].filter(Boolean));
    return (task.assignedToId || []).some((id) => selfIds.has(id));
  };

  const handleSubmitForReview = async (taskId: string) => {
    if (!project) return;
    try {
      const server = await projectApi.submitProjectTaskForReview(project._id, taskId);
      replaceProject(server);
      toast.success('Task submitted for review.');
    } catch {
      // The API layer displays the error.
    }
  };

  const handleReview = async (
    taskId: string,
    decision: 'APPROVED' | 'CHANGES_REQUESTED',
    nextStatus?: 'Assigned' | 'In Progress',
    feedbackOverride?: string,
  ) => {
    if (!project) return;
    const feedback = decision === 'CHANGES_REQUESTED'
      ? feedbackOverride ?? window.prompt('Add feedback for the team member:')
      : '';
    if (decision === 'CHANGES_REQUESTED' && feedback === null) return;
    const normalizedFeedback = (feedback ?? '').trim();
    if (decision === 'CHANGES_REQUESTED' && !normalizedFeedback) {
      toast.error('Feedback is required when returning work.');
      return;
    }
    try {
      const server = await projectApi.reviewProjectTask(project._id, taskId, decision, normalizedFeedback, nextStatus);
      replaceProject(server);
      toast.success(decision === 'APPROVED' ? 'Task approved and completed.' : 'Task returned with feedback.');
    } catch {
      // The API layer displays the error.
    }
  };

  const handleUpdateStatus = (taskId: string, status: Task['status']) => {
    if (!project) return;
    const optimistic = { ...project };
    optimistic.tasks = optimistic.tasks.map((t) => (t.id === taskId ? { ...t, status } : t));
    setProject(optimistic);
    projectApi
      .updateProjectTask(project._id, taskId, { status })
      .then(replaceProject)
      .catch(() => load());
  };

  const canDropTask = (task: Task, targetColumn: string) => {
    if (targetColumn === 'In Review') {
      return ['Completed', 'Cancelled'].includes(task.status)
        && task.reviewStatus !== 'PENDING'
        && task.reviewStatus !== 'APPROVED'
        && canReviewTasks;
    }
    if (task.reviewStatus === 'PENDING') {
      return canReviewTasks && ['Backlog', 'In Progress', 'Done'].includes(targetColumn);
    }
    if (targetColumn === 'In Progress') {
      return ['Assigned', 'Pending'].includes(task.status);
    }
    if (targetColumn === 'Completed / Cancelled') {
      return task.status === 'In Progress';
    }
    return false;
  };

  const handleDrop = (targetColumn: typeof BOARD_COLUMNS[number], e: React.DragEvent) => {
    e.preventDefault();
    if (!dragTaskId || !project) return;
    const task = project.tasks.find((t) => t.id === dragTaskId);
    if (!task || !canDropTask(task, targetColumn.title)) {
      setDragTaskId(null);
      setDragOverCol(null);
      return;
    }

    if (targetColumn.title === 'In Review') {
      void handleSubmitForReview(task.id);
      setDragTaskId(null);
      setDragOverCol(null);
      return;
    }

    if (task.reviewStatus === 'PENDING') {
      if (targetColumn.title === 'Done') {
        void handleReview(task.id, 'APPROVED');
      } else {
        const feedback = window.prompt('Add feedback before returning this task:');
        if (feedback?.trim()) {
          void handleReview(
            task.id,
            'CHANGES_REQUESTED',
            targetColumn.title === 'Backlog' ? 'Assigned' : 'In Progress',
            feedback.trim(),
          );
        }
      }
      setDragTaskId(null);
      setDragOverCol(null);
      return;
    }

    const target = targetColumn.title === 'Completed / Cancelled' ? 'Completed' : 'In Progress';
    handleUpdateStatus(dragTaskId, target);
    setDragTaskId(null);
    setDragOverCol(null);
  };

  const handleDeleteProject = () => {
    if (!project) return;
    setDeletingProject(true);
    projectApi
      .deleteProject(project._id)
      .then(() => {
        toast.success('Project deleted.');
        navigate('/projects');
      })
      .catch(() => setDeletingProject(false))
      .finally(() => setDeletingProject(false));
  };

  const handleCreateTask = async (e: React.FormEvent, files: File[] = []) => {
    e.preventDefault();
    if (!project || !newTitle.trim() || !newDesc.trim() || creatingTask) return;

    const tags = newTags.split(',').map((t) => t.trim()).filter(Boolean);
    const assigneeNames = newAssigneeIds.map(id => {
      const emp = findEmployee(employees, id);
      return emp ? `${emp.firstName} ${emp.lastName}` : '';
    }).filter(Boolean);

    setCreatingTask(true);
    try {
      let server = await projectApi.addProjectTask(project._id, {
        title: newTitle.trim(),
        description: newDesc.trim(),
        assignedToId: newAssigneeIds,
        assignedByName: assigneeNames.join(', '),
        priority: newPriority,
        dueDate: newDue,
        estimatedHours: newEst,
        status: prefillStatus,
        tags,
      });
      const createdTask = server.tasks[server.tasks.length - 1];
      let failedUploads = 0;
      if (files.length > 0 && createdTask) {
        for (const file of files) {
          try {
            server = await projectApi.uploadProjectTaskImage(project._id, createdTask.id, file);
          } catch {
            failedUploads += 1;
          }
        }
      } else {
        failedUploads = files.length;
      }
      replaceProject(server);
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      setNewTags('');
      setNewAssigneeIds([]);
      if (failedUploads) {
        toast.error(`Task created, but ${failedUploads} image${failedUploads === 1 ? '' : 's'} could not be uploaded.`);
      }
      toast.success('Task created.');
      onAddNotification(
        'New Scoped Task',
        `Task "${newTitle.trim()}" was added to ${project.name} (${prefillStatus}).`,
        'task',
      );
    } catch {
      // The API layer displays the error and the form remains open for retry.
    } finally {
      setCreatingTask(false);
    }
  };

  const openCreateFor = (status: Task['status']) => {
    setPrefillStatus(status);
    setNewAssigneeIds([]);
    setIsCreateOpen(true);
  };

  const progress = {
    total: project?.tasks.filter((task) => effectiveTeamMemberFilter === 'All' || task.assignedToId.includes(effectiveTeamMemberFilter)).length ?? 0,
    done: project?.tasks.filter((t) => (effectiveTeamMemberFilter === 'All' || t.assignedToId.includes(effectiveTeamMemberFilter)) && t.status === 'Completed' && t.reviewStatus === 'APPROVED').length ?? 0,
  };

  const visibleTasks = project?.tasks.filter((task) =>
    effectiveTeamMemberFilter === 'All' || task.assignedToId.includes(effectiveTeamMemberFilter),
  ) ?? [];

  return (
    <div className="space-y-5 text-slate-800 animate-fadeIn">
      {/* Board header */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate(`/projects/${projectId}`)}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition shrink-0 cursor-pointer"
              title="Back to project"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-800 shrink-0">
              <FolderKanban className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black text-slate-900 tracking-tight truncate">
                  {project?.name ?? 'Project Board'}
                </h2>
                <span className="text-[9px] font-bold text-slate-400 px-2 py-0.5 bg-slate-100 rounded-md uppercase">
                  {project?.status ?? '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-semibold truncate">
                PM: {project?.manager || 'Unassigned'} • {project?.startDate} → {project?.endDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-3 text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
              <span className="flex items-center gap-1">
                <ListTodo className="w-3.5 h-3.5 text-slate-400" />
                {progress.total} tasks
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {progress.done} done
              </span>
            </div>

            {canFilterByTeamMember && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  value={memberSearch}
                  onChange={(event) => {
                    setMemberSearch(event.target.value);
                    setMemberPage(1);
                  }}
                  placeholder="Search users..."
                  className="w-28 bg-transparent text-xs font-black outline-none placeholder:text-slate-400"
                  aria-label="Search users"
                />
              </div>
            )}

            <button
              type="button"
              onClick={toggleMyTasks}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                myTasksOnly
                  ? 'border-teal-700 bg-teal-50 text-teal-800 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
              aria-pressed={myTasksOnly}
              title={myTasksOnly ? 'Showing only your tasks (click to show all tasks)' : 'Showing all tasks (click to show only your tasks)'}
            >
              <UserRound className="h-3.5 w-3.5" />
              <span>My tasks only</span>
              {myTasksOnly && (
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600 ml-0.5" />
              )}
            </button>

            {canFilterByTeamMember && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600">
                <select
                  value={myTasksOnly ? 'All' : teamMemberFilter}
                  onChange={(event) => {
                    const nextFilter = event.target.value;
                    setMyTasksOnly(false);
                    setTeamMemberFilter(nextFilter);
                    updateTaskFilterUrl(nextFilter === 'All' ? 'all' : nextFilter);
                  }}
                  className="max-w-44 bg-transparent text-xs font-black text-slate-600 outline-none"
                  aria-label="Filter tasks by user"
                >
                  <option value="All">All tasks</option>
                  {pagedMembers.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.firstName} {employee.lastName} ({taskCounts.get(employee.id) ?? 0})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setMemberPage((page) => Math.max(1, page - 1))}
                  disabled={memberPage <= 1}
                  className="text-slate-400 disabled:opacity-30"
                  aria-label="Previous users"
                >
                  ‹
                </button>
                <span className="text-[10px] text-slate-400">{memberPage}/{memberPageCount}</span>
                <button
                  type="button"
                  onClick={() => setMemberPage((page) => Math.min(memberPageCount, page + 1))}
                  disabled={memberPage >= memberPageCount}
                  className="text-slate-400 disabled:opacity-30"
                  aria-label="Next users"
                >
                  ›
                </button>
              </div>
            )}

            <button
              onClick={() => openCreateFor('Assigned')}
              className="px-4 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-teal-900/10 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3px]" />
              Create Task
            </button>

            {project && (
              <button
                onClick={() => setConfirmDeleteProject(true)}
                className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition shrink-0 cursor-pointer"
                title="Delete project"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        {project && project.tasks.length > 0 && (
          <div className="mt-4">
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-teal-700 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Kanban board */}
      {loading && !project ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-72 bg-slate-100/70 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : !project ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-14 text-center shadow-xs">
          <FolderKanban className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-black text-slate-900 uppercase">Project not found</h3>
          <button
            onClick={() => navigate('/projects')}
            className="mt-4 px-4 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition cursor-pointer"
          >
            Back to Projects
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto pb-3">
          <div className="grid grid-flow-col auto-cols-[minmax(290px,320px)] gap-4 items-start min-w-max">
            {BOARD_COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((task) => (
              col.title === 'Completed / Cancelled'
                ? task.status === (completedBoardView === 'cancelled' ? 'Cancelled' : 'Completed')
                  && task.reviewStatus !== 'PENDING'
                  && task.reviewStatus !== 'APPROVED'
                : col.reviewStatus
                  ? task.reviewStatus === col.reviewStatus
                  : task.reviewStatus !== 'PENDING' && col.statuses.includes(task.status)
            ));
            const isDragOver = dragOverCol === col.title && dragTaskId;

            return (
<div
                  key={col.title}
                  onDragOver={(e) => {
                    const draggedTask = project.tasks.find((task) => task.id === dragTaskId);
                    if (!draggedTask || !canDropTask(draggedTask, col.title)) return;
                    e.preventDefault();
                    setDragOverCol(col.title);
                  }}
                  onDragLeave={() => setDragOverCol((cur) => (cur === col.title ? null : cur))}
                  onDrop={(e) => {
                    handleDrop(col, e);
                  }}
                  className={`bg-slate-50/70 border rounded-2xl p-3 space-y-3 transition-all border-t-4 ${
                    col.title === 'Completed / Cancelled' && completedBoardView === 'cancelled'
                      ? 'border-t-rose-500 bg-rose-50/30'
                      : col.border
                  } ${isDragOver ? 'border-t-teal-400 ring-2 ring-teal-500/20 bg-teal-50/40' : 'border-slate-100'}`}
                >
                  {/* Column header */}
                  <div
                    className={`flex items-center justify-between px-2.5 py-2 rounded-xl border ${col.title === 'Completed / Cancelled' && completedBoardView === 'cancelled'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : col.header}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${col.title === 'Completed / Cancelled' && completedBoardView === 'cancelled' ? 'bg-rose-500' : col.accent} shadow-sm`} />
                      <h4 className="text-[11px] font-black uppercase tracking-wide">{col.title}</h4>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${col.title === 'Completed / Cancelled' && completedBoardView === 'cancelled' ? 'bg-rose-500 text-white' : col.count}`}>
                        {colTasks.length}
                      </span>
                    </div>
                    {col.title === 'Completed / Cancelled' ? (
                      <div className="flex items-center gap-1 rounded-lg bg-white/70 p-0.5 border border-emerald-100">
                        {(['completed', 'cancelled'] as const).map((view) => (
                          <button
                            key={view}
                            type="button"
                            onClick={() => setCompletedBoardView(view)}
                            className={`rounded-md px-1.5 py-1 text-[8px] font-black uppercase transition ${completedBoardView === view
                              ? view === 'cancelled' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                              : 'text-slate-500 hover:bg-slate-50'}`}
                          >
                            {view}
                          </button>
                        ))}
                      </div>
                    ) : !col.readOnly && (
                      <button
                        onClick={() => openCreateFor(col.statuses[0])}
                        className="p-1 text-slate-400 hover:text-teal-800 hover:bg-white rounded-lg transition cursor-pointer"
                        title={`Add task to ${col.title}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                {/* Task cards */}
                <div className="space-y-2.5 min-h-[120px]">
                  {colTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      assigneeName={(task.assignedToId || []).map(id => employeeName(findEmployee(employees, id))).filter(Boolean).join(', ') || 'Unassigned'}
                      onDragStart={() => setDragTaskId(task.id)}
                      onDragEnd={() => {
                        setDragTaskId(null);
                        setDragOverCol(null);
                      }}
                      onOpen={() => navigate(`/projects/${project._id}/tasks/${task.id}`)}
                      canSubmitReview={isAssignedToCurrentUser(task)}
                      canReview={canReviewTasks}
                      onSubmitReview={() => void handleSubmitForReview(task.id)}
                      onReview={(decision) => void handleReview(task.id, decision)}
                    />
                  ))}

                  {colTasks.length === 0 && (
                    <div className={`border border-dashed rounded-xl py-8 text-center text-[10px] font-semibold ${col.title === 'Completed / Cancelled' && completedBoardView === 'cancelled' ? 'border-rose-200 text-rose-400' : 'border-slate-200 text-slate-400'}`}>
                      {col.reviewStatus
                        ? 'No tasks in review'
                        : col.title === 'Completed / Cancelled'
                          ? completedBoardView === 'cancelled' ? 'No cancelled tasks' : 'No completed tasks awaiting review'
                        : col.readOnly
                          ? 'No completed tasks'
                          : 'Drop tasks here'}
                    </div>
                  )}
                </div>
              </div>
            );
            })}
          </div>
        </div>
      )}

      <ProjectBoardDialogs context={{
        project,
        employees,
        isCreateOpen,
        setIsCreateOpen,
        prefillStatus,
        setPrefillStatus,
        newTitle,
        setNewTitle,
        newDesc,
        setNewDesc,
        newAssigneeIds,
        setNewAssigneeIds,
        newPriority,
        setNewPriority,
        newDue,
        setNewDue,
        newEst,
        setNewEst,
        newTags,
        setNewTags,
        creatingTask,
        handleCreateTask,
        confirmDeleteProject,
        setConfirmDeleteProject,
        deletingProject,
        handleDeleteProject,
      }} />
    </div>
  );
}
