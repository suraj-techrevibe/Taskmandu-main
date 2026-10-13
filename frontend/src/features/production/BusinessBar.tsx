import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ProductionBusinessDoc } from '../../services/production';

export interface BusinessBarProps {
  businesses: ProductionBusinessDoc[];
  selected: string;
  onSelect: (name: string) => void;
  canManage: boolean;
  isBoss: boolean;
  onAdd: () => void;
  onRename: (b: ProductionBusinessDoc) => void;
  onDelete: (b: ProductionBusinessDoc) => void;
}

export default function BusinessBar({ businesses, selected, onSelect, canManage, isBoss, onAdd, onRename, onDelete }: BusinessBarProps) {
  const editable = canManage && isBoss;
  return (
    <nav aria-label="Production businesses">
      <ul className="space-y-0.5">
        {businesses.map((b) => (
          <li key={b.id} className={`flex items-center border-l-2 transition-colors ${selected === b.name ? 'border-teal-700 bg-teal-50/70' : 'border-slate-100 hover:bg-slate-50'}`}>
            <button
              type="button"
              onClick={() => onSelect(b.name)}
              className={`flex-1 min-w-0 flex items-center gap-1.5 pl-2.5 pr-1 py-1.5 text-[11px] font-semibold text-left cursor-pointer transition-colors ${selected === b.name ? 'text-teal-800' : 'text-slate-500 hover:text-slate-900'}`}
            >
              <span className="truncate">{b.name}</span>
              <span className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-[10px] ${selected === b.name ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'}`}>{b.designCount}</span>
            </button>
            {editable && (
              <span className="flex shrink-0 items-center gap-0.5 pr-0.5">
                <button type="button" aria-label={`Rename ${b.name}`} title={`Rename ${b.name}`} onClick={() => onRename(b)} className="p-1 rounded-md bg-teal-50 text-teal-700 hover:bg-teal-100 hover:text-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700 transition-colors cursor-pointer">
                  <Pencil className="w-3 h-3" />
                </button>
                <button type="button" aria-label={`Delete ${b.name}`} title={`Delete ${b.name}`} onClick={() => onDelete(b)} className="p-1 rounded-md bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-600 transition-colors cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {businesses.length === 0 && <p className="px-2 py-2 text-[11px] text-slate-500">No businesses yet.</p>}
      {editable && (
        <button type="button" onClick={onAdd} className="w-full flex items-center justify-center gap-1.5 mt-2 px-2.5 py-2 rounded-lg bg-teal-800 text-white text-[11px] font-bold hover:bg-teal-850 hover:shadow-md focus-visible:outline-2 focus-visible:outline-teal-700 focus-visible:outline-offset-2 transition-all cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add business
        </button>
      )}
    </nav>
  );
}
