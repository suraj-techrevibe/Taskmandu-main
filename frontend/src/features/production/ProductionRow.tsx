import React from 'react';
import { Archive, ArchiveRestore, ArrowRightLeft, Pencil, Trash2 } from 'lucide-react';
import * as productionApi from '../../services/production';
import type { ProductionDesigner, ProductionDesignDoc, ProductionDesignerOption } from '../../services/production';
import { CELL_INPUT, GRID_COLS } from './productionMeta';
import EditableText from './EditableText';

export interface RowActions {
  busy: boolean;
  canManage: boolean;
  isBoss: boolean;
  writerOk: boolean;
  designOk: boolean;
  who: string;
  onUpdate: (id: string, patch: Partial<productionApi.CreateProductionDesignInput>) => void;
  onMutate: (id: string, fn: () => Promise<ProductionDesignDoc>, message?: string) => void;
  onDelete: (row: ProductionDesignDoc) => void;
  onEdit: (row: ProductionDesignDoc) => void;
  onMove: (row: ProductionDesignDoc) => void;
  onArchive: (row: ProductionDesignDoc) => void;
}

export function BriefCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const [editing, setEditing] = React.useState(false);
  const [title, ...details] = row.brief.split('\n');
  return (
    <div className="border-r border-slate-100 px-3 py-3">
      {editing ? (
        <div onBlur={() => setEditing(false)}>
          <EditableText rows={4} autoFocus value={row.brief} disabled={!a.canManage || !a.isBoss || a.busy || row.status === 'Final uploaded'} onSave={(brief) => a.onUpdate(row.id, { brief })} maxLength={2000} className={`${CELL_INPUT} resize-none leading-snug`} />
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} disabled={!a.canManage || !a.isBoss || a.busy || row.status === 'Final uploaded'} title={a.canManage && a.isBoss && row.status !== 'Final uploaded' ? 'Edit brief' : undefined} className="w-full text-left disabled:cursor-default cursor-text">
          <span className="block whitespace-pre-wrap text-xs font-bold leading-snug text-slate-900">{title || 'Add a brief'}</span>
          {details.length > 0 && <span className="mt-1 block whitespace-pre-wrap text-[11px] leading-relaxed text-slate-500">{details.join('\n')}</span>}
        </button>
      )}
    </div>
  );
}

export function DesignerCell({ row, a, designers }: { row: ProductionDesignDoc; a: RowActions; designers: ProductionDesignerOption[] }) {
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <select value={row.designer} disabled={!a.canManage || !a.isBoss || a.busy || row.status === 'Final uploaded'} onChange={(e) => a.onUpdate(row.id, { designer: e.target.value as ProductionDesigner })} className={`${CELL_INPUT} cursor-pointer`}>
        {row.designer && !designers.some((d) => d.id === row.designer) && <option value={row.designer}>Legacy: {row.designer}</option>}
        {designers.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
      </select>
    </div>
  );
}

export function PublishCell({ row, a }: { row: ProductionDesignDoc; a: RowActions }) {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(row.publishDate) ? row.publishDate : '';
  return (
    <div className="px-2.5 py-2.5">
      <EditableText type="date" value={dateValue} disabled={!a.canManage || !a.isBoss || a.busy || Boolean(row.isArchived)} onSave={(publishDate) => a.onUpdate(row.id, { publishDate })} className={CELL_INPUT} />
      {row.publishDate && !dateValue && <span className="text-[10px] text-slate-400">Previously: {row.publishDate}</span>}
    </div>
  );
}

export function IndexCell({ row, index, a }: { row: ProductionDesignDoc; index: number; a: RowActions }) {
  const date = row.productionDate || (row.createdAt
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(row.createdAt))
    : '');
  return (
    <div className="px-2.5 py-2.5 border-r border-slate-50">
      <div className="flex items-baseline gap-2">
        <span className="font-bold text-slate-700">{index + 1}</span>
        <span className="text-[11px] font-semibold text-slate-500">{date || '—'}</span>
      </div>
      <div className="mt-1 flex gap-1">
        <button type="button" onClick={() => a.onEdit(row)} disabled={!a.canManage || !a.isBoss || a.busy || Boolean(row.isArchived)} title={row.isArchived ? 'Restore design to edit' : 'Edit design'} className="rounded bg-teal-50 px-1 py-1 text-teal-700 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-30"><Pencil className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => a.onMove(row)} disabled={!a.canManage || !a.isBoss || a.busy || Boolean(row.isArchived)} title={row.isArchived ? 'Restore design to move' : 'Move to another business'} className="rounded bg-amber-50 px-1 py-1 text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-30"><ArrowRightLeft className="h-3.5 w-3.5" /></button>
        <button
          type="button"
          onClick={() => a.onArchive(row)}
          disabled={!a.canManage || !a.isBoss || a.busy}
          title={row.isArchived ? 'Restore design' : 'Archive design'}
          aria-label={row.isArchived ? 'Restore design' : 'Archive design'}
          className={`rounded px-1 py-1 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
            row.isArchived
              ? 'bg-teal-50 text-teal-700 hover:bg-teal-100'
              : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          {row.isArchived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
        </button>
        <button type="button" onClick={() => a.onDelete(row)} disabled={!a.canManage || !a.isBoss || a.busy} title="Delete design" className="rounded bg-rose-50 px-1 py-1 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-30"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}

export function RowShell({ row, children }: { row: ProductionDesignDoc; children: React.ReactNode }) {
  return (
    <div className={`${GRID_COLS} border-b border-slate-100 last:border-0 text-[13px] ${row.status === 'In review' ? 'bg-violet-50/50' : 'bg-white'}`}>
      {children}
    </div>
  );
}
