import { useState } from 'react';
import { Archive, ArchiveRestore, CalendarDays, ChevronDown, ChevronRight, CircleDot, FileImage, Image, Layers, Loader2, MessageSquare, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import type { ProductionDesignDoc } from '../../services/production';
import type { ProductionDesignerOption } from '../../services/production';
import { GRID_COLS } from './productionMeta';
import { BriefCell, DesignerCell, IndexCell, PublishCell, RowShell, type RowActions } from './ProductionRow';
import { ContentCell, ShotCell } from './ProductionCells2';
import { FeedbackCell, FinalCell, StatusCell } from './ProductionCells3';

interface Group { campaign: string; all: ProductionDesignDoc[]; shown: ProductionDesignDoc[]; done: number; parts: string; }

interface Props {
  loading: boolean;
  business: string;
  groups: Group[];
  businessCount: number;
  actionFor: (rowId: string) => RowActions;
  designers: ProductionDesignerOption[];
  onAddIdea: (campaign: string) => void;
  onDeleteCampaign: (campaign: string, count: number) => void;
  canDeleteCampaign: boolean;
  onEditCampaign: (campaign: string) => void;
  canEditCampaign: boolean;
  onArchiveCampaign?: (campaign: string, isArchived: boolean) => void;
  canArchiveCampaign?: boolean;
  archivingCampaign?: string | null;
  isArchivedView?: boolean;
  productionDate?: string;
}

export default function ProductionBoard({ loading, business, groups, businessCount, actionFor, designers, onAddIdea, onDeleteCampaign, canDeleteCampaign, onEditCampaign, canEditCampaign, onArchiveCampaign, canArchiveCampaign = false, archivingCampaign = null, isArchivedView = false, productionDate }: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-12 flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-xs font-bold">Loading production sheet…</p>
      </div>
    );
  }
  if (groups.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-12 text-center text-xs font-semibold text-slate-400">
        {isArchivedView
          ? 'No archived designs or campaigns for this business yet.'
          : productionDate
            ? `No design entry found for ${productionDate}.`
            : businessCount === 0
              ? 'No designs yet. Use + Add design.'
              : 'No designs match these filters.'}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {groups.map((group) => {
        const key = `${business}|${group.campaign}`;
        const open = !(collapsed[key] ?? false);
        const archivingThis = archivingCampaign === group.campaign;
        return (
          <div key={key} className="border-b border-slate-100 last:border-0">
            <div className="flex w-full flex-wrap items-center gap-3 bg-slate-50/80 px-4 py-3 text-left transition hover:bg-slate-100">
              <button type="button" onClick={() => setCollapsed((prev) => ({ ...prev, [key]: open }))} aria-expanded={open} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-left cursor-pointer">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-800 text-white">
                  {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </span>
                <span className="text-xs font-black text-slate-900">{group.campaign}</span>
                {isArchivedView && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Archived
                  </span>
                )}
                <span className="text-[11px] font-semibold text-slate-500">{group.all.length} {group.all.length === 1 ? 'design' : 'designs'}</span>
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 sm:w-28"><span className="block h-full rounded-full bg-teal-600" style={{ width: `${group.all.length ? (group.done / group.all.length) * 100 : 0}%` }} /></span>
                <span className="text-[11px] font-semibold text-slate-500">{group.parts}</span>
              </button>
              {onArchiveCampaign && (
                <button
                  type="button"
                  onClick={() => onArchiveCampaign(group.campaign, !isArchivedView)}
                  disabled={!canArchiveCampaign || archivingThis}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-30 ${
                    isArchivedView
                      ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                      : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                  title={isArchivedView ? `Restore ${group.campaign}` : `Archive ${group.campaign}`}
                  aria-label={isArchivedView ? `Restore ${group.campaign}` : `Archive ${group.campaign}`}
                >
                  {archivingThis ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isArchivedView ? (
                    <ArchiveRestore className="h-3.5 w-3.5" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">{isArchivedView ? 'Restore' : 'Archive'}</span>
                </button>
              )}
              <button type="button" onClick={() => onEditCampaign(group.campaign)} disabled={!canEditCampaign || isArchivedView} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30" title={isArchivedView ? 'Restore campaign to rename' : `Edit ${group.campaign}`} aria-label={`Edit ${group.campaign}`}>
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => onDeleteCampaign(group.campaign, group.all.length)} disabled={!canDeleteCampaign} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-30" title={`Delete ${group.campaign}`} aria-label={`Delete ${group.campaign}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {open && (
              <div className="overflow-x-auto">
                <div className="min-w-[1100px]">
                  <div className={`${GRID_COLS} border-y border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wide text-slate-600`}>
                    <div className="px-2.5 py-3">SN / Date</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><CircleDot className="h-3.5 w-3.5 text-slate-500" /> Idea / Brief</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><Layers className="h-3.5 w-3.5 text-slate-500" /> Content</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><UserRound className="h-3.5 w-3.5 text-slate-500" /> Designer</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><Image className="h-3.5 w-3.5 text-slate-500" /> Shot</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><CircleDot className="h-3.5 w-3.5 text-slate-500" /> Status</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><MessageSquare className="h-3.5 w-3.5 text-slate-500" /> Feedback</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><FileImage className="h-3.5 w-3.5 text-slate-500" /> Final</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-3"><CalendarDays className="h-3.5 w-3.5 text-slate-500" /> Publish</div>
                  </div>
                  {group.shown.map((row, idx) => (
                    <RowShell key={row.id} row={row}>
                      <IndexCell row={row} index={idx} a={actionFor(row.id)} />
                      <BriefCell row={row} a={actionFor(row.id)} />
                      <ContentCell row={row} a={actionFor(row.id)} />
                      <DesignerCell row={row} designers={designers} a={actionFor(row.id)} />
                      <ShotCell row={row} a={actionFor(row.id)} />
                      <StatusCell row={row} a={actionFor(row.id)} />
                      <FeedbackCell row={row} a={actionFor(row.id)} />
                      <FinalCell row={row} a={actionFor(row.id)} />
                      <PublishCell row={row} a={actionFor(row.id)} />
                    </RowShell>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
