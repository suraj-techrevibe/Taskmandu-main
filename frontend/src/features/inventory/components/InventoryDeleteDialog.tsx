import React, { useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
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

interface InventoryDeleteDialogProps {
  item: InventoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string) => Promise<void>;
}

export default function InventoryDeleteDialog({
  item,
  open,
  onOpenChange,
  onConfirm,
}: InventoryDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false);

  if (!item) return null;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onConfirm(item.id);
      onOpenChange(false);
    } catch {
      // Handled in caller
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-6 border-slate-200">
        <DialogHeader className="space-y-3">
          <div className="w-10 h-10 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200/80">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Delete Inventory Item
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <span className="font-bold text-slate-900">{item.name}</span> (SKU:{' '}
              <span className="font-mono font-bold text-slate-800">{item.sku}</span>)?
              This action cannot be undone and will remove all stock history for this item.
            </DialogDescription>
          </div>
        </DialogHeader>

        <DialogFooter className="mt-5 flex items-center justify-end gap-2">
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
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-md text-xs h-9 px-4 bg-rose-600 hover:bg-rose-700 font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Delete Product</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
