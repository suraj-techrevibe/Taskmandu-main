import type { Employee, ProjectMember, Role, Task } from '../../types';

export interface ProjectDocument {
  id: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  description?: string;
  filePath?: string;
  mimeType?: string;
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
  tasks: Task[];
  members: ProjectMember[];
}

export type ProjectWorkspaceTab = 'details' | 'documents' | 'secrets' | 'tasks' | 'task-list' | 'reviews' | 'members';

export interface ProjectsModuleProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentEmployeeId?: string | null;
  currentUserName: string;
  onAddNotification: (title: string, message: string, type: 'attendance' | 'shift' | 'task' | 'hr' | 'leave') => void;
}
