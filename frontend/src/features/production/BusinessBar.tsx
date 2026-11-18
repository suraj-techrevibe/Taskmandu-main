import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ProductionBusinessDoc } from '../../services/production';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';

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
        {businesses.map((b) => {
          const isSelected = selected === b.name;
          return (
            <li key={b.id}>
              <div
                className={cn(
                  'flex items-center rounded-[6px] transition-colors',
                  isSelected ? 'bg-teal-50' : 'hover:bg-slate-50',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(b.name)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-1.5 pl-2 pr-1 text-left text-[12px] font-medium transition-colors',
                    isSelected ? 'text-teal-900' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <span className="truncate">{b.name}</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      'ml-auto shrink-0 rounded-[4px] border-0 px-1.5 py-0 text-[9px] font-bold tabular-nums',
                      isSelected
                        ? 'bg-teal-100/80 text-teal-800'
                        : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {b.designCount}
                  </Badge>
                </button>

                {editable && (
                  <span className="flex shrink-0 items-center gap-0.5 pr-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Rename ${b.name}`}
                      title={`Rename ${b.name}`}
                      onClick={() => onRename(b)}
                      className="h-5 w-5 rounded-[4px] text-slate-400 hover:bg-teal-100 hover:text-teal-800"
                    >
                      <Pencil className="h-2.5 w-2.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${b.name}`}
                      title={`Delete ${b.name}`}
                      onClick={() => onDelete(b)}
                      className="h-5 w-5 rounded-[4px] text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </Button>
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {businesses.length === 0 && (
        <p className="px-2 py-2 text-[11px] text-slate-400">No businesses yet.</p>
      )}

      {editable && (
        <Button
          type="button"
          onClick={onAdd}
          className="mt-1.5 h-7 w-full justify-center gap-1.5 rounded-[6px] bg-teal-800 px-2 text-[11px] font-semibold text-white shadow-xs hover:bg-teal-900"
        >
          <Plus className="h-3 w-3" />
          Add business
        </Button>
      )}
    </nav>
  );
}
