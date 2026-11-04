import React from 'react';
import { Check, ImagePlus, UploadCloud } from 'lucide-react';
import * as productionApi from '../../services/production';
import type { ProductionDesignDoc, ProductionStatus } from '../../services/production';
import { CELL_INPUT, STATUSES, STATUS_PILL } from './productionMeta';
import type { RowActions } from './ProductionRow';

export function StatusCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <select value={row.status} disabled={!a.canManage || !a.designOk || a.busy || row.status === 'Final uploaded'} onChange={(e) => a.onMutate(row.id, () => productionApi.transitionProductionDesign(row.id, e.target.value as ProductionStatus), 'Status moved')} className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border border-transparent cursor-pointer max-w-full outline-none ${STATUS_PILL[row.status]}`}>
        {STATUSES.filter((status) => !['Approved', 'Changes requested', 'Final uploaded'].includes(status) || status === row.status).map((s) => (<option key={s} value={s}>{s}</option>))}
      </select>
      {row.statusNote && <div className="text-xs text-slate-400 mt-1">{row.statusNote}</div>}
    </div>
  );
}

export function FeedbackCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const [draft, setDraft] = React.useState(row.feedback);
  React.useEffect(() => setDraft(row.feedback), [row.feedback]);
  const imageRef = React.useRef<HTMLInputElement>(null);
  const imageDisabled = !a.canManage || !a.writerOk || a.busy || row.status === 'Final uploaded';
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <input value={draft} placeholder="No feedback yet" disabled={!a.canManage || !a.writerOk || a.busy || row.status === 'Final uploaded'} maxLength={2000} onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (draft !== row.feedback) a.onUpdate(row.id, { feedback: draft, feedbackBy: a.who }); }} className={CELL_INPUT} />
      <input ref={imageRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,image/avif" disabled={imageDisabled} className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) a.onMutate(row.id, () => productionApi.uploadProductionFeedbackImage(row.id, file), 'Feedback image uploaded'); event.target.value = ''; }} />
      <div className="mt-1 flex items-center gap-2">
        <button type="button" onClick={() => imageRef.current?.click()} disabled={imageDisabled} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ImagePlus className="h-3 w-3" /> {row.feedbackImagePath ? 'Replace image' : 'Add image'}</button>
        {row.feedbackImagePath && <a href={productionApi.productionFileUrl(row.feedbackImagePath)} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-teal-700 hover:underline">View image ↗</a>}
      </div>
      {row.feedback && row.feedbackBy && (
        <div className="text-xs text-slate-400 px-1.5">{row.feedbackBy}{row.feedbackCount > 0 ? ` · ${row.feedbackCount} comments` : ''}</div>
      )}
      {row.status === 'In review' && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          <button onClick={() => a.onMutate(row.id, () => productionApi.approveProductionDesign(row.id), 'Design approved')} disabled={!a.canManage || !a.writerOk || a.busy} className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer flex items-center gap-1">
            <Check className="w-3 h-3" /> Approve
          </button>
          <button onClick={() => a.onMutate(row.id, () => productionApi.requestProductionChanges(row.id, draft.trim() || 'Changes requested.'), 'Changes requested')} disabled={!a.canManage || !a.writerOk || a.busy} className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 border border-rose-200 hover:border-rose-300 rounded-lg text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer">
            Request changes
          </button>
        </div>
      )}
    </div>
  );
}

export function FinalCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const isFinal = row.status === 'Final uploaded';
  const isApproved = row.status === 'Approved';
  const fileRef = React.useRef<HTMLInputElement>(null);
  const disabled = !a.canManage || !a.designOk || a.busy;
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,application/zip,.zip" disabled={disabled} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) a.onMutate(row.id, () => productionApi.uploadProductionFinal(row.id, file), 'Final file uploaded'); e.target.value = ''; }} />
      {isFinal ? (
        <React.Fragment>
          {row.finalPath.startsWith('production/') ? (
            <a href={productionApi.productionFileUrl(row.finalPath)} target="_blank" rel="noreferrer" className="break-all text-xs font-bold text-teal-700 hover:underline">{row.finalName || 'Open final file'} ↗</a>
          ) : <span className="break-all text-xs text-teal-700">{row.finalPath || 'Final uploaded'}</span>}
        </React.Fragment>
      ) : isApproved ? (
        <button onClick={() => fileRef.current?.click()} disabled={disabled} className="px-2.5 py-1.5 bg-orange-700 hover:bg-orange-800 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer flex items-center gap-1">
          <UploadCloud className="w-3.5 h-3.5" /> Upload final files
        </button>
      ) : (
        <div className="text-xs text-slate-400">Locked until approved</div>
      )}
    </div>
  );
}
