import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Layers, 
  FolderOpen, 
  Plus, 
  FileText, 
  Eye, 
  EyeOff, 
  Key, 
  Trash2, 
  Download, 
  Check, 
  Calendar, 
  Users, 
  Tag, 
  Clock, 
  AlertCircle, 
  Settings, 
  Sparkles,
  Search,
  CheckCircle2,
  Lock,
  Edit2,
  ArrowRight,
  ChevronRight,
  ListTodo,
  FileCode,
  Paperclip,
  UserCheck,
  X
} from 'lucide-react';
import { Employee, Role, Task } from '../../types';
import RichTextEditor from '../../components/RichTextEditor';
import * as projectApi from '../../services/project';
import type { ProjectDoc } from '../../services/project';

function toLocalProject(doc: ProjectDoc): Project {
  return {
    id: doc._id,
    name: doc.name,
    description: doc.description,
    status: doc.status,
    manager: doc.manager,
    startDate: doc.startDate ?? '',
    endDate: doc.endDate ?? '',
    color: doc.color,
    documents: doc.documents.map((d) => ({
      id: d._id,
      name: d.name,
      size: d.size,
      uploadedBy: d.uploadedBy,
      uploadedAt: d.uploadedAt ?? '',
      description: d.description,
    })),
    sharedVariables: doc.sharedVariables.map((v) => ({
      id: v._id,
      key: v.key,
      value: v.value,
      isSecret: v.isSecret,
      type: v.type,
      description: v.description,
      updatedBy: v.updatedBy,
      updatedAt: v.updatedAt ?? '',
    })),
    tasks: doc.tasks,
  };
}

export interface ProjectDocument {
  id: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  description?: string;
}

export interface SharedVariable {
  id: string;
  key: string;
  value: string;
  isSecret: boolean;
  type: 'Environment' | 'Server Creds' | 'Database' | 'Other';
  description: string;
  updatedBy: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'Planning' | 'Active' | 'Blocked' | 'On Hold' | 'Completed';
  manager: string;
  startDate: string;
  endDate: string;
  color: string;
  documents: ProjectDocument[];
  sharedVariables: SharedVariable[];
  tasks: Task[]; // Scoped tasks directly inside the project!
}

interface ProjectsModuleProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentUserName: string;
  onAddNotification: (title: string, message: string, type: 'attendance' | 'shift' | 'task' | 'hr' | 'leave') => void;
}

