import { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import type { ProductionDesigner, ProductionDesignerOption } from '../../services/production';

export interface NewDesignInput {
  campaign: string;
  brief: string;
  designer: ProductionDesigner;
  publishDate: string;
}

interface Props {
  campaigns: string[];
  designers: ProductionDesignerOption[];
  initialCampaign: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (input: NewDesignInput) => Promise<boolean>;
}

export default function CreateDesignDialog({ campaigns, designers, initialCampaign, busy, onClose, onConfirm }: Props) {
  const [campaign, setCampaign] = useState(initialCampaign);
  const [brief, setBrief] = useState('');
  const [designer, setDesigner] = useState<ProductionDesigner>('');
  const [publishDate, setPublishDate] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const submit = async () => {
    if (!campaign.trim() || !brief.trim() || busy) return;
    if (await onConfirm({ campaign: campaign.trim(), brief: brief.trim(), designer, publishDate })) onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="new-design-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="new-design-title" className="text-base font-black text-slate-900">Add design</h2>
          <button type="button" aria-label="Close" onClick={onClose} disabled={busy} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-500">Add an idea to a campaign in this business.</p>
        <div className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-700">Campaign
            <input autoFocus list="production-campaigns" value={campaign} onChange={(event) => setCampaign(event.target.value)} maxLength={200} placeholder="e.g. Spring sale" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" />
            <datalist id="production-campaigns">{campaigns.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
          <label className="block text-xs font-bold text-slate-700">Idea / brief
            <textarea value={brief} onChange={(event) => setBrief(event.target.value)} maxLength={2000} rows={3} placeholder="Describe the design to create" className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700">Designer
              <select value={designer} onChange={(event) => setDesigner(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-teal-600">
                <option value="">Select a user</option>
                {designers.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold text-slate-700">Publish date <span className="font-medium text-slate-400">(optional)</span>
              <input type="date" value={publishDate} onChange={(event) => setPublishDate(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600" />
            </label>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">Cancel</button>
          <button type="button" onClick={() => void submit()} disabled={!campaign.trim() || !brief.trim() || !designer || busy} className="flex items-center gap-1.5 rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-bold text-white enabled:hover:bg-teal-850 disabled:opacity-45 cursor-pointer">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add design
          </button>
        </div>
      </div>
    </div>
  );
}
