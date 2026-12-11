import React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Employee, SubTask, Task } from '../../types';
import * as projectApi from '../../services/project';
import { confirmDialog } from '../../services/confirm';
import { toast } from '../../services/toast';
import type { Project } from './projectTypes';

type TaskActionsContext = Record<string, any> & {
  employees: Employee[];
  setProjects: Dispatch<SetStateAction<Project[]>>;
  activeProject: Project | null;
  newTaskAssigneeIds: string[];
  newTaskTagString: string;
};

export default function useProjectTaskActions({ context }: { context: TaskActionsContext }) {
  const replaceProject = context.replaceProject;
  const { employees, currentRole, currentUserName, onAddNotification, setProjects, setIsAddTaskOpen, newTaskTitle, setNewTaskTitle, newTaskDesc, setNewTaskDesc, newTaskAssigneeIds, setNewTaskAssigneeIds, newTaskPriority, setNewTaskPriority, newTaskDue, setNewTaskDue, newTaskEst, setNewTaskEst, newTaskTagString, setNewTaskTagString, creatingTask, setCreatingTask, setIsEditTaskOpen, editingTask, setEditingTask, activeProject, newTaskComment, setNewTaskComment, setActiveSubTaskTaskId, newSubTaskTitle, setNewSubTaskTitle, newSubTaskComment, setNewSubTaskComment } = context;
  const handleAddScopedTask = async (e: React.FormEvent, files: File[] = []) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDesc.trim() || !activeProject || creatingTask) return;

    const tags = newTaskTagString.split(',').map(t => t.trim()).filter(Boolean);

    const newTask: Task = {
      id: `task-sc-${Date.now()}`,
      title: newTaskTitle,
      description: newTaskDesc,
      assignedToId: newTaskAssigneeIds,
      priority: newTaskPriority,
      dueDate: newTaskDue,
      estimatedHours: newTaskEst,
      status: 'Assigned',
      attachments: [],
      tags,
      comments: [],
      subTasks: []
    };

    setCreatingTask(true);
    try {
      let server = await projectApi.addProjectTask(activeProject.id, {
        title: newTask.title,
        description: newTask.description,
        assignedToId: newTask.assignedToId,
        assignedByName: newTaskAssigneeIds.length > 0
          ? newTaskAssigneeIds.map(id => {
              const emp = employees.find(e => e.id === id);
              return emp ? `${emp.firstName} ${emp.lastName}` : '';
            }).filter(Boolean).join(', ')
          : '',
        priority: newTask.priority,
        dueDate: newTask.dueDate,
        estimatedHours: newTask.estimatedHours,
        tags: newTask.tags,
      });
      const createdTask = server.tasks[server.tasks.length - 1];
      let failedUploads = 0;
      if (files.length > 0 && createdTask) {
        for (const file of files) {
          try {
            server = await projectApi.uploadProjectTaskImage(activeProject.id, createdTask.id, file);
          } catch {
            failedUploads += 1;
          }
        }
      } else {
        failedUploads = files.length;
      }
      replaceProject(server);
      setNewTaskTitle('');
      setNewTaskDesc('');
      setNewTaskTagString('Feature, Code');
      setNewTaskAssigneeIds([]);
      setIsAddTaskOpen(false);
      if (failedUploads) {
        toast.error(`Task created, but ${failedUploads} image${failedUploads === 1 ? '' : 's'} could not be uploaded.`);
      }
    } catch {
      // The API layer displays the error and the form remains open for retry.
      return;
    } finally {
      setCreatingTask(false);
    }

    // Notification trigger
    const assigneeNames = newTask.assignedToId.map(id => {
      const emp = employees.find(e => e.id === id);
      return emp ? `${emp.firstName} ${emp.lastName}` : '';
    }).filter(Boolean);
    onAddNotification(
      'New Scoped Task',
      `Task "${newTask.title}" has been assigned to ${assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Unassigned'} under ${activeProject.name}.`,
      'task'
    );
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: Task['status']) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        const updatedTasks = p.tasks.map(t => {
          if (t.id === taskId) {
            return { ...t, status: newStatus };
          }
          return t;
        });
        return { ...p, tasks: updatedTasks };
      }
      return p;
    }));

    activeProject && projectApi
      .updateProjectTask(activeProject.id, taskId, { status: newStatus })
      .then(replaceProject)
      .catch(() => {
        projectApi.getProject(activeProject.id).then(replaceProject).catch(() => {});
      });
  };

  const handleSubmitTaskReview = async (taskId: string) => {
    if (!activeProject) return;
    try {
      const server = await projectApi.submitProjectTaskForReview(activeProject?.id, taskId);
      replaceProject(server);
      toast.success('Task is now Awaiting Review.');
    } catch {
      // The API layer displays the error.
    }
  };

  const handleReviewTask = async (taskId: string, decision: 'APPROVED' | 'CHANGES_REQUESTED') => {
    if (!activeProject) return;
    const feedback = decision === 'CHANGES_REQUESTED'
      ? window.prompt('Add feedback for the team member:')
      : '';
    if (decision === 'CHANGES_REQUESTED' && feedback === null) return;
    const normalizedFeedback = (feedback ?? '').trim();
    if (decision === 'CHANGES_REQUESTED' && !normalizedFeedback) {
      toast.error('Feedback is required when returning work.');
      return;
    }
    try {
      const server = await projectApi.reviewProjectTask(activeProject?.id, taskId, decision, normalizedFeedback);
      replaceProject(server);
      toast.success(decision === 'APPROVED' ? 'QA passed. Task completed.' : 'QA failed. Task returned to Assigned.');
    } catch {
      // The API layer displays the error.
    }
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setNewTaskTitle(task.title);
    setNewTaskDesc(task.description);
    setNewTaskAssigneeIds(task.assignedToId || []);
    setNewTaskPriority(task.priority);
    setNewTaskDue(task.dueDate);
    setNewTaskEst(task.estimatedHours);
    setNewTaskTagString((task.tags || []).join(', '));
    setIsEditTaskOpen(true);
  };

  const handleEditTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDesc.trim() || !activeProject || !editingTask) return;

    const tags = newTaskTagString.split(',').map(t => t.trim()).filter(Boolean);

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          tasks: p.tasks.map(t => t.id === editingTask.id
            ? {
                ...t,
                title: newTaskTitle,
                description: newTaskDesc,
                assignedToId: newTaskAssigneeIds,
                priority: newTaskPriority,
                dueDate: newTaskDue,
                estimatedHours: newTaskEst,
                tags
              }
            : t)
        };
      }
      return p;
    }));

    projectApi.updateProjectTask(activeProject?.id, editingTask.id, {
      title: newTaskTitle,
      description: newTaskDesc,
      assignedToId: newTaskAssigneeIds,
      priority: newTaskPriority,
      dueDate: newTaskDue,
      estimatedHours: newTaskEst,
      tags,
    }).then(replaceProject).catch(() => {});
    setIsEditTaskOpen(false);
    setEditingTask(null);
  };

  const handleDeleteTask = async (taskId: string): Promise<boolean> => {
    const confirmed = await confirmDialog({
      title: 'Delete this task?',
      description: 'The task and all of its comments will be permanently deleted. This action cannot be undone.',
      confirmLabel: 'Delete task',
      tone: 'danger',
    });
    if (!confirmed) return false;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          tasks: p.tasks.filter(t => t.id !== taskId)
        };
      }
      return p;
    }));

    activeProject && projectApi.deleteProjectTask(activeProject?.id, taskId).then(replaceProject).catch(() => {});
    return true;
  };

  const handleAddCommentToTask = (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    if (!newTaskComment.trim() || !activeProject) return;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        const updatedTasks = p.tasks.map(t => {
          if (t.id === taskId) {
            const comments = t.comments || [];
            return {
              ...t,
              comments: [
                ...comments,
                {
                  id: `com-${Date.now()}`,
                  authorName: currentUserName,
                  authorRole: currentRole,
                  text: newTaskComment,
                  createdAt: new Date().toISOString(),
                  attachments: [],
                }
              ]
            };
          }
          return t;
        });
        return { ...p, tasks: updatedTasks };
      }
      return p;
    }));

    setNewTaskComment('');

    activeProject && projectApi.addTaskComment(activeProject?.id, taskId, newTaskComment)
      .then(replaceProject)
      .catch(() => {});
  };

  // Sub-Task Handlers
  const handleAddSubTask = (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    if (!newSubTaskTitle.trim() || !activeProject) return;

    projectApi.addSubTask(activeProject?.id, taskId, {
      title: newSubTaskTitle,
      assignedToId: newTaskAssigneeIds,
      assignedByName: newTaskAssigneeIds.length > 0
        ? newTaskAssigneeIds.map(id => {
            const emp = employees.find(e => e.id === id);
            return emp ? `${emp.firstName} ${emp.lastName}` : '';
          }).filter(Boolean).join(', ')
        : '',
    }).then(replaceProject).catch(() => {});

    setNewSubTaskTitle('');
    setActiveSubTaskTaskId(null);
  };

  const handleUpdateSubTaskStatus = (taskId: string, subTaskId: string, newStatus: SubTask['status']) => {
    if (!activeProject) return;

    projectApi.updateSubTask(activeProject?.id, taskId, subTaskId, {
      status: newStatus,
      completedAt: newStatus === 'Completed' ? new Date().toISOString() : null,
    }).then(replaceProject).catch(() => {});
  };

  const handleDeleteSubTask = async (taskId: string, subTaskId: string) => {
    if (!activeProject) return;

    const confirmed = await confirmDialog({
      title: 'Delete this sub-task?',
      description: 'The sub-task and its comments will be permanently deleted. This action cannot be undone.',
      confirmLabel: 'Delete sub-task',
      tone: 'danger',
    });
    if (!confirmed) return;

    projectApi.deleteSubTask(activeProject?.id, taskId, subTaskId)
      .then(replaceProject)
      .catch(() => {});
  };

  const handleAddSubTaskComment = (e: React.FormEvent, taskId: string, subTaskId: string) => {
    e.preventDefault();
    if (!newSubTaskComment.trim() || !activeProject) return;

    projectApi.addSubTaskComment(activeProject?.id, taskId, subTaskId, newSubTaskComment)
      .then(replaceProject)
      .catch(() => {});

    setNewSubTaskComment('');
  };

  // Member Handlers

  return {
    handleAddScopedTask,
    handleUpdateTaskStatus,
    handleSubmitTaskReview,
    handleReviewTask,
    handleOpenEditTask,
    handleEditTaskSubmit,
    handleDeleteTask,
    handleAddCommentToTask,
    handleAddSubTask,
    handleUpdateSubTaskStatus,
    handleDeleteSubTask,
    handleAddSubTaskComment,
  };
}

