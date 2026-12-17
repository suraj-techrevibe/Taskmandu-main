import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Edit2, FolderKanban, FolderOpen, Loader2, Plus, Trash2 } from 'lucide-react';
import { Task } from '../../types';
import { API_BASE_URL } from '../../services/http';
import ProjectWorkspaceTabs from './ProjectWorkspaceTabs';
import ProjectWorkspaceContent from './ProjectWorkspaceContent';
import ProjectDialogs from './ProjectDialogs';
import useProjectActions from './useProjectActions';
import { canFilterProjectTasks } from './projectShared';
import type { Project, ProjectDocument, SharedVariable, ProjectWorkspaceTab, ProjectsModuleProps } from './projectTypes';

const UPLOADS_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '') + '/uploads';
const WORKSPACE_TABS: ProjectWorkspaceTab[] = ['details', 'documents', 'secrets', 'tasks', 'task-list', 'reviews', 'members'];

function getWorkspaceTab(value: string | null): ProjectWorkspaceTab {
  return WORKSPACE_TABS.includes(value as ProjectWorkspaceTab)
    ? value as ProjectWorkspaceTab
    : 'details';
}

export default function ProjectsModule({ 
  employees, 
  currentRole, 
  currentUserId, 
  currentEmployeeId,
  currentUserName,
  onAddNotification
}: ProjectsModuleProps) {
  
  // Projects State
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [workspaceTab, setWorkspaceTab] = useState<ProjectWorkspaceTab>(() => getWorkspaceTab(searchParams.get('tab')));

  useEffect(() => {
    setWorkspaceTab(getWorkspaceTab(searchParams.get('tab')));
  }, [searchParams]);

  const handleWorkspaceTabChange = (tab: ProjectWorkspaceTab) => {
    setWorkspaceTab(tab);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('tab', tab);
      return next;
    });
  };

  // Modals Toggle
  const [isCreateProjOpen, setIsCreateProjOpen] = useState(false);
  const [isEditProjOpen, setIsEditProjOpen] = useState(false);
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [isAddVarOpen, setIsAddVarOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  // Form Fields: Create Project
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjManager] = useState('');
  const todayStr = new Date().toISOString().slice(0, 10);
  const in3Months = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
  const [newProjStart, setNewProjStart] = useState(todayStr);
  const [newProjEnd, setNewProjEnd] = useState(in3Months);
  const [newProjStatus, setNewProjStatus] = useState<Project['status']>('Active');
  const [newProjColor, setNewProjColor] = useState('bg-teal-500');

  // Form Fields: Edit Project
  const [editProjName, setEditProjName] = useState('');
  const [editProjDesc, setEditProjDesc] = useState('');
  const [editProjManager, setEditProjManager] = useState('');
  const [managerSearch, setManagerSearch] = useState('');
  const [editProjStart, setEditProjStart] = useState('');
  const [editProjEnd, setEditProjEnd] = useState('');
  const [editProjStatus, setEditProjStatus] = useState<Project['status']>('Active');
  const [editProjColor, setEditProjColor] = useState('bg-teal-500');

  // Form Fields: Add Document
  const [newDocName, setNewDocName] = useState('');
  const [newDocFileName, setNewDocFileName] = useState('');
  const [newDocSize, setNewDocSize] = useState('');
  const [newDocFile, setNewDocFile] = useState<File | null>(null);
  const [newDocDesc, setNewDocDesc] = useState('');

  // Form Fields: Edit Document
  const [isEditDocOpen, setIsEditDocOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<ProjectDocument | null>(null);
  const [editDocName, setEditDocName] = useState('');
  const [editDocDesc, setEditDocDesc] = useState('');

  // Form Fields: Add Shared Variable
  const [newVarKey, setNewVarKey] = useState('');
  const [newVarVal, setNewVarVal] = useState('');

  // Form Fields: Edit Shared Variable (Wordpad Canvas)
  const [editingVariable, setEditingVariable] = useState<SharedVariable | null>(null);
  const [isEditVarOpen, setIsEditVarOpen] = useState(false);
  const [editVarKey, setEditVarKey] = useState('');
  const [editVarVal, setEditVarVal] = useState('');
  const [editVarSecret, setEditVarSecret] = useState(false);
  const [editVarType, setEditVarType] = useState<SharedVariable['type']>('Environment');
  const [editVarDesc, setEditVarDesc] = useState('');

  // Form Fields: Add Scoped Task
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskAssigneeIds, setNewTaskAssigneeIds] = useState<string[]>([]);
  const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('High');
  const [newTaskDue, setNewTaskDue] = useState(todayStr);
  const [newTaskEst, setNewTaskEst] = useState(4);
  const [newTaskTagString, setNewTaskTagString] = useState('Feature, Code');
  const [creatingTask, setCreatingTask] = useState(false);

  // Form Fields: Edit Scoped Task
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Variable Mask Visibility Map
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});

  // Active Selected Project object
  const activeProject = projects.find(p => p.id === activeProjectId) || null;
  const canFilterTasksByMember = activeProject
    ? canFilterProjectTasks(currentRole, activeProject.manager, currentUserName)
    : false;

  // Comment Field per Task State
  const [newTaskComment, setNewTaskComment] = useState('');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [taskMemberFilter, setTaskMemberFilter] = useState('All');

  // Sub-Task State
  const [activeSubTaskTaskId, setActiveSubTaskTaskId] = useState<string | null>(null);
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [newSubTaskComment, setNewSubTaskComment] = useState('');
  // Members State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteRole, setInviteRole] = useState<'owner' | 'admin' | 'member' | 'viewer'>('member');
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [projectAssigneeId, setProjectAssigneeId] = useState('');

  const actionContext = {
    employees,
    currentRole,
    currentUserId,
    currentUserName,
    onAddNotification,
    projectId,
    navigate,
    projects,
    setProjects,
    isLoadingProjects,
    setIsLoadingProjects,
    activeProjectId,
    setActiveProjectId,
    setWorkspaceTab,
    setIsCreateProjOpen,
    setIsEditProjOpen,
    setIsAddDocOpen,
    setIsAddVarOpen,
    setIsAddTaskOpen,
    newProjName,
    setNewProjName,
    newProjDesc,
    setNewProjDesc,
    newProjManager,
    todayStr,
    in3Months,
    newProjStart,
    setNewProjStart,
    newProjEnd,
    setNewProjEnd,
    newProjStatus,
    newProjColor,
    editProjName,
    editProjDesc,
    editProjManager,
    editProjStart,
    editProjEnd,
    editProjStatus,
    editProjColor,
    newDocName,
    setNewDocName,
    setNewDocFileName,
    newDocSize,
    setNewDocSize,
    newDocFile,
    setNewDocFile,
    newDocDesc,
    setNewDocDesc,
    setIsEditDocOpen,
    editingDoc,
    setEditingDoc,
    editDocName,
    setEditDocName,
    editDocDesc,
    setEditDocDesc,
    newVarKey,
    setNewVarKey,
    newVarVal,
    setNewVarVal,
    editingVariable,
    setEditingVariable,
    setIsEditVarOpen,
    editVarKey,
    editVarVal,
    editVarSecret,
    editVarType,
    editVarDesc,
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
    setVisibleSecrets,
    activeProject,
    newTaskComment,
    setNewTaskComment,
    taskMemberFilter: canFilterTasksByMember ? taskMemberFilter : 'All',
    setActiveSubTaskTaskId,
    newSubTaskTitle,
    setNewSubTaskTitle,
    newSubTaskComment,
    setNewSubTaskComment,
    setIsInviteOpen,
    setInviteSearch,
    inviteRole,
    setInviteRole,
  };
  const { isAdminRole, canReviewTasks, visibleProjectTasks, handleCreateProject, handleUpdateProject, handleDeleteProject, handleSelectDocFile, handleAddDocument, handleDeleteDocument, handleOpenEditDoc, handleUpdateDocument, handleAddVariable, handleUpdateVariable, handleDeleteVariable, handleToggleSecretMask, handleAddScopedTask, handleUpdateTaskStatus, handleSubmitTaskReview, handleReviewTask, handleOpenEditTask, handleEditTaskSubmit, handleDeleteTask, handleAddCommentToTask, handleAddSubTask, handleUpdateSubTaskStatus, handleDeleteSubTask, handleInviteMember, handleRemoveMember } = useProjectActions({ context: actionContext });

  const getStatusBadgeColor = (status: Project['status']) => {
    switch (status) {
      case 'Active': return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Completed': return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'On Hold': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Blocked': return 'bg-rose-50 text-rose-800 border-rose-200 animate-pulse';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getPriorityBadgeColor = (priority: Task['priority']) => {
    switch (priority) {
      case 'Critical': return 'bg-rose-50 text-rose-800 border-rose-100 font-black animate-pulse';
      case 'High': return 'bg-amber-50 text-amber-800 border-amber-100';
      case 'Medium': return 'bg-blue-50 text-blue-800 border-blue-100';
      default: return 'bg-slate-50 text-slate-650 border-slate-100';
    }
  };

  const workspaceContext = {
    employees,
    currentUserId,
    currentEmployeeId,
    navigate,
    UPLOADS_BASE_URL,
    projects,
    workspaceTab,
    setIsEditProjOpen,
    setIsAddDocOpen,
    setIsAddVarOpen,
    setIsAddTaskOpen,
    setEditProjName,
    setEditProjDesc,
    setEditProjManager,
    setManagerSearch,
    setEditProjStart,
    setEditProjEnd,
    setEditProjStatus,
    setEditProjColor,
    setEditingVariable,
    setIsEditVarOpen,
    setEditVarKey,
    setEditVarVal,
    setEditVarSecret,
    setEditVarType,
    setEditVarDesc,
    visibleSecrets,
    activeProject,
    newTaskComment,
    setNewTaskComment,
    activeTaskId,
    setActiveTaskId,
    taskMemberFilter,
    setTaskMemberFilter,
    activeSubTaskTaskId,
    setActiveSubTaskTaskId,
    newSubTaskTitle,
    setNewSubTaskTitle,
    setIsInviteOpen,
    isAdminRole,
    canReviewTasks,
    canFilterTasksByMember,
    visibleProjectTasks,
    handleDeleteProject,
    handleDeleteDocument,
    handleOpenEditDoc,
    handleDeleteVariable,
    handleToggleSecretMask,
    handleUpdateTaskStatus,
    handleSubmitTaskReview,
    handleReviewTask,
    handleOpenEditTask,
    handleDeleteTask,
    handleAddCommentToTask,
    handleAddSubTask,
    handleUpdateSubTaskStatus,
    handleDeleteSubTask,
    handleRemoveMember,
    getPriorityBadgeColor,
  };

  const dialogContext = {
    employees,
    isCreateProjOpen,
    setIsCreateProjOpen,
    isEditProjOpen,
    setIsEditProjOpen,
    isAddDocOpen,
    setIsAddDocOpen,
    isAddVarOpen,
    setIsAddVarOpen,
    isAddTaskOpen,
    setIsAddTaskOpen,
    newProjName,
    setNewProjName,
    newProjDesc,
    setNewProjDesc,
    newProjStart,
    setNewProjStart,
    newProjEnd,
    setNewProjEnd,
    newProjStatus,
    setNewProjStatus,
    newProjColor,
    setNewProjColor,
    editProjName,
    setEditProjName,
    editProjDesc,
    setEditProjDesc,
    editProjManager,
    setEditProjManager,
    managerSearch,
    setManagerSearch,
    editProjStart,
    setEditProjStart,
    editProjEnd,
    setEditProjEnd,
    editProjStatus,
    setEditProjStatus,
    editProjColor,
    setEditProjColor,
    newDocName,
    setNewDocName,
    newDocFileName,
    newDocSize,
    newDocFile,
    newDocDesc,
    setNewDocDesc,
    isEditDocOpen,
    setIsEditDocOpen,
    editingDoc,
    setEditingDoc,
    editDocName,
    setEditDocName,
    editDocDesc,
    setEditDocDesc,
    newVarKey,
    setNewVarKey,
    newVarVal,
    setNewVarVal,
    editingVariable,
    setEditingVariable,
    isEditVarOpen,
    setIsEditVarOpen,
    editVarKey,
    setEditVarKey,
    editVarVal,
    setEditVarVal,
    editVarSecret,
    setEditVarSecret,
    editVarType,
    setEditVarType,
    editVarDesc,
    setEditVarDesc,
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
    isEditTaskOpen,
    setIsEditTaskOpen,
    editingTask,
    setEditingTask,
    activeProject,
    isInviteOpen,
    setIsInviteOpen,
    inviteSearch,
    setInviteSearch,
    inviteRole,
    setInviteRole,
    assigneeSearch,
    setAssigneeSearch,
    projectAssigneeId,
    setProjectAssigneeId,
    handleCreateProject,
    handleUpdateProject,
    handleDeleteProject,
    handleSelectDocFile,
    handleAddDocument,
    handleUpdateDocument,
    handleAddVariable,
    handleUpdateVariable,
    handleAddScopedTask,
    handleEditTaskSubmit,
    handleDeleteTask,
    handleInviteMember,
  };


  return (
    <div className="space-y-6 text-slate-800 animate-fadeIn">
      
      {/* Top action row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">Active Project Hub</h2>
          <p className="text-sm text-gray-500">
            Securely store project documents, manage server keys/credentials, and track scoped tasks on Kanban boards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Admin Create Project trigger */}
          {isAdminRole && (
            <button
              onClick={() => setIsCreateProjOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-emerald-500/15 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus className="w-4 h-4 stroke-[3px]" />
              <span>Create Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Workspace Panel */}
      <div className="w-full">

        {/* WORKSPACE AREA */}
        {isLoadingProjects ? (
          <div className="bg-white border border-slate-100 rounded-2xl shadow-xs min-h-[580px] flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
            <p className="text-xs font-bold">Loading project…</p>
          </div>
        ) : activeProject ? (
          <div className="bg-white border border-slate-100/95 rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[580px]">
            
            {/* Project Header Bar */}
            <div className="p-6 border-b border-slate-100 bg-slate-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full shrink-0 ${activeProject.color}`}></span>
                  <h3 className="text-base font-black text-slate-900">{activeProject.name}</h3>
                  {isAdminRole && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setEditProjName(activeProject.name);
                          setEditProjDesc(activeProject.description);
                          setEditProjManager(activeProject.manager);
                          setEditProjStart(activeProject.startDate);
                          setEditProjEnd(activeProject.endDate);
                          setEditProjStatus(activeProject.status);
                          setEditProjColor(activeProject.color);
                          setManagerSearch('');
                          setIsEditProjOpen(true);
                        }}
                        className="text-slate-400 hover:text-teal-800 transition p-1 rounded hover:bg-slate-100 cursor-pointer"
                        title="Edit Project Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(activeProject?.id)}
                        className="text-slate-400 hover:text-rose-600 transition p-1 rounded hover:bg-slate-100 cursor-pointer"
                        title="Archive Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  Project Lead: <span className="text-slate-800 font-black">{activeProject.manager}</span> • Duration: <span className="text-slate-700 font-bold">{activeProject.startDate} to {activeProject.endDate}</span>
                </p>
              </div>

              {/* Status Indicator */}
              <div className="shrink-0 flex items-center gap-2">
                <button
                  onClick={() => navigate(`/projects/${activeProject?.id}/board`)}
                  className="px-3 py-1.5 bg-teal-800 hover:bg-teal-700 text-white rounded-lg text-[10px] font-extrabold transition flex items-center gap-1.5 shadow-sm shadow-teal-900/10 cursor-pointer"
                  title="Open Kanban Board"
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                  <span>Open Board</span>
                </button>
                <span className={`text-xs px-3 py-1 font-bold uppercase rounded-full border ${getStatusBadgeColor(activeProject.status)}`}>
                  {activeProject.status}
                </span>
              </div>
            </div>

            <ProjectWorkspaceTabs
              project={activeProject}
              activeTab={workspaceTab}
              onChange={handleWorkspaceTabChange}
            />

            <ProjectWorkspaceContent context={workspaceContext} />

          </div>
        ) : (
          <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 shadow-xs min-h-[580px] flex flex-col items-center justify-center">
            <FolderOpen className="w-12 h-12 text-slate-300 mb-2" />
            <h3 className="text-sm font-black text-slate-900 uppercase">No Project Selected</h3>
            <p className="text-xs text-slate-450 mt-1 max-w-sm font-semibold">
              Establish a new project to open its document workspace and secrets logs.
            </p>
          </div>
        )}

      </div>

      <ProjectDialogs context={dialogContext} />

    </div>
  );
}
