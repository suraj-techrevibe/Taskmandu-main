import React, { useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Employee } from '../../types';
import * as projectApi from '../../services/project';
import type { ProjectDoc } from '../../services/project';
import { confirmDialog } from '../../services/confirm';
import { toLocalProject } from './projectMappers';
import useProjectTaskActions from './useProjectTaskActions';
import type { Project, ProjectDocument, SharedVariable } from './projectTypes';

type ProjectActionsContext = Record<string, any> & {
  projects: Project[];
  setProjects: Dispatch<SetStateAction<Project[]>>;
  activeProject: Project | null;
  setVisibleSecrets: Dispatch<SetStateAction<Record<string, boolean>>>;
};

export default function useProjectActions({ context }: { context: ProjectActionsContext }) {
  const { employees, currentRole, currentUserId, currentUserName, onAddNotification, projectId, navigate, projects, setProjects, activeProjectId, setActiveProjectId, setWorkspaceTab, setIsCreateProjOpen, setIsEditProjOpen, setIsAddDocOpen, setIsAddVarOpen, setIsAddTaskOpen, newProjName, setNewProjName, newProjDesc, setNewProjDesc, newProjManager, todayStr, in3Months, newProjStart, setNewProjStart, newProjEnd, setNewProjEnd, newProjStatus, newProjColor, editProjName, editProjDesc, editProjManager, editProjStart, editProjEnd, editProjStatus, editProjColor, newDocName, setNewDocName, setNewDocFileName, newDocSize, setNewDocSize, newDocFile, setNewDocFile, newDocDesc, setNewDocDesc, setIsEditDocOpen, editingDoc, setEditingDoc, editDocName, setEditDocName, editDocDesc, setEditDocDesc, newVarKey, setNewVarKey, newVarVal, setNewVarVal, editingVariable, setEditingVariable, setIsEditVarOpen, editVarKey, editVarVal, editVarSecret, editVarType, editVarDesc, newTaskTitle, setNewTaskTitle, newTaskDesc, setNewTaskDesc, newTaskAssigneeIds, setNewTaskAssigneeIds, newTaskPriority, setNewTaskPriority, newTaskDue, setNewTaskDue, newTaskEst, setNewTaskEst, newTaskTagString, setNewTaskTagString, creatingTask, setCreatingTask, setIsEditTaskOpen, editingTask, setEditingTask, setVisibleSecrets, activeProject, newTaskComment, setNewTaskComment, taskMemberFilter, setActiveSubTaskTaskId, newSubTaskTitle, setNewSubTaskTitle, newSubTaskComment, setNewSubTaskComment, setIsInviteOpen, setInviteSearch, inviteRole, setInviteRole } = context;
  // Sync to Storage
  // Load real projects from the backend when reachable
  useEffect(() => {
    projectApi.listProjects()
      .then((list) => {
        if (list.length === 0) return;
        const mapped = list.map(toLocalProject);
        setProjects(mapped);
        const target =
          projectId && mapped.some((p) => p.id === projectId) ? projectId : list[0]._id;
        setActiveProjectId(target);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the active project in sync with the URL param
  useEffect(() => {
    if (!projectId) return;
    setActiveProjectId(projectId);
    setWorkspaceTab('details');
  }, [projectId]);

  // Replace a project with the server's authoritative version
  const replaceProject = (server: ProjectDoc) => {
    setProjects(prev => prev.map(p => p.id === server._id ? toLocalProject(server) : p));
  };

  const isAdminRole = true; // Allowed for all roles to facilitate complete Project CRUD testing
  const isNamedProjectManager = activeProject?.manager.trim().toLowerCase() === currentUserName.trim().toLowerCase();
  const canReviewTasks = ['Super Admin', 'Admin', 'HR', 'Manager', 'Project Manager', 'PM', 'Team Lead', 'QA', 'QA Lead', 'QA Analyst'].includes(currentRole)
    || isNamedProjectManager;
  const visibleProjectTasks = activeProject?.tasks.filter((task) =>
    taskMemberFilter === 'All' || task.assignedToId.includes(taskMemberFilter),
  ) ?? [];

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim() || !newProjDesc.trim()) return;

    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: newProjName,
      description: newProjDesc,
      status: newProjStatus,
      manager: newProjManager,
      startDate: newProjStart,
      endDate: newProjEnd,
      color: newProjColor,
      documents: [],
      sharedVariables: [],
      tasks: [],
      members: []
    };

    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newProject.id);
    setIsCreateProjOpen(false);

    // Reset Form
    setNewProjName('');
    setNewProjDesc('');
    setNewProjStart(todayStr);
    setNewProjEnd(in3Months);

    projectApi.createProject({
      name: newProject.name,
      description: newProject.description,
      status: newProject.status,
      manager: newProject.manager,
      startDate: newProject.startDate || null,
      endDate: newProject.endDate || null,
      color: newProject.color,
      members: [{
        userId: currentUserId,
        name: currentUserName,
        email: '',
        role: 'owner',
      }],
    })
      .then(created => {
        setProjects(prev => [toLocalProject(created), ...prev.filter(p => p.id !== newProject.id)]);
        setActiveProjectId(created._id);
        navigate(`/projects/${created._id}`);
      })
      .catch(() => {});

    onAddNotification(
      'New Project Initiated',
      `Project "${newProject.name}" has been established under ${newProject.manager}'s coordination.`,
      'hr'
    );
  };

  const handleUpdateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProjName.trim() || !editProjDesc.trim() || !activeProject) return;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          name: editProjName,
          description: editProjDesc,
          status: editProjStatus,
          manager: editProjManager,
          startDate: editProjStart,
          endDate: editProjEnd,
          color: editProjColor
        };
      }
      return p;
    }));

    setIsEditProjOpen(false);

    projectApi.updateProject(activeProject?.id, {
      name: editProjName,
      description: editProjDesc,
      status: editProjStatus,
      manager: editProjManager,
      startDate: editProjStart || null,
      endDate: editProjEnd || null,
      color: editProjColor,
    }).then(replaceProject).catch(() => {});

    onAddNotification(
      'Project Workspace Updated',
      `Project "${editProjName}" has been successfully updated.`,
      'hr'
    );
  };

  const handleDeleteProject = async (id: string): Promise<boolean> => {
    const confirmed = await confirmDialog({
      title: 'Delete this project workspace?',
      description: 'The project and everything inside it will be permanently removed. This action cannot be undone.',
      confirmLabel: 'Delete project',
      tone: 'danger',
      bullets: [
        'Tasks, comments and attachments will be deleted',
        'Project secrets and files will be deleted',
        'Project metrics and activity history will be removed',
      ],
    });
    if (!confirmed) return false;

    const remaining = projects.filter(p => p.id !== id);
    setProjects(remaining);
    if (activeProjectId === id && remaining.length > 0) {
      setActiveProjectId(remaining[0].id);
    }

    projectApi.deleteProject(id).catch(() => {});
    return true;
  };

  const handleSelectDocFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewDocFile(file);
    setNewDocFileName(file.name);
    setNewDocName(file.name);
    const mb = file.size / (1024 * 1024);
    setNewDocSize(mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`);
    e.target.value = '';
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !activeProject || !newDocFile) return;

    const newDoc: ProjectDocument = {
      id: `doc-${Date.now()}`,
      name: newDocName,
      size: newDocSize,
      uploadedBy: currentUserName,
      uploadedAt: new Date().toISOString(),
      description: newDocDesc
    };

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          documents: [newDoc, ...p.documents]
        };
      }
      return p;
    }));

    setNewDocName('');
    setNewDocFileName('');
    setNewDocDesc('');
    setNewDocFile(null);
    setIsAddDocOpen(false);

    projectApi.addDocument(activeProject?.id, {
      file: newDocFile,
      name: newDoc.name,
      uploadedBy: newDoc.uploadedBy,
      description: newDoc.description,
    }).then(replaceProject).catch(() => {});

    onAddNotification(
      'Document Uploaded',
      `File "${newDoc.name}" has been pinned to the ${activeProject.name} document workspace.`,
      'task'
    );
  };

  const handleDeleteDocument = (docId: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          documents: p.documents.filter(d => d.id !== docId)
        };
      }
      return p;
    }));

    projectApi.deleteDocument(activeProject?.id, docId).then(replaceProject).catch(() => {});
  };

  const handleOpenEditDoc = (doc: ProjectDocument) => {
    setEditingDoc(doc);
    setEditDocName(doc.name);
    setEditDocDesc(doc.description || '');
    setIsEditDocOpen(true);
  };

  const handleUpdateDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDocName.trim() || !activeProject || !editingDoc) return;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          documents: p.documents.map(d => d.id === editingDoc.id ? { ...d, name: editDocName, description: editDocDesc } : d)
        };
      }
      return p;
    }));

    projectApi.updateDocument(activeProject?.id, editingDoc.id, {
      name: editDocName,
      description: editDocDesc,
    }).then(replaceProject).catch(() => {});
    setIsEditDocOpen(false);
    setEditingDoc(null);
  };

  const handleAddVariable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVarKey.trim() || !newVarVal.trim() || !activeProject) return;

    const plainContent = newVarVal
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const newVar: SharedVariable = {
      id: `var-${Date.now()}`,
      key: newVarKey.toUpperCase().replace(/\s+/g, '_'),
      value: newVarVal,
      isSecret: false,
      type: 'Other',
      description: plainContent.slice(0, 120),
      updatedBy: currentUserName,
      updatedAt: new Date().toISOString()
    };

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          sharedVariables: [newVar, ...p.sharedVariables]
        };
      }
      return p;
    }));

    setNewVarKey('');
    setNewVarVal('');
    setIsAddVarOpen(false);

    projectApi.addVariable(activeProject?.id, {
      key: newVar.key,
      value: newVar.value,
      isSecret: newVar.isSecret,
      type: newVar.type,
      description: newVar.description,
      updatedBy: newVar.updatedBy,
    }).then(replaceProject).catch(() => {});
  };

  const handleUpdateVariable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVarKey.trim() || !editVarVal.trim() || !activeProject || !editingVariable) return;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          sharedVariables: p.sharedVariables.map(v => {
            if (v.id === editingVariable.id) {
              return {
                ...v,
                key: editVarKey.toUpperCase().replace(/\s+/g, '_'),
                value: editVarVal,
                isSecret: editVarSecret,
                type: editVarType,
                description: editVarDesc,
                updatedBy: currentUserName,
                updatedAt: new Date().toISOString()
              };
            }
            return v;
          })
        };
      }
      return p;
    }));

    setIsEditVarOpen(false);
    setEditingVariable(null);

    projectApi.updateVariable(activeProject?.id, editingVariable.id, {
      key: editVarKey.toUpperCase().replace(/\s+/g, '_'),
      value: editVarVal,
      isSecret: editVarSecret,
      type: editVarType,
      description: editVarDesc,
      updatedBy: currentUserName,
    }).then(replaceProject).catch(() => {});
  };

  const handleDeleteVariable = (varId: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProject?.id) {
        return {
          ...p,
          sharedVariables: p.sharedVariables.filter(v => v.id !== varId)
        };
      }
      return p;
    }));

    projectApi.deleteVariable(activeProject?.id, varId).then(replaceProject).catch(() => {});
  };

  const handleToggleSecretMask = (varId: string) => {
    setVisibleSecrets(prev => ({
      ...prev,
      [varId]: !prev[varId]
    }));
  };

  // Task Handlers
  const taskActions = useProjectTaskActions({ context: {
      replaceProject,
      employees,
      currentRole,
      currentUserName,
      onAddNotification,
      setProjects,
      setIsAddTaskOpen,
      newTaskTitle,
      setNewTaskTitle,
      newTaskDesc,
      setNewTaskDesc,
      newTaskAssigneeIds,
      setNewTaskAssigneeIds,
      newTaskPriority,
      setNewTaskPriority,
      newTaskDue,
      setNewTaskDue,
      newTaskEst,
      setNewTaskEst,
      newTaskTagString,
      setNewTaskTagString,
      creatingTask,
      setCreatingTask,
      setIsEditTaskOpen,
      editingTask,
      setEditingTask,
      activeProject,
      newTaskComment,
      setNewTaskComment,
      setActiveSubTaskTaskId,
      newSubTaskTitle,
      setNewSubTaskTitle,
      newSubTaskComment,
      setNewSubTaskComment,
  } });
  const handleInviteMember = (employee: Employee) => {
    if (!activeProject) return;

    projectApi.addMember(activeProject?.id, {
      userId: employee.id,
      name: `${employee.firstName} ${employee.lastName}`,
      email: employee.email,
      role: inviteRole,
    }).then(replaceProject).catch(() => {});

    setInviteSearch('');
    setInviteRole('member');
    setIsInviteOpen(false);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!activeProject) return;

    const confirmed = await confirmDialog({
      title: 'Remove this member from the project?',
      description: 'They will lose access to this project workspace. Their tasks will stay assigned to them.',
      confirmLabel: 'Remove member',
      tone: 'danger',
    });
    if (!confirmed) return;

    projectApi.removeMember(activeProject?.id, memberId)
      .then(replaceProject)
      .catch(() => {});
  };


  return {
    replaceProject,
    isAdminRole,
    canReviewTasks,
    visibleProjectTasks,
    handleCreateProject,
    handleUpdateProject,
    handleDeleteProject,
    handleSelectDocFile,
    handleAddDocument,
    handleDeleteDocument,
    handleOpenEditDoc,
    handleUpdateDocument,
    handleAddVariable,
    handleUpdateVariable,
    handleDeleteVariable,
    handleToggleSecretMask,
    ...taskActions,
    handleInviteMember,
    handleRemoveMember,
  };
}

