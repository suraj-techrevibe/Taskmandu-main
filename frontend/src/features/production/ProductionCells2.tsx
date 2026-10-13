import React from 'react';
import { ImagePlus, Images } from 'lucide-react';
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
  const disabled = !a.canManage || !a.designOk || a.busy || row.status === 'Final uploaded';
  const chooseFile = (file: File | undefined) => {
    if (file && file.size > 0) a.onMutate(row.id, () => productionApi.uploadProductionScreenshot(row.id, file), 'Screenshot uploaded');
  };
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <input ref={fileRef} type="file" accept="image/*" disabled={disabled} className="sr-only" onChange={(e) => { chooseFile(e.target.files?.[0]); e.target.value = ''; }} />
      {hasShot ? (
        <button onClick={() => fileRef.current?.click()} disabled={disabled} title="Upload a new screenshot version" className="relative w-[92px] h-16 overflow-hidden border border-teal-200 hover:border-teal-500 rounded-md bg-teal-50 hover:bg-teal-100 flex items-center justify-center text-teal-700 transition-colors cursor-pointer disabled:opacity-50">
          {row.screenshotPath ? <img src={productionApi.productionFileUrl(row.screenshotPath)} alt="Design screenshot" className="h-full w-full object-cover" /> : <Images className="w-5 h-5" />}
          <b className="absolute right-1 bottom-1 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded">v{row.screenshotVersion}</b>
        </button>
      ) : hasContent ? (
        <button onClick={() => fileRef.current?.click()} disabled={disabled} className="w-[92px] min-h-16 p-2 border-[1.5px] border-dashed border-orange-700 hover:border-orange-800 rounded-md text-orange-700 bg-orange-50 hover:bg-orange-100 text-xs text-center transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1">
          <ImagePlus className="w-4 h-4" /> Add screenshot
        </button>
      ) : (
        <div className="text-xs text-slate-400">Waiting for content</div>
      )}
    </div>
  );
}
