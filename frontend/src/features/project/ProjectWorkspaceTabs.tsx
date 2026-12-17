import { Briefcase, FileText, Key, ListTodo, ListChecks, ClipboardCheck, Users } from 'lucide-react';
import type { Project, ProjectWorkspaceTab } from './projectTypes';

interface ProjectWorkspaceTabsProps {
  project: Project;
  activeTab: ProjectWorkspaceTab;
  onChange: (tab: ProjectWorkspaceTab) => void;
}

export default function ProjectWorkspaceTabs({ project, activeTab, onChange }: ProjectWorkspaceTabsProps) {
  const tabs: { id: ProjectWorkspaceTab; label: string; count?: number; icon: typeof Briefcase }[] = [
    { id: 'details', label: 'Basic Details', icon: Briefcase },
    { id: 'documents', label: 'Documents', count: project.documents.length, icon: FileText },
    { id: 'secrets', label: 'Shared variables', count: project.sharedVariables.length, icon: Key },
    { id: 'tasks', label: 'Task Management', count: project.tasks.length, icon: ListTodo },
    { id: 'task-list', label: 'Task List', count: project.tasks.length, icon: ListChecks },
    { id: 'reviews', label: 'Reviews', count: project.tasks.filter((task) => task.status === 'Awaiting Review' || task.reviewStatus === 'PENDING').length, icon: ClipboardCheck },
    { id: 'members', label: 'Members', count: project.members?.length || 0, icon: Users },
  ];

  return (
    <div className="flex flex-wrap border-b border-slate-100 bg-slate-50/50 p-1">
      {tabs.map(({ id, label, count, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex-1 sm:flex-initial py-2.5 px-5 text-xs font-bold transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === id
              ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-100'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{label}{count !== undefined ? ` (${count})` : ''}</span>
        </button>
      ))}
    </div>
  );
}