const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-figma',
    name: 'Figma Design System',
    description: 'Establish the core component UI kit, color guidelines, responsive layouts, and modern typography tokens.',
    status: 'Active',
    manager: 'David Vance',
    startDate: '2026-06-01',
    endDate: '2026-08-31',
    color: 'bg-indigo-500',
    documents: [
      {
        id: 'doc-fig-1',
        name: 'Design_Guidelines_v2.pdf',
        size: '4.8 MB',
        uploadedBy: 'Elena Rodriguez',
        uploadedAt: '2026-06-15T11:00:00.000Z',
        description: 'Typography scales, palette tokens, and border radius rules.'
      },
      {
        id: 'doc-fig-2',
        name: 'Figma_Sync_Tokens.json',
        size: '124 KB',
        uploadedBy: 'Alex Rivera',
        uploadedAt: '2026-06-28T14:30:00.000Z',
        description: 'Exported JSON variables for Vite build configurations.'
      }
    ],
    sharedVariables: [
      {
        id: 'var-fig-1',
        key: 'FIGMA_DEV_TOKEN',
        value: 'fig_d843n7f198h3f9h8a1h37f918g3',
        isSecret: true,
        type: 'Environment',
        description: 'Figma REST API connection credential.',
        updatedBy: 'David Vance',
        updatedAt: '2026-06-02T09:00:00.000Z'
      },
      {
        id: 'var-fig-2',
        key: 'THEME_COLOR_PRIMARY',
        value: '#0EA5E9',
        isSecret: false,
        type: 'Other',
        description: 'Primary Sky Tailwind theme color.',
        updatedBy: 'Elena Rodriguez',
        updatedAt: '2026-06-12T10:00:00.000Z'
      }
    ],
    tasks: [
      {
        id: 'task-fig-101',
        title: 'Review Brand Guide compliance',
        description: 'Ensure color token mappings fully align with new corporate palette guidelines.',
        assignedToId: 'emp-101', // Alex Rivera
        priority: 'High',
        dueDate: '2026-07-20',
        estimatedHours: 5,
        status: 'In Progress',
        attachments: [],
        tags: ['Design', 'Review'],
        comments: []
      },
      {
        id: 'task-fig-102',
        title: 'Export Vector SVG assets',
        description: 'Compile and optimize icons as standalone inline components.',
        assignedToId: 'emp-106',
        priority: 'Low',
        dueDate: '2026-07-25',
        estimatedHours: 8,
        status: 'Assigned',
        attachments: [],
        tags: ['Assets'],
        comments: []
      }
    ]
  },
  {
    id: 'proj-keepreact',
    name: 'Keep React Framework',
    description: 'Port older component assets into modern functional typescript modules with built-in Tailwind parameters.',
    status: 'Active',
    manager: 'Michael Chang',
    startDate: '2026-05-10',
    endDate: '2026-09-15',
    color: 'bg-emerald-500',
    documents: [
      {
        id: 'doc-keep-1',
        name: 'Technical_Spec_v1.md',
        size: '18 KB',
        uploadedBy: 'Michael Chang',
        uploadedAt: '2026-05-12T08:30:00.000Z',
        description: 'Architectural specifications and framework dependencies.'
      }
    ],
    sharedVariables: [
      {
        id: 'var-keep-1',
        key: 'NPM_PUBLISH_SECRET',
        value: 'npm_sh71f28b713bf7821cde098711efab72',
        isSecret: true,
        type: 'Server Creds',
        description: 'Token to publish component library to company repository.',
        updatedBy: 'Michael Chang',
        updatedAt: '2026-05-11T16:00:00.000Z'
      },
      {
        id: 'var-keep-2',
        key: 'REPO_STAGING_URL',
        value: 'https://staging.registry.company.com',
        isSecret: false,
        type: 'Database',
        description: 'Internal docker registry mirror.',
        updatedBy: 'Daniel Craig',
        updatedAt: '2026-05-15T09:44:00.000Z'
      }
    ],
    tasks: [
      {
        id: 'task-keep-201',
        title: 'Implement dynamic portal tooltips',
        description: 'Ensure tooltips render relative to overlay elements using popper calculations.',
        assignedToId: 'emp-101',
        priority: 'Medium',
        dueDate: '2026-07-15',
        estimatedHours: 4,
        status: 'In Progress',
        attachments: [],
        tags: ['React', 'Feature'],
        comments: [
          {
            id: 'c-kp-1',
            authorName: 'Michael Chang',
            authorRole: 'Team Lead',
            text: 'Ensure keyboard accessibility (ESC key to close) is supported.',
            createdAt: '2026-07-08T14:00:00Z'
          }
        ]
      },
      {
        id: 'task-keep-202',
        title: 'Write Jest accessibility test specs',
        description: 'Verify screen readers can register dropdown states dynamically.',
        assignedToId: 'emp-107',
        priority: 'High',
        dueDate: '2026-07-18',
        estimatedHours: 6,
        status: 'Blocked',
        attachments: [],
        tags: ['QA', 'A11y'],
        comments: []
      }
    ]
  },
  {
    id: 'proj-staticmania',
    name: 'Static Mania Assets',
    description: 'Develop optimized static landing pages, high contrast layouts, and conversion templates.',
    status: 'Completed',
    manager: 'Sarah Jenkins',
    startDate: '2026-02-01',
    endDate: '2026-06-30',
    color: 'bg-amber-500',
    documents: [
      {
        id: 'doc-static-1',
        name: 'SEO_Performance_Report.pdf',
        size: '1.2 MB',
        uploadedBy: 'Liam O\'Connor',
        uploadedAt: '2026-06-29T10:00:00.000Z',
        description: 'Lighthouse scoring audit showing 100/100 performance results.'
      }
    ],
    sharedVariables: [
      {
        id: 'var-static-1',
        key: 'ANALYTICS_MEASUREMENT_ID',
        value: 'G-7F918F9182',
        isSecret: false,
        type: 'Environment',
        description: 'Google Analytics public verification tag.',
        updatedBy: 'Sarah Jenkins',
        updatedAt: '2026-02-10T11:00:00.000Z'
      }
    ],
    tasks: [
      {
        id: 'task-static-301',
        title: 'Optimize hero images compression',
        description: 'Convert raw splash screen photos into high fidelity WebP extensions.',
        assignedToId: 'emp-106',
        priority: 'Low',
        dueDate: '2026-06-25',
        estimatedHours: 3,
        status: 'Completed',
        attachments: [],
        tags: ['SEO', 'Media'],
        comments: []
      }
    ]
  }
];

