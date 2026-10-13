import { useState } from 'react';
import { Loader2, X } from 'lucide-react';

interface Props {
  title: string;
  initial: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: (name: string) => Promise<void>;
}

export default function BusinessDialog({ title, initial, confirmLabel, onClose, onConfirm }: Props) {
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black text-slate-900">{title}</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && name.trim() && !saving) { setSaving(true); void onConfirm(name.trim()).catch(() => undefined).finally(() => setSaving(false)); } }}
          placeholder="e.g. Techmandu"
          autoFocus
          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
          <button
            onClick={() => { setSaving(true); void onConfirm(name.trim()).catch(() => undefined).finally(() => setSaving(false)); }}
            disabled={!name.trim() || saving}
            className="px-4 py-2 bg-teal-800 hover:bg-teal-850 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer flex items-center gap-1.5"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
