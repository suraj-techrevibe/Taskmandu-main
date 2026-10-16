import { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import type { ProductionDesignDoc, ProductionDesignerOption } from '../../services/production';
import type { CreateTaskInput } from '../../services/task';
import type { Task } from '../../types';

interface Props {
  design: ProductionDesignDoc;
  designers: ProductionDesignerOption[];
  busy: boolean;
  onClose: () => void;
  onConfirm: (input: Omit<CreateTaskInput, 'assignedByName'>) => Promise<boolean>;
}

const defaultDueDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
};

export default function CreateProductionTaskDialog({ design, designers, busy, onClose, onConfirm }: Props) {
  const [title, setTitle] = useState(`${design.campaign} design task`);
  const [description, setDescription] = useState(design.brief);
  const [assignee, setAssignee] = useState(design.designer);
  const [priority, setPriority] = useState<Task['priority']>('Medium');
  const [dueDate, setDueDate] = useState(defaultDueDate);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const submit = async () => {
    if (!title.trim() || !assignee || !dueDate || busy) return;
    if (await onConfirm({ title: title.trim(), description: description.trim(), assignedToId: [assignee], priority, dueDate, estimatedHours: 0, tags: ['Production', design.campaign] })) onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="production-task-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between"><div><h2 id="production-task-title" className="text-base font-black text-slate-900">Add task</h2><p className="mt-1 text-xs text-slate-500">Create a task for “{design.campaign}”.</p></div><button type="button" aria-label="Close" onClick={onClose} disabled={busy} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button></div>
        <div className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-700">Task title<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" /></label>
          <label className="block text-xs font-bold text-slate-700">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={3} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" /></label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-bold text-slate-700">Assignee<select value={assignee} onChange={(event) => setAssignee(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-teal-600"><option value="">Select a user</option>{designers.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
            <label className="block text-xs font-bold text-slate-700">Priority<select value={priority} onChange={(event) => setPriority(event.target.value as Task['priority'])} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-teal-600"><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label>
            <label className="block text-xs font-bold text-slate-700">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" /></label>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={() => void submit()} disabled={!title.trim() || !assignee || !dueDate || busy} className="flex items-center gap-1.5 rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-bold text-white enabled:hover:bg-teal-850 disabled:opacity-45">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add task</button></div>
      </div>
    </div>
  );
}
