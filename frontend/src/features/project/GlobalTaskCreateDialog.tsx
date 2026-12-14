import { type ChangeEvent, type ClipboardEvent, type FormEvent, useMemo, useState } from 'react';
import { FolderPlus, ListTodo, Loader2, Paperclip, X } from 'lucide-react';
import type { Employee, Task } from '../../types';
import * as projectApi from '../../services/project';
import type { ProjectDoc } from '../../services/project';
import * as taskApi from '../../services/task';
import { toast } from '../../services/toast';
import { getClipboardImages } from './clipboardImages';

/**
 * Create-task form for the All tasks tab. Same fields as the project-level "Create Task" dialog, plus a
 * Project picker so the task can go into an existing project, stay standalone, or start a brand new project
 * from the same form. Project and task are created in order; if the task step fails after a new project was
 * made, that project is kept selected so a retry does not create it twice.
 */

const NEW_PROJECT = '__new__';
const STANDALONE = '__standalone__';
const MAX_IMAGES = 5;

const labelCls = 'block text-[10px] font-black uppercase tracking-wider text-slate-400';
const fieldCls = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

export default function GlobalTaskCreateDialog({
  projects, employees, currentUserId, currentUserName, onClose, onProjectChanged, onStandaloneCreated,
}: {
  projects: ProjectDoc[];
  employees: Employee[];
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  /** A project was created or its task list changed: put the returned project into the list. */
  onProjectChanged: (project: ProjectDoc) => void;
  onStandaloneCreated: (task: Task) => void;
}) {
  const [projectChoice, setProjectChoice] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [priority, setPriority] = useState<Task['priority']>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [estimate, setEstimate] = useState('2');
  const [tagString, setTagString] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedProjects = useMemo(() => [...projects].sort((a, b) => a.name.localeCompare(b.name)), [projects]);
  const isStandalone = projectChoice === STANDALONE;

  const addFiles = (incoming: File[]) => {
    if (!incoming.length) return;
    if (incoming.length + files.length > MAX_IMAGES) toast.error(`You can attach up to ${MAX_IMAGES} images per task.`);
    setFiles((current) => [...current, ...incoming].slice(0, MAX_IMAGES));
  };
  const onPickFiles = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };
  const onPaste = (event: ClipboardEvent<HTMLFormElement>) => {
    const pasted = getClipboardImages(event.clipboardData);
    if (!pasted.length || isStandalone) return;
    event.preventDefault();
    addFiles(pasted);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (creating) return;
    setError(null);

    if (!projectChoice) return setError('Select a project, choose Standalone, or create a new project.');
    if (projectChoice === NEW_PROJECT && !newProjectName.trim()) return setError('Enter a name for the new project.');
    if (!title.trim()) return setError('Task title is required.');
    if (!description.trim()) return setError('Add a description: what needs to be done, and what done looks like.');
    if (!dueDate) return setError('Pick a due date.');

    const payload = {
      title: title.trim(),
      description: description.trim(),
      assignedToId: assigneeIds,
      assignedByName: currentUserName,
      priority,
      dueDate,
      estimatedHours: Number(estimate) || 0,
      tags: tagString.split(',').map((tag) => tag.trim()).filter(Boolean),
    };

    setCreating(true);
    try {
      if (isStandalone) {
        onStandaloneCreated(await taskApi.createTask(payload));
        toast.success('Task created successfully.');
        onClose();
        return;
      }

      let projectId = projectChoice;
      if (projectChoice === NEW_PROJECT) {
        const name = newProjectName.trim();
        const existing = projects.find((project) => project.name.trim().toLowerCase() === name.toLowerCase());
        if (existing) {
          projectId = existing._id;
        } else {
          const created = await projectApi.createProject({
            name,
            description: '',
            status: 'Active',
            manager: currentUserName,
            startDate: new Date().toISOString().slice(0, 10),
            endDate: null,
            color: 'bg-teal-500',
            members: [{ userId: currentUserId, name: currentUserName, email: '', role: 'owner' }],
          });
          projectId = created._id;
          onProjectChanged(created);
        }
        // Keep the project selected: if adding the task fails, a retry must not make the project again.
        setProjectChoice(projectId);
      }

      let server = await projectApi.addProjectTask(projectId, payload);
      const createdTask = server.tasks[server.tasks.length - 1];
      let failedUploads = 0;
      for (const file of files) {
        if (!createdTask) { failedUploads += 1; continue; }
        try {
          server = await projectApi.uploadProjectTaskImage(projectId, createdTask.id, file);
        } catch {
          failedUploads += 1;
        }
      }
      onProjectChanged(server);
      toast.success(`Task created in ${server.name}.`);
      if (failedUploads) toast.error(`Task created, but ${failedUploads} image${failedUploads === 1 ? '' : 's'} could not be uploaded.`);
      onClose();
    } catch {
      // The API layer already shows the server's message; keep the form open so nothing typed is lost.
      setError('Could not create the task. Check the details and try again.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="Create new task">
      <form onSubmit={handleSubmit} onPaste={onPaste} className="max-h-[94dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl md:p-6">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900"><ListTodo className="h-4 w-4 text-teal-800" />Create new task</h3>
          <p className="mt-1 text-xs font-semibold text-slate-400">Pick the project, or start a new one right here.</p>
        </div>

        <div>
          <label className={labelCls}>Project
            <select aria-label="Project" required value={projectChoice} onChange={(event) => { setProjectChoice(event.target.value); setError(null); }} className={fieldCls}>
              <option value="">Select project…</option>
              {sortedProjects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
              <option value={STANDALONE}>Standalone task (no project)</option>
              <option value={NEW_PROJECT}>+ New project…</option>
            </select>
          </label>
          {projectChoice === NEW_PROJECT && (
            <label className={`${labelCls} mt-2`}>
              <span className="inline-flex items-center gap-1"><FolderPlus className="h-3 w-3" />New project name</span>
              <input autoFocus value={newProjectName} onChange={(event) => setNewProjectName(event.target.value)} placeholder="e.g. Website redesign" maxLength={200} className={fieldCls} />
            </label>
          )}
          {sortedProjects.length === 0 && <p className="mt-1.5 text-[10px] font-semibold text-slate-400">No projects loaded yet. You can still choose Standalone or create a new project.</p>}
        </div>

        <label className={labelCls}>Task title
          <input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs to be done?" className={fieldCls} />
        </label>

        <div>
          <label className={labelCls}>Description
            <textarea required value={description} onChange={(event) => setDescription(event.target.value)} rows={4} placeholder="Provide checklist parameters..." className={fieldCls} />
          </label>
          {!isStandalone && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Attachments</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
                  <Paperclip className="h-3 w-3" />Add images
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif" disabled={creating} onChange={onPickFiles} className="sr-only" />
                </label>
              </div>
              {files.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {files.map((file, index) => (
                    <span key={`${file.name}-${file.lastModified}-${index}`} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                      <Paperclip className="h-3 w-3 shrink-0" />
                      <span className="max-w-40 truncate">{file.name}</span>
                      <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((current) => current.filter((_, i) => i !== index))} className="text-slate-400 hover:text-rose-600"><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                </div>
              ) : <p className="text-[9px] font-semibold text-slate-400">Choose images or paste one into this form.</p>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className={labelCls}>Assignees</span>
            <div className="mt-1.5 max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2">
              {employees.map((employee) => (
                <label key={employee.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-slate-100">
                  <input type="checkbox" checked={assigneeIds.includes(employee.id)} onChange={(event) => setAssigneeIds((current) => event.target.checked ? [...current, employee.id] : current.filter((id) => id !== employee.id))} className="h-3 w-3 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                  <span className="text-[10px] font-bold text-slate-700">{employee.firstName} {employee.lastName}</span>
                </label>
              ))}
            </div>
            {assigneeIds.length > 0 && <p className="mt-1 text-[9px] font-semibold text-slate-400">{assigneeIds.length} selected</p>}
          </div>
          <label className={labelCls}>Priority
            <select value={priority} onChange={(event) => setPriority(event.target.value as Task['priority'])} className={fieldCls}>
              {['Low', 'Medium', 'High', 'Critical'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className={labelCls}>Due date
            <input type="date" required value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={fieldCls} />
          </label>
          <label className={labelCls}>Est. hours
            <input type="number" required min="0" step="0.5" value={estimate} onChange={(event) => setEstimate(event.target.value)} className={fieldCls} />
          </label>
        </div>

        <label className={labelCls}>Tags (comma-separated)
          <input value={tagString} onChange={(event) => setTagString(event.target.value)} placeholder="Database, Refactor, QA" className={fieldCls} />
        </label>

        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} disabled={creating} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={creating} className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-black text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
            {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{creating ? 'Creating…' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
}
