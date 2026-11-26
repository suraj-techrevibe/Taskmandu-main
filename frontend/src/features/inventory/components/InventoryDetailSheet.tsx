import React, { useState } from 'react';
import {
  Boxes,
  Calendar,
  Check,
  Clock,
  Copy,
  DollarSign,
  Layers,
  MapPin,
  Package,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Trash2,
} from 'lucide-react';
import type { InventoryItem } from '../../../types';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Separator } from '@/src/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { CATEGORY_CONFIG, CONDITION_CONFIG, AVAILABILITY_CONFIG } from '../constants';
import { cn } from '@/src/lib/utils';

interface InventoryDetailSheetProps {
  item: InventoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: InventoryItem) => void;
  onAdjustStock: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}

export default function InventoryDetailSheet({
  item,
  open,
  onOpenChange,
  canUpdate,
  canDelete,
  onEdit,
  onAdjustStock,
  onDelete,
}: InventoryDetailSheetProps) {
  const [copiedSku, setCopiedSku] = useState(false);
  const [copiedSerial, setCopiedSerial] = useState(false);

  if (!item) return null;

  const categoryConf = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG['Other'];
  const CategoryIcon = categoryConf.icon;
  const conditionConf = CONDITION_CONFIG[item.condition] ?? CONDITION_CONFIG['Good'];
  const ConditionIcon = conditionConf.icon;
  const availabilityConf = AVAILABILITY_CONFIG[item.availability] ?? AVAILABILITY_CONFIG['Available'];

  const isLowStock = item.quantity > 0 && item.quantity <= (item.minStockAlert ?? 2);
  const isOutOfStock = item.quantity === 0;

  const handleCopy = (text: string, type: 'sku' | 'serial') => {
    navigator.clipboard.writeText(text);
    if (type === 'sku') {
      setCopiedSku(true);
      setTimeout(() => setCopiedSku(false), 2000);
    } else {
      setCopiedSerial(true);
      setTimeout(() => setCopiedSerial(false), 2000);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md w-full p-0 flex flex-col bg-white overflow-hidden sm:rounded-l-4xl border-l border-slate-200">
        {/* Header Hero Image */}
        <div className="relative h-48 w-full bg-slate-100 flex items-center justify-center overflow-hidden border-b border-slate-100 shrink-0">
          {item.image ? (
            <img
              src={item.image}
              alt={item.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          ) : (
            <CategoryIcon className="w-16 h-16 text-slate-300" />
          )}

          {/* Category Chip with rounded-sm */}
          <div className="absolute top-3 left-3">
            <span
              className={cn(
                'text-xs font-bold rounded-sm px-2.5 py-1 backdrop-blur-md border shadow-xs inline-flex items-center gap-1.5',
                categoryConf.bgColor,
                categoryConf.color,
                categoryConf.borderColor,
              )}
            >
              <CategoryIcon className="w-4 h-4" />
              <span>{item.category}</span>
            </span>
          </div>

          {/* Stock Counter Chip with rounded-sm */}
          <div className="absolute bottom-3 right-3">
            <span
              className={cn(
                'text-xs font-black rounded-sm px-2.5 py-1 shadow-sm backdrop-blur-md border inline-block',
                isOutOfStock
                  ? 'bg-rose-500 text-white border-transparent'
                  : isLowStock
                  ? 'bg-amber-500 text-white border-transparent'
                  : 'bg-white/95 text-slate-900 border-slate-200',
              )}
            >
              {item.quantity} in stock
            </span>
          </div>
        </div>

        {/* Sheet Title & Core Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
                {item.sku}
              </span>
              <button
                onClick={() => handleCopy(item.sku, 'sku')}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors cursor-pointer"
              >
                {copiedSku ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">{item.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              <span className="font-bold text-slate-700">{item.brand}</span> · {item.model}
            </p>
          </div>

          {/* Condition & Availability Chips (rounded-sm) */}
          <div className="grid grid-cols-2 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Physical Condition
              </span>
              <span
                className={cn(
                  'text-xs font-bold rounded-sm py-0.5 px-2.5 inline-flex items-center gap-1.5 border',
                  conditionConf.badgeClass,
                )}
              >
                <ConditionIcon className="w-4 h-4" />
                <span>{item.condition}</span>
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Availability Status
              </span>
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm text-xs font-bold border',
                  availabilityConf.badgeClass,
                )}
              >
                <span className={cn('w-2 h-2 rounded-full', availabilityConf.dotClass)} />
                <span>{item.availability}</span>
              </div>
            </div>
          </div>

          {/* Specifications Grid with rounded-lg boxes */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Product Specifications
            </span>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg border border-slate-200/80 bg-slate-50/70">
                <span className="text-slate-400 block text-[11px] font-semibold">Serial Number</span>
                <div className="flex items-center justify-between font-mono font-bold text-slate-800 mt-0.5">
                  <span className="truncate">{item.serialNumber || 'N/A'}</span>
                  {item.serialNumber && (
                    <button
                      onClick={() => handleCopy(item.serialNumber!, 'serial')}
                      className="text-slate-400 hover:text-slate-600 ml-1 cursor-pointer"
                    >
                      {copiedSerial ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200/80 bg-slate-50/70">
                <span className="text-slate-400 block text-[11px] font-semibold">Asset Unit Cost</span>
                <span className="font-black text-slate-900 mt-0.5 block text-sm">
                  {item.unitPrice ? `NPR ${item.unitPrice.toLocaleString()}` : 'Not Specified'}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-slate-200/80 bg-slate-50/70">
                <span className="text-slate-400 block text-[11px] font-semibold">Storage Location</span>
                <div className="flex items-center gap-1.5 font-bold text-slate-800 mt-0.5 truncate">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{item.location || 'Main Storage'}</span>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200/80 bg-slate-50/70">
                <span className="text-slate-400 block text-[11px] font-semibold">Purchase Date</span>
                <div className="flex items-center gap-1.5 font-bold text-slate-800 mt-0.5">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{item.purchaseDate || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes / Description */}
          {item.notes && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Notes &amp; Hardware Remarks
              </span>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
                {item.notes}
              </div>
            </div>
          )}

          {/* Audit Timestamp */}
          <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-100 font-medium">
            <span>Last Updated: {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '—'}</span>
            <span>Created: {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
          {canDelete ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onDelete(item);
              }}
              className="rounded-md border-slate-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs font-bold h-9 px-3.5 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              <span>Delete</span>
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {canUpdate && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onAdjustStock(item);
                  }}
                  className="rounded-md border-slate-200 text-slate-700 text-xs font-bold h-9 px-3.5 hover:bg-slate-50 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Adjust Stock</span>
                </Button>

                <Button
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(item);
                  }}
                  className="rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold h-9 px-4 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
