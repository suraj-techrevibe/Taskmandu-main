import { useEffect, useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';

interface Props {
  campaign: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (name: string) => Promise<boolean>;
}

export default function EditCampaignDialog({ campaign, busy, onClose, onConfirm }: Props) {
  const [name, setName] = useState(campaign);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    if (await onConfirm(trimmed)) onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="edit-campaign-title" className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between"><h2 id="edit-campaign-title" className="text-base font-black text-slate-900">Edit design header</h2><button type="button" aria-label="Close" onClick={onClose} disabled={busy} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
        <p className="mt-1 text-xs text-slate-500">Rename this design row and all ideas inside it.</p>
        <label className="mt-5 block text-xs font-bold text-slate-700">Design name<input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={200} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" /></label>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={() => void submit()} disabled={!name.trim() || busy} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-50">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save</button></div>
      </div>
    </div>
  );
}
