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
            <li key={b.id} className="group/biz">
              <div
                className={cn(
                  'flex items-center rounded-[7px] transition-colors duration-150',
                  isSelected ? 'bg-[#E8F6F3]' : 'hover:bg-[#F5F7FA]',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(b.name)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 pl-2.5 pr-1.5 text-left text-[12.5px] font-medium tracking-[-0.01em] transition-colors',
                    isSelected ? 'text-[#087E78]' : 'text-[#64748B] hover:text-[#253247]',
                  )}
                >
                  <span className="truncate">{b.name}</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      'ml-auto shrink-0 rounded-full border-0 px-1.5 py-0 text-[10px] font-semibold tabular-nums',
                      isSelected
                        ? 'bg-white/90 text-[#087E78]'
                        : 'bg-[#F1F5F9] text-[#64748B]',
                    )}
                  >
                    {b.designCount}
                  </Badge>
                </button>

                {editable && (
                  <span className="flex shrink-0 items-center gap-0.5 pr-1 opacity-0 transition-opacity group-hover/biz:opacity-100 focus-within:opacity-100">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Rename ${b.name}`}
                      title={`Rename ${b.name}`}
                      onClick={() => onRename(b)}
                      className="h-5 w-5 rounded-[5px] text-[#94A3B8] hover:bg-[#E8F6F3] hover:text-[#087E78]"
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
                      className="h-5 w-5 rounded-[5px] text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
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
        <p className="px-2.5 py-1.5 text-[11px] text-[#94A3B8]">No businesses yet.</p>
      )}

      {editable && (
        <Button
          type="button"
          variant="ghost"
          onClick={onAdd}
          className="mt-1.5 h-7 w-full justify-center gap-1.5 rounded-[7px] border border-dashed border-[#E8EDF2] bg-transparent px-2 text-[12px] font-medium text-[#64748B] shadow-none hover:border-[#087E78]/40 hover:bg-[#E8F6F3]/60 hover:text-[#087E78]"
        >
          <Plus className="h-3.5 w-3.5 stroke-[1.75]" />
          Add business
        </Button>
      )}
    </nav>
  );
}