export default function ProjectsModule({ 
  employees, 
  currentRole, 
  currentUserId, 
  currentUserName,
  onAddNotification
}: ProjectsModuleProps) {
  
  // Projects State
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('wms_projects_v2');
    return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const saved = localStorage.getItem('wms_projects_v2');
    const parsed: Project[] = saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    return parsed.length > 0 ? parsed[0].id : 'proj-figma';
  });

  const [workspaceTab, setWorkspaceTab] = useState<'details' | 'documents' | 'secrets' | 'tasks'>('details');

  // Search/Filters
  const [projectSearch, setProjectSearch] = useState('');

  // Modals Toggle
  const [isCreateProjOpen, setIsCreateProjOpen] = useState(false);
  const [isEditProjOpen, setIsEditProjOpen] = useState(false);
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [isAddVarOpen, setIsAddVarOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  // Form Fields: Create Project
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjManager, setNewProjManager] = useState('David Vance');
  const [newProjStart, setNewProjStart] = useState('2026-07-10');
  const [newProjEnd, setNewProjEnd] = useState('2026-10-31');
  const [newProjStatus, setNewProjStatus] = useState<Project['status']>('Active');
  const [newProjColor, setNewProjColor] = useState('bg-teal-500');

  // Form Fields: Edit Project
  const [editProjName, setEditProjName] = useState('');
  const [editProjDesc, setEditProjDesc] = useState('');
  const [editProjManager, setEditProjManager] = useState('');
  const [editProjStart, setEditProjStart] = useState('');
  const [editProjEnd, setEditProjEnd] = useState('');
  const [editProjStatus, setEditProjStatus] = useState<Project['status']>('Active');
  const [editProjColor, setEditProjColor] = useState('bg-teal-500');

  // Form Fields: Add Document
  const [newDocName, setNewDocName] = useState('');
  const [newDocSize, setNewDocSize] = useState('1.5 MB');
  const [newDocDesc, setNewDocDesc] = useState('');

  // Form Fields: Add Shared Variable
  const [newVarKey, setNewVarKey] = useState('');
  const [newVarVal, setNewVarVal] = useState('');
  const [newVarSecret, setNewVarSecret] = useState(true);
  const [newVarType, setNewVarType] = useState<SharedVariable['type']>('Environment');
  const [newVarDesc, setNewVarDesc] = useState('');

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
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState('emp-101');
  const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('High');
  const [newTaskDue, setNewTaskDue] = useState('2026-07-15');
  const [newTaskEst, setNewTaskEst] = useState(4);
  const [newTaskTagString, setNewTaskTagString] = useState('Feature, Code');

  // Variable Mask Visibility Map
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});

  // Active Selected Project object
  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0];

  // Comment Field per Task State
  const [newTaskComment, setNewTaskComment] = useState('');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // Sync to Storage
  useEffect(() => {
    localStorage.setItem('wms_projects_v2', JSON.stringify(projects));
  }, [projects]);

  // Load real projects from the backend when reachable
  useEffect(() => {
    projectApi.listProjects()
      .then((list) => {
        if (list.length === 0) return;
        setProjects(list.map(toLocalProject));
        setActiveProjectId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  // Replace a project with the server's authoritative version
  const replaceProject = (server: ProjectDoc) => {
    setProjects(prev => prev.map(p => p.id === server._id ? toLocalProject(server) : p));
  };

  const isAdminRole = true; // Allowed for all roles to facilitate complete Project CRUD testing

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
      tasks: []
    };

    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newProject.id);
    setIsCreateProjOpen(false);

    // Reset Form
    setNewProjName('');
    setNewProjDesc('');
    setNewProjStart('2026-07-10');
    setNewProjEnd('2026-10-31');

    projectApi.createProject({
      name: newProject.name,
      description: newProject.description,
      status: newProject.status,
      manager: newProject.manager,
      startDate: newProject.startDate || null,
      endDate: newProject.endDate || null,
      color: newProject.color,
    })
      .then(created => {
        setProjects(prev => [toLocalProject(created), ...prev.filter(p => p.id !== newProject.id)]);
        setActiveProjectId(created._id);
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
      if (p.id === activeProject.id) {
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

    projectApi.updateProject(activeProject.id, {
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

  const handleDeleteProject = (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to archive and remove this project from your workspace? All tasks, secrets, and files will be deleted.')) return;
    
    const remaining = projects.filter(p => p.id !== id);
    setProjects(remaining);
    if (activeProjectId === id && remaining.length > 0) {
      setActiveProjectId(remaining[0].id);
    }

    projectApi.deleteProject(id).catch(() => {});
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !activeProject) return;

    const newDoc: ProjectDocument = {
      id: `doc-${Date.now()}`,
      name: newDocName,
      size: newDocSize,
      uploadedBy: currentUserName,
      uploadedAt: new Date().toISOString(),
      description: newDocDesc
    };

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          documents: [newDoc, ...p.documents]
        };
      }
      return p;
    }));

    setNewDocName('');
    setNewDocDesc('');
    setIsAddDocOpen(false);

    projectApi.addDocument(activeProject.id, {
      name: newDoc.name,
      size: newDoc.size,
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
      if (p.id === activeProject.id) {
        return {
          ...p,
          documents: p.documents.filter(d => d.id !== docId)
        };
      }
      return p;
    }));

    projectApi.deleteDocument(activeProject.id, docId).then(replaceProject).catch(() => {});
  };

  const handleAddVariable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVarKey.trim() || !newVarVal.trim() || !activeProject) return;

    const newVar: SharedVariable = {
      id: `var-${Date.now()}`,
      key: newVarKey.toUpperCase().replace(/\s+/g, '_'),
      value: newVarVal,
      isSecret: newVarSecret,
      type: newVarType,
      description: newVarDesc,
      updatedBy: currentUserName,
      updatedAt: new Date().toISOString()
    };

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          sharedVariables: [newVar, ...p.sharedVariables]
        };
      }
      return p;
    }));

    setNewVarKey('');
    setNewVarVal('');
    setNewVarDesc('');
    setIsAddVarOpen(false);

    projectApi.addVariable(activeProject.id, {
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
      if (p.id === activeProject.id) {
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

    projectApi.updateVariable(activeProject.id, editingVariable.id, {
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
      if (p.id === activeProject.id) {
        return {
          ...p,
          sharedVariables: p.sharedVariables.filter(v => v.id !== varId)
        };
      }
      return p;
    }));

    projectApi.deleteVariable(activeProject.id, varId).then(replaceProject).catch(() => {});
  };

  const handleToggleSecretMask = (varId: string) => {
    setVisibleSecrets(prev => ({
      ...prev,
      [varId]: !prev[varId]
    }));
  };

  // Task Handlers
  const handleAddScopedTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDesc.trim() || !activeProject) return;

    const tags = newTaskTagString.split(',').map(t => t.trim()).filter(Boolean);

    const newTask: Task = {
      id: `task-sc-${Date.now()}`,
      title: newTaskTitle,
      description: newTaskDesc,
      assignedToId: newTaskAssigneeId,
      priority: newTaskPriority,
      dueDate: newTaskDue,
      estimatedHours: newTaskEst,
      status: 'Assigned',
      attachments: [],
      tags,
      comments: []
    };

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          tasks: [...p.tasks, newTask]
        };
      }
      return p;
    }));

    setNewTaskTitle('');
    setNewTaskDesc('');
    setNewTaskTagString('Feature, Code');
    setIsAddTaskOpen(false);

    projectApi.addProjectTask(activeProject.id, {
      title: newTask.title,
      description: newTask.description,
      assignedToId: newTask.assignedToId,
      assignedByName: employees.find(emp => emp.id === newTaskAssigneeId)
        ? `${employees.find(emp => emp.id === newTaskAssigneeId)!.firstName} ${employees.find(emp => emp.id === newTaskAssigneeId)!.lastName}`
        : '',
      priority: newTask.priority,
      dueDate: newTask.dueDate,
      estimatedHours: newTask.estimatedHours,
      tags: newTask.tags,
    }).then(replaceProject).catch(() => {});

    // Notification trigger
    const assignee = employees.find(emp => emp.id === newTaskAssigneeId);
    onAddNotification(
      'New Scoped Task',
      `Task "${newTask.title}" has been assigned to ${assignee ? assignee.firstName : 'Alex'} under ${activeProject.name}.`,
      'task'
    );
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: Task['status']) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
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

    projectApi.updateProjectTask(activeProject.id, taskId, { status: newStatus }).then(replaceProject).catch(() => {});
  };

  const handleAddCommentToTask = (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    if (!newTaskComment.trim() || !activeProject) return;

    setProjects(prev => prev.map(p => {
      if (p.id === activeProject.id) {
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
                  createdAt: new Date().toISOString()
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

    projectApi.addTaskComment(activeProject.id, taskId, newTaskComment)
      .then(replaceProject)
      .catch(() => {});
  };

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

  // Filter projects by search
  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
    p.manager.toLowerCase().includes(projectSearch.toLowerCase())
  );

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
          {/* Search Bar */}
          <div className="relative bg-slate-50 rounded-xl border border-slate-200/60 overflow-hidden flex items-center pr-3">
            <input
              type="text"
              placeholder="Search Projects..."
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              className="pl-3.5 pr-8 py-2 text-xs font-semibold bg-transparent border-none focus:outline-none placeholder-slate-400 w-44 md:w-56"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 pointer-events-none" />
          </div>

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

      {/* Main Grid: Projects Column Left + Workspace Panel Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* PROJECTS SIDE PANEL */}
        <div className="xl:col-span-4 bg-white border border-slate-100/90 rounded-2xl p-4 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100/50 pb-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Project Portfolio ({filteredProjects.length})</p>
            <button
              onClick={() => setIsCreateProjOpen(true)}
              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-extrabold transition flex items-center gap-1 cursor-pointer shadow-xs shadow-emerald-500/10"
              title="Add New Project"
            >
              <Plus className="w-3 h-3 stroke-[2.5px]" />
              <span>Add Project</span>
            </button>
          </div>
          
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {filteredProjects.map(proj => {
              const isSelected = activeProjectId === proj.id;
              const completedTasks = proj.tasks.filter(t => t.status === 'Completed').length;
              const totalTasks = proj.tasks.length;
              const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    setActiveProjectId(proj.id);
                    setWorkspaceTab('details');
                  }}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition flex flex-col gap-3 ${
                    isSelected 
                      ? 'bg-slate-50/50 border-slate-200 shadow-xs ring-1 ring-slate-100' 
                      : 'bg-transparent border-transparent hover:bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-3 w-3 rounded-full shrink-0 ${proj.color || 'bg-slate-400'}`}></span>
                      <h4 className="font-extrabold text-xs text-slate-900 truncate">{proj.name}</h4>
                    </div>

                    <span className={`text-[9px] px-2 py-0.5 font-bold uppercase rounded border ${getStatusBadgeColor(proj.status)}`}>
                      {proj.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 font-semibold line-clamp-2 leading-relaxed">
                    {proj.description}
                  </p>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase">
                      <span>Tasks Progress</span>
                      <span>{completedTasks}/{totalTasks} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-teal-800 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>

                  {/* Manager and Details Link */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[10px] text-slate-400 font-bold uppercase">
                    <span>PM: {proj.manager}</span>
                    <span className="flex items-center gap-0.5 text-teal-850 hover:text-teal-700">
                      <span>Workspace</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredProjects.length === 0 && (
              <div className="text-center p-8 text-slate-400 text-xs font-semibold">
                No projects matched your search criteria.
              </div>
            )}
          </div>
        </div>

        {/* WORKSPACE AREA (RIGHT) */}
        {activeProject ? (
          <div className="xl:col-span-8 bg-white border border-slate-100/95 rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[580px]">
            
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
                          setIsEditProjOpen(true);
                        }}
                        className="text-slate-400 hover:text-teal-800 transition p-1 rounded hover:bg-slate-100 cursor-pointer"
                        title="Edit Project Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(activeProject.id)}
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
              <div className="shrink-0">
                <span className={`text-xs px-3 py-1 font-bold uppercase rounded-full border ${getStatusBadgeColor(activeProject.status)}`}>
                  {activeProject.status}
                </span>
              </div>
            </div>

            {/* Navigation Tabs for Workspace */}
            <div className="flex border-b border-slate-100 bg-slate-50/50 p-1">
              <button
                onClick={() => setWorkspaceTab('details')}
                className={`flex-1 sm:flex-initial py-2.5 px-5 text-xs font-bold transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
                  workspaceTab === 'details' 
                    ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-100' 
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Basic Details</span>
              </button>

              <button
                onClick={() => setWorkspaceTab('documents')}
                className={`flex-1 sm:flex-initial py-2.5 px-5 text-xs font-bold transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
                  workspaceTab === 'documents' 
                    ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-100' 
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Documents ({activeProject.documents.length})</span>
              </button>

              <button
                onClick={() => setWorkspaceTab('secrets')}
                className={`flex-1 sm:flex-initial py-2.5 px-5 text-xs font-bold transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
                  workspaceTab === 'secrets' 
                    ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-100' 
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Shared variables ({activeProject.sharedVariables.length})</span>
              </button>

              <button
                onClick={() => setWorkspaceTab('tasks')}
                className={`flex-1 sm:flex-initial py-2.5 px-5 text-xs font-bold transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
                  workspaceTab === 'tasks' 
                    ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-100' 
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                }`}
              >
                <ListTodo className="w-3.5 h-3.5" />
                <span>Task Management ({activeProject.tasks.length})</span>
              </button>
            </div>

            {/* TAB PANES */}
            <div className="p-6 flex-1 text-left">
              
              {/* TAB 1: BASIC DETAILS */}
              {workspaceTab === 'details' && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Summary card */}
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider block">Description</h4>
                    <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                      {activeProject.description}
                    </p>
                  </div>

                  {/* Metadata and progress details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">Project Timeline</span>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="w-4 h-4 text-teal-800" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.startDate} to {activeProject.endDate}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">PM / Coordinator</span>
                      <div className="flex items-center gap-2 mt-1">
                        <UserCheck className="w-4 h-4 text-teal-800" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.manager}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">Deliverables Status</span>
                      <div className="flex items-center gap-2 mt-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.tasks.filter(t => t.status === 'Completed').length} Completed Tasks
                        </span>
                      </div>
                    </div>

                  </div>

                  {/* Fast Action Board */}
                  <div className="border border-slate-100 rounded-2xl p-5 space-y-4">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-teal-800" />
                      <span>Project Quick Summary</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                      This secure portal coordinates all related credentials, documents, and task allocations under single-screen boundaries. Use the document or secret tabs above to manage environment variables or shared server logs.
                    </p>
                  </div>

                  {/* Project Controls Panel */}
                  {isAdminRole && (
                    <div className="border border-slate-150 rounded-2xl p-5 space-y-4 bg-slate-50/10">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
                            <Settings className="w-4 h-4 text-teal-800" />
                            <span>Administrative Workspace Controls (CRUD)</span>
                          </h4>
                          <p className="text-[10px] text-slate-500 font-semibold mt-1">
                            Directly modify basic parameters, update coordinator assignment, adjust timeline boundaries, or permanently delete the workspace.
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            onClick={() => {
                              setEditProjName(activeProject.name);
                              setEditProjDesc(activeProject.description);
                              setEditProjManager(activeProject.manager);
                              setEditProjStart(activeProject.startDate);
                              setEditProjEnd(activeProject.endDate);
                              setEditProjStatus(activeProject.status);
                              setEditProjColor(activeProject.color);
                              setIsEditProjOpen(true);
                            }}
                            className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-teal-850" />
                            <span>Edit Project</span>
                          </button>

                          <button
                            onClick={() => handleDeleteProject(activeProject.id)}
                            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-750 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Project</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* TAB 2: DOCUMENTS */}
              {workspaceTab === 'documents' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Documents action header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project Reference Files</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Secure attachment storage for engineering and spec files.</p>
                    </div>

                    <button
                      onClick={() => setIsAddDocOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Upload File</span>
                    </button>
                  </div>

                  {/* Document Rows */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {activeProject.documents.map(doc => (
                      <div 
                        key={doc.id}
                        className="p-3.5 bg-slate-50/30 hover:bg-slate-50 border border-slate-100/80 rounded-xl flex items-center justify-between gap-4 transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="h-8 w-8 bg-teal-50 text-teal-800 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          
                          <div className="min-w-0">
                            <h5 className="font-extrabold text-xs text-slate-900 truncate">{doc.name}</h5>
                            <p className="text-[10px] text-slate-500 font-semibold line-clamp-1 mt-0.5">
                              {doc.description || 'No description supplied.'}
                            </p>
                            <p className="text-[9px] text-slate-400 font-semibold mt-0.5">
                              Size: {doc.size} • Uploaded by {doc.uploadedBy} on {new Date(doc.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Mock download alert */}
                          <button
                            onClick={() => alert(`Initiating mock download sequence for ${doc.name}. File secure checksum verified.`)}
                            className="p-1.5 hover:bg-white text-slate-500 hover:text-slate-900 border border-transparent hover:border-slate-150 rounded-lg transition shrink-0 cursor-pointer"
                            title="Download reference"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-transparent hover:border-rose-150 rounded-lg transition shrink-0 cursor-pointer"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {activeProject.documents.length === 0 && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No documents have been uploaded to this project yet.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 3: SHARED VARIABLES */}
              {workspaceTab === 'secrets' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Variables action header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Configuration Keys & Server Credentials</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Store sensitive env keys, server access parameters, or database ports safely.</p>
                    </div>

                    <button
                      onClick={() => setIsAddVarOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Variable</span>
                    </button>
                  </div>

                  {/* Variables rows */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {activeProject.sharedVariables.map(v => {
                      const isRevealed = !!visibleSecrets[v.id];
                      return (
                        <div 
                          key={v.id}
                          className="p-4 bg-slate-50/40 hover:bg-slate-50 border border-slate-150/70 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 transition"
                        >
                          <div className="space-y-1 text-left min-w-0 md:flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-xs text-slate-900 font-mono tracking-tight bg-slate-100 px-2 py-0.5 rounded">
                                {v.key}
                              </span>
                              <span className={`text-[8px] px-2 py-0.2 rounded font-black uppercase ${
                                v.isSecret ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {v.isSecret ? 'Secret / Key' : v.type}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold line-clamp-1">
                              {v.description || 'No description provided.'}
                            </p>
                            <p className="text-[9px] text-slate-400 font-bold">
                              Modified by {v.updatedBy} • {new Date(v.updatedAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                            {/* Masked / Revealed Value with Rich Preview */}
                            <div className="bg-white/95 px-3 py-1.5 rounded-xl border border-slate-150 min-w-[200px] max-w-xs text-left shrink-0 overflow-hidden shadow-2xs">
                              {v.isSecret && !isRevealed ? (
                                <span className="font-mono text-xs font-black text-slate-400 block tracking-widest text-center py-1">
                                  •••••••••••••••••
                                </span>
                              ) : (
                                <div 
                                  className="text-[10px] text-slate-600 line-clamp-2 leading-normal overflow-hidden max-h-12 border-l-2 border-teal-850 pl-2 bg-slate-50/50 py-1 rounded"
                                  dangerouslySetInnerHTML={{ __html: v.value || '<i>(Empty document)</i>' }}
                                />
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1.5 shrink-0 justify-end">
                              {v.isSecret && (
                                <button
                                  onClick={() => handleToggleSecretMask(v.id)}
                                  className="p-1.5 bg-white hover:bg-slate-100 text-slate-500 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                  title={isRevealed ? 'Hide variable value' : 'Show variable value'}
                                >
                                  {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setEditingVariable(v);
                                  setEditVarKey(v.key);
                                  setEditVarVal(v.value);
                                  setEditVarType(v.type);
                                  setEditVarSecret(v.isSecret);
                                  setEditVarDesc(v.description);
                                  setIsEditVarOpen(true);
                                }}
                                className="p-1.5 bg-white hover:bg-slate-100 text-slate-500 hover:text-teal-850 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                title="Edit Variable Document"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteVariable(v.id)}
                                className="p-1.5 bg-white hover:bg-rose-50 hover:border-rose-150 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                title="Remove variable"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                        </div>
                      );
                    })}

                    {activeProject.sharedVariables.length === 0 && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No environment credentials or keys are registered under this project.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 4: TASK MANAGEMENT */}
              {workspaceTab === 'tasks' && (
                <div className="space-y-4 animate-fadeIn text-left">
                  
                  {/* Task Actions header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project-Scoped Task Board</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Manage, review comments, and assign tasks specifically for this project.</p>
                    </div>

                    <button
                      onClick={() => setIsAddTaskOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Create Task</span>
                    </button>
                  </div>

                  {/* Scoped Task Lists */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[380px] overflow-y-auto pr-1">
                    {activeProject.tasks.map(task => {
                      const assignee = employees.find(emp => emp.id === task.assignedToId);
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

                            {/* Dropdown status switcher */}
                            <select
                              value={task.status}
                              onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value as any)}
                              className="text-[9px] font-extrabold bg-white border border-slate-200 px-1.5 py-0.5 rounded focus:outline-none"
                            >
                              <option value="Assigned">Assigned</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Blocked">Blocked</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <h5 className="font-extrabold text-xs text-slate-900 leading-snug">{task.title}</h5>
                            <p className="text-[11px] text-slate-500 font-semibold line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          </div>

                          {/* Assignee Details */}
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase border-t border-slate-100 pt-2.5">
                            <span>Assignee: {assignee ? `${assignee.firstName} ${assignee.lastName}` : 'Unassigned'}</span>
                            <span className="text-slate-500">Due: {task.dueDate}</span>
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
                                        <span>{new Date(com.createdAt).toLocaleDateString()}</span>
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

                    {activeProject.tasks.length === 0 && (
                      <div className="col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No tasks are scoped specifically to this project yet.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>

          </div>
        ) : (
          <div className="xl:col-span-8 bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 shadow-xs min-h-[580px] flex flex-col items-center justify-center">
            <FolderOpen className="w-12 h-12 text-slate-300 mb-2" />
            <h3 className="text-sm font-black text-slate-900 uppercase">No Project Selected</h3>
            <p className="text-xs text-slate-450 mt-1 max-w-sm font-semibold">
              Establish a new project or choose an active card from the left panel to open its document workspace and secrets logs.
            </p>
          </div>
        )}

      </div>

      {/* CREATE NEW PROJECT DIALOG */}
      {isCreateProjOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-teal-850" />
                <span>Initiate Project Workspace</span>
              </h3>
              <button 
                onClick={() => setIsCreateProjOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aero Portal Gateway"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Summary</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the goals and deliverables..."
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Manager</label>
                  <select
                    value={newProjManager}
                    onChange={(e) => setNewProjManager(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={`${emp.firstName} ${emp.lastName}`}>
                        {emp.firstName} {emp.lastName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Status</label>
                  <select
                    value={newProjStatus}
                    onChange={(e) => setNewProjStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newProjStart}
                    onChange={(e) => setNewProjStart(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">End Date</label>
                  <input
                    type="date"
                    required
                    value={newProjEnd}
                    onChange={(e) => setNewProjEnd(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Theme Color Accent</label>
                <div className="flex gap-3 pt-1">
                  {[
                    { bg: 'bg-indigo-500', name: 'Indigo' },
                    { bg: 'bg-emerald-500', name: 'Emerald' },
                    { bg: 'bg-amber-500', name: 'Amber' },
                    { bg: 'bg-rose-500', name: 'Rose' },
                    { bg: 'bg-teal-500', name: 'Teal' }
                  ].map(c => (
                    <button
                      key={c.bg}
                      type="button"
                      onClick={() => setNewProjColor(c.bg)}
                      className={`h-6 w-6 rounded-full transition shrink-0 cursor-pointer ${c.bg} ${
                        newProjColor === c.bg ? 'ring-2 ring-teal-850 ring-offset-2 scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateProjOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Project
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* EDIT EXISTING PROJECT DIALOG */}
      {isEditProjOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-teal-850" />
                <span>Edit Project Workspace</span>
              </h3>
              <button 
                onClick={() => setIsEditProjOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProject} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aero Portal Gateway"
                  value={editProjName}
                  onChange={(e) => setEditProjName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Summary</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the goals and deliverables..."
                  value={editProjDesc}
                  onChange={(e) => setEditProjDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Manager</label>
                  <select
                    value={editProjManager}
                    onChange={(e) => setEditProjManager(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={`${emp.firstName} ${emp.lastName}`}>
                        {emp.firstName} {emp.lastName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Status</label>
                  <select
                    value={editProjStatus}
                    onChange={(e) => setEditProjStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Start Date</label>
                  <input
                    type="date"
                    required
                    value={editProjStart}
                    onChange={(e) => setEditProjStart(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">End Date</label>
                  <input
                    type="date"
                    required
                    value={editProjEnd}
                    onChange={(e) => setEditProjEnd(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Theme Color Accent</label>
                <div className="flex gap-3 pt-1">
                  {[
                    { bg: 'bg-indigo-500', name: 'Indigo' },
                    { bg: 'bg-emerald-500', name: 'Emerald' },
                    { bg: 'bg-amber-500', name: 'Amber' },
                    { bg: 'bg-rose-500', name: 'Rose' },
                    { bg: 'bg-teal-500', name: 'Teal' }
                  ].map(c => (
                    <button
                      key={c.bg}
                      type="button"
                      onClick={() => setEditProjColor(c.bg)}
                      className={`h-6 w-6 rounded-full transition shrink-0 cursor-pointer ${c.bg} ${
                        editProjColor === c.bg ? 'ring-2 ring-teal-850 ring-offset-2 scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Are you absolutely sure you want to permanently delete this project workspace and all its metrics?')) {
                      handleDeleteProject(activeProject.id);
                      setIsEditProjOpen(false);
                    }
                  }}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 transition cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditProjOpen(false)}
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

      {/* UPLOAD DOCUMENT DIALOG */}
      {isAddDocOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-850" />
                <span>Upload Document Spec</span>
              </h3>
              <button 
                onClick={() => setIsAddDocOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDocument} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Filename</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. database_schema_v3.pdf"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Size (Simulated)</label>
                <select
                  value={newDocSize}
                  onChange={(e) => setNewDocSize(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="1.2 MB">1.2 MB</option>
                  <option value="3.4 MB">3.4 MB</option>
                  <option value="420 KB">420 KB</option>
                  <option value="12.4 MB">12.4 MB</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Details</label>
                <input
                  type="text"
                  placeholder="Explain what reference documents are for..."
                  value={newDocDesc}
                  onChange={(e) => setNewDocDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddDocOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Upload Spec
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ADD SHARED VARIABLE DIALOG */}
      {isAddVarOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-2xl w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Key className="w-4 h-4 text-teal-850" />
                <span>Create Shared Variable Document</span>
              </h3>
              <button 
                onClick={() => setIsAddVarOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddVariable} className="p-5 space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Variable Name (Key)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MONGO_REPLICA_SET"
                    value={newVarKey}
                    onChange={(e) => setNewVarKey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-700 focus:outline-none uppercase"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Short Description</label>
                  <input
                    type="text"
                    placeholder="What is this variable used for?"
                    value={newVarDesc}
                    onChange={(e) => setNewVarDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Category Type</label>
                  <select
                    value={newVarType}
                    onChange={(e) => setNewVarType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Environment">Environment</option>
                    <option value="Server Creds">Server Creds</option>
                    <option value="Database">Database</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Secure Mask</label>
                  <button
                    type="button"
                    onClick={() => setNewVarSecret(!newVarSecret)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      newVarSecret 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-slate-50 border-slate-150 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{newVarSecret ? 'Mask Value' : 'Plain Text'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Value Canvas</label>
                <RichTextEditor
                  value={newVarVal}
                  onChange={(html) => setNewVarVal(html)}
                  placeholder="Enter credential strings or write rich notes here..."
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddVarOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Key
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* EDIT SHARED VARIABLE DIALOG */}
      {isEditVarOpen && activeProject && editingVariable && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-2xl w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-teal-850" />
                <span>Edit Shared Variable Document</span>
              </h3>
              <button 
                onClick={() => {
                  setIsEditVarOpen(false);
                  setEditingVariable(null);
                }}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateVariable} className="p-5 space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Variable Name (Key)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MONGO_REPLICA_SET"
                    value={editVarKey}
                    onChange={(e) => setEditVarKey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-700 focus:outline-none uppercase"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Short Description</label>
                  <input
                    type="text"
                    placeholder="What is this variable used for?"
                    value={editVarDesc}
                    onChange={(e) => setEditVarDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Category Type</label>
                  <select
                    value={editVarType}
                    onChange={(e) => setEditVarType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Environment">Environment</option>
                    <option value="Server Creds">Server Creds</option>
                    <option value="Database">Database</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Secure Mask</label>
                  <button
                    type="button"
                    onClick={() => setEditVarSecret(!editVarSecret)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      editVarSecret 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-slate-50 border-slate-150 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{editVarSecret ? 'Mask Value' : 'Plain Text'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Value Canvas</label>
                <RichTextEditor
                  value={editVarVal}
                  onChange={(html) => setEditVarVal(html)}
                  placeholder="Enter credential strings or write rich notes here..."
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditVarOpen(false);
                    setEditingVariable(null);
                  }}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Save Document
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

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

            <form onSubmit={handleAddScopedTask} className="p-5 space-y-4">
              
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
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assignee</label>
                  <select
                    value={newTaskAssigneeId}
                    onChange={(e) => setNewTaskAssigneeId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.designation})
                      </option>
                    ))}
                  </select>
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
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Task
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
