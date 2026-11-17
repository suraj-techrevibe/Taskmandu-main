import type { ProductionLens, ProductionStatus } from '../../services/production';

export const STATUSES: ProductionStatus[] = [
  'Idea',
  'Content ready',
  'Designing',
  'In review',
  'Changes requested',
  'Approved',
  'Final uploaded',
];

export const STATUS_PILL: Record<ProductionStatus, string> = {
  Idea: 'bg-slate-200 text-slate-700',
  'Content ready': 'bg-teal-100 text-teal-800',
  Designing: 'bg-amber-100 text-amber-900',
  'In review': 'bg-violet-100 text-violet-800',
  'Changes requested': 'bg-rose-100 text-rose-800',
  Approved: 'bg-emerald-100 text-emerald-800',
  'Final uploaded': 'bg-green-200 text-green-900',
};

export const LENS_HINTS: Record<ProductionLens, string> = {
  Boss: 'As Boss you can edit everything.',
  Writer: 'As Writer you can edit content and feedback, and approve or request changes.',
  Designer: 'As Designer you can add screenshots, move the status and upload final files.',
};

export const GRID_COLS =
  'grid grid-cols-[104px_60px_minmax(150px,1.1fr)_minmax(190px,1.5fr)_104px_112px_132px_minmax(170px,1.3fr)_minmax(140px,1.1fr)_84px]';

export const CELL_INPUT =
  'w-full text-[13px] border border-transparent hover:border-slate-200 focus:border-teal-600 focus:ring-1 focus:ring-teal-600 rounded-md px-1.5 py-1 bg-transparent focus:bg-white outline-none disabled:cursor-default';
