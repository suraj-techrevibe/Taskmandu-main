import React from 'react';
import { Eye, ImagePlus, Images, RefreshCw, Upload, X } from 'lucide-react';
import * as productionApi from '../../services/production';
import type { ProductionDesignDoc } from '../../services/production';
import { CELL_INPUT } from './productionMeta';
import type { RowActions } from './ProductionRow';
import EditableText from './EditableText';

export function ContentCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const has = row.contentTitle.trim() !== '' || row.contentBody.trim() !== '';
  const [editing, setEditing] = React.useState(false);
  if (!has && !editing) {
    return (
      <div className="px-2.5 py-2.5 border-r border-slate-50">
        <button
          onClick={() => setEditing(true)}
          disabled={!a.canManage || !a.writerOk || a.busy || row.status === 'Final uploaded'}
          className="w-full p-3 border-[1.5px] border-dashed border-emerald-600 rounded-md text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 hover:border-emerald-700 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          <span className="flex items-center justify-center gap-2"><ImagePlus className="h-4 w-4 shrink-0" /> Writer: add content for this design</span>
        </button>
      </div>
    );
  }
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <EditableText value={row.contentTitle} placeholder="Headline" disabled={!a.canManage || !a.writerOk || a.busy || row.status === 'Final uploaded'} onSave={(contentTitle) => a.onUpdate(row.id, { contentTitle })} maxLength={200} className={`${CELL_INPUT} font-bold`} />
      <EditableText rows={3} value={row.contentBody} placeholder="Write the caption here" disabled={!a.canManage || !a.writerOk || a.busy || row.status === 'Final uploaded'} onSave={(contentBody) => a.onUpdate(row.id, { contentBody })} maxLength={5000} className={`${CELL_INPUT} resize-none`} />
    </div>
  );
}

export function ShotCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const hasShot = row.screenshotVersion > 0;
  const hasContent = row.contentTitle.trim() !== '' || row.contentBody.trim() !== '';
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const disabled = !a.canManage || !a.designOk || a.busy || row.status === 'Final uploaded';
  const chooseFile = (file: File | undefined) => {
    if (file && file.size > 0) a.onMutate(row.id, () => productionApi.uploadProductionScreenshot(row.id, file), 'Screenshot uploaded');
  };
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <input ref={fileRef} type="file" accept="image/*" disabled={disabled} className="sr-only" onChange={(e) => { chooseFile(e.target.files?.[0]); e.target.value = ''; }} />
      {hasShot ? (
        <div className="w-[92px] space-y-1.5">
          <div className="relative h-16 overflow-hidden rounded-md border border-teal-200 bg-teal-50 text-teal-700">
            {row.screenshotPath ? <img src={productionApi.productionFileUrl(row.screenshotPath)} alt="Design screenshot" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Images className="h-5 w-5" /></div>}
            {row.screenshotPath && <button type="button" onClick={() => setPreviewOpen(true)} title="View screenshot" aria-label="View screenshot" className="absolute right-1 top-1 rounded-md bg-slate-900/80 p-1 text-white transition hover:bg-slate-900"><Eye className="h-3.5 w-3.5" /></button>}
            <b className="absolute bottom-1 left-1 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white">v{row.screenshotVersion}</b>
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled} title="Upload a new screenshot version" className="flex w-full items-center justify-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-1.5 py-1 text-[10px] font-bold text-teal-700 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50">
            <RefreshCw className="h-3 w-3" /> Update
          </button>
          {previewOpen && row.screenshotPath && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label="Screenshot preview" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewOpen(false); }}>
              <div className="relative max-h-[90vh] max-w-4xl rounded-xl bg-white p-2 shadow-2xl">
                <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close screenshot preview" className="absolute right-3 top-3 z-10 rounded-full bg-slate-900/80 p-1.5 text-white transition hover:bg-slate-900"><X className="h-4 w-4" /></button>
                <img src={productionApi.productionFileUrl(row.screenshotPath)} alt="Design screenshot preview" className="max-h-[86vh] max-w-full rounded-lg object-contain" />
              </div>
            </div>
          )}
        </div>
      ) : hasContent ? (
        <button onClick={() => fileRef.current?.click()} disabled={disabled} className="w-[92px] min-h-16 p-2 border-[1.5px] border-dashed border-orange-700 hover:border-orange-800 rounded-md text-orange-700 bg-orange-50 hover:bg-orange-100 text-xs text-center transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1">
          <Upload className="w-4 h-4" /> Upload image
        </button>
      ) : (
        <div className="text-xs text-slate-400">Waiting for content</div>
      )}
    </div>
  );
}
