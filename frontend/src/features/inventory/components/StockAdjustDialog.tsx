import React, { useState } from 'react';
import { Loader2, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type { InventoryItem } from '../../../types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';

interface StockAdjustDialogProps {
  item: InventoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string, payload: { delta?: number; quantity?: number; notes?: string }) => Promise<void>;
}

export default function StockAdjustDialog({
  item,
  open,
  onOpenChange,
  onConfirm,
}: StockAdjustDialogProps) {
  const [newQuantity, setNewQuantity] = useState<number>(item?.quantity ?? 0);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (item) {
      setNewQuantity(item.quantity);
      setReason('');
    }
  }, [item, open]);

  if (!item) return null;

  const currentQuantity = item.quantity;
  const delta = newQuantity - currentQuantity;

  const handleApplyDelta = (change: number) => {
    setNewQuantity((prev) => Math.max(0, prev + change));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(item.id, {
        quantity: newQuantity,
        notes: reason.trim() || undefined,
      });
      onOpenChange(false);
    } catch {
      // Handled in caller
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-slate-200">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200/80">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">
                Adjust Stock Quantity
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Update available stock for <span className="font-bold text-slate-700">{item.name}</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-semibold">Current Stock Level:</span>
            <span className="text-sm font-black text-slate-900">{currentQuantity} units</span>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-700">New Quantity in Stock</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleApplyDelta(-1)}
                className="h-9 w-9 p-0 rounded-md border-slate-200 bg-white shadow-xs hover:bg-slate-50 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </Button>

              <Input
                type="number"
                min={0}
                value={newQuantity}
                aria-label="New stock quantity"
                onChange={(e) => setNewQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="rounded-md text-center text-sm font-bold h-9 border-slate-200 bg-slate-50 shadow-xs"
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleApplyDelta(1)}
                className="h-9 w-9 p-0 rounded-md border-slate-200 bg-white shadow-xs hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* Quick +/- 5 buttons with rounded-sm */}
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleApplyDelta(-5)}
                className="text-[11px] font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => handleApplyDelta(5)}
                className="text-[11px] font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
              >
                +5
              </button>
              <button
                type="button"
                onClick={() => handleApplyDelta(10)}
                className="text-[11px] font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
              >
                +10
              </button>
            </div>

            {delta !== 0 && (
              <p className="text-xs text-center font-bold text-slate-500 mt-1">
                Net change:{' '}
                <span className={delta > 0 ? 'text-emerald-600 font-black' : 'text-rose-600 font-black'}>
                  {delta > 0 ? `+${delta}` : delta} units
                </span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-700">Reason / Stock Log Note (Optional)</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Shipment received, damaged during transit, assigned to new hires..."
              rows={2}
              className="rounded-md text-xs border-slate-200 resize-none bg-slate-50 p-2.5"
            />
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-md text-xs h-9 px-3.5 font-bold border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="rounded-md text-xs h-9 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Confirm Stock Adjustment</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
