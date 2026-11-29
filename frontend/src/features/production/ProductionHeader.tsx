import { Archive, CalendarDays, ChevronDown, CircleDot, Crown, FileImage, Layers, Loader2, Megaphone, PenLine, Plus, Search, UserRound } from 'lucide-react';
import { LENS_HINTS, STATUSES } from './productionMeta';
import type { ProductionDesignerOption } from '../../services/production';
import type { ProductionFilters } from './useProduction';

interface Props {
  f: ProductionFilters;
  campaigns: string[];
  designers: ProductionDesignerOption[];
  businessCount: number;
  canManage: boolean;
  isBoss: boolean;
  adding: boolean;
  onAdd: () => void;
}

const selectCls = 'w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 cursor-pointer';
const iconCls = 'pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-teal-700';
const chevronCls = 'pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400';

export default function ProductionHeader({ f, campaigns, designers, businessCount, canManage, isBoss, adding, onAdd }: Props) {
  return (
    <div className="space-y-4">
      <section className="relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] overflow-hidden md:block">
          <div className="absolute -right-8 -top-20 h-64 w-[28rem] rotate-[-18deg] rounded-[50%] bg-teal-50/80" />
          <div className="absolute bottom-[-5rem] right-36 h-52 w-80 rotate-[-30deg] rounded-[50%] bg-emerald-100/60" />
          <div className="absolute bottom-[-3rem] right-20 h-36 w-28 rotate-[-15deg] rounded-xl border border-teal-100 bg-white/90 p-3 shadow-lg shadow-teal-900/5"><FileImage className="h-9 w-9 text-teal-500" /></div>
          <div className="absolute bottom-[-2rem] right-40 h-32 w-24 rotate-[10deg] rounded-xl border border-teal-100 bg-white/90 p-3 shadow-lg shadow-teal-900/5"><div className="mb-3 h-1.5 w-8 rounded-full bg-teal-100" /><div className="mb-2 h-1.5 w-12 rounded-full bg-slate-100" /><div className="h-1.5 w-10 rounded-full bg-slate-100" /></div>
          <PenLine className="absolute bottom-4 right-12 h-12 w-12 rotate-[-25deg] text-teal-600/60" />
        </div>
        <div className="relative flex flex-wrap items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800"><Layers className="h-7 w-7" /></div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{f.business || 'Production'}</h2>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              {f.archiveView === 'archived' ? 'Archived campaigns' : 'Production sheet'} · {businessCount} {businessCount === 1 ? 'design' : 'designs'} · {campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => f.setArchiveView('active')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                f.archiveView === 'active'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => f.setArchiveView('archived')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                f.archiveView === 'archived'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              Archived
            </button>
          </div>
          <button onClick={onAdd} disabled={!canManage || !isBoss || adding || f.archiveView === 'archived'} title={f.archiveView === 'archived' ? 'Switch to Active view to add designs' : !isBoss ? 'Only the Boss adds ideas' : 'Add a new design'} className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition enabled:hover:bg-teal-850 enabled:hover:shadow-md disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto cursor-pointer">
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add design
          </button>
        </div>
      </section>

      <section aria-label="Production filters" className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5">
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 pb-4 text-[11px] leading-5 text-slate-600">
          <span><b className="text-teal-700">Boss</b> adds ideas and publish dates</span>
          <span><b className="text-emerald-700">Writer</b> writes content</span>
          <span><b className="text-orange-700">Designer</b> adds screenshots and moves status</span>
          <span><b className="text-purple-700">Writer or Boss</b> reviews designs</span>
          <span><b className="text-orange-700">Designer</b> uploads approved files</span>
        </div>
        <div className="relative w-full sm:max-w-[32rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input aria-label="Search production designs" value={f.search} onChange={(e) => f.setSearch(e.target.value)} placeholder="Search designs..." className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100" />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5 xl:max-w-[82rem]">
          <label className="relative min-w-0"><CalendarDays className={iconCls} /><input type="date" aria-label="Filter by production date" value={f.productionDate} onChange={(e) => f.setProductionDate(e.target.value)} className={`${selectCls} pl-9`} /><span className="pointer-events-none absolute -top-2 left-2 bg-white px-1 text-[9px] font-bold uppercase tracking-wide text-teal-700">Entry date</span></label>
          <div className="relative min-w-0">
            <Megaphone className={iconCls} />
            <select aria-label="Filter by campaign" value={f.fCampaign} onChange={(e) => f.setFCampaign(e.target.value)} className={selectCls}>
              <option value="All">Campaign: All</option>
              {campaigns.map((c) => <option key={c} value={c}>Campaign: {c}</option>)}
            </select>
            <ChevronDown className={chevronCls} />
          </div>
          <div className="relative min-w-0">
            <CircleDot className={iconCls} />
            <select aria-label="Filter by status" value={f.fStatus} onChange={(e) => f.setFStatus(e.target.value)} className={selectCls}>
              <option value="All">Status: All</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <ChevronDown className={chevronCls} />
          </div>
          <div className="relative min-w-0">
            <UserRound className={iconCls} />
            <select aria-label="Filter by designer" value={f.fDesigner} onChange={(e) => f.setFDesigner(e.target.value)} className={selectCls}>
              <option value="All">Designer: All</option>
              {designers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <ChevronDown className={chevronCls} />
          </div>
          <label className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="shrink-0">Viewing as</span>
            <span className="relative min-w-0 flex-1">
              <Crown className={iconCls} />
              <select value={f.lens} onChange={(e) => f.setLens(e.target.value as typeof f.lens)} className={selectCls}>
                <option value="Boss">Boss</option>
                <option value="Writer">Writer</option>
                <option value="Designer">Designer</option>
              </select>
              <ChevronDown className={chevronCls} />
            </span>
          </label>
        </div>
        <p className="mt-2.5 text-[11px] font-medium text-slate-500">{LENS_HINTS[f.lens]}</p>
      </section>
    </div>
  );
}
