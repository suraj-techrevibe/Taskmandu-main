import { useEffect, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, Info, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { cn } from '@/src/lib/utils';
import { getConfirmState, resolveConfirm, subscribeConfirm } from '../services/confirm';
import type { ConfirmTone } from '../services/confirm';

const TONE_STYLES: Record<
  ConfirmTone,
  { icon: typeof Trash2; badge: string; confirmButton: string }
> = {
  danger: {
    icon: Trash2,
    badge: 'bg-rose-50 text-rose-600',
    confirmButton: 'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-600',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-50 text-amber-600',
    confirmButton: 'bg-amber-500 text-white hover:bg-amber-600 focus-visible:ring-amber-500',
  },
  default: {
    icon: Info,
    badge: 'bg-slate-100 text-slate-600',
    confirmButton: 'bg-teal-800 text-white hover:bg-teal-700 focus-visible:ring-teal-800',
  },
};

export default function ConfirmHost() {
  const request = useSyncExternalStore(subscribeConfirm, getConfirmState);
  const [typed, setTyped] = useState('');

  // Reset the type-to-confirm buffer whenever a new request opens.
  useEffect(() => {
    setTyped('');
  }, [request?.id]);

  const options = request?.options;
  const tone = options?.tone ?? 'danger';
  const style = TONE_STYLES[tone];
  const ToneIcon = style.icon;
  const requiresText = Boolean(options?.requireText);
  const canConfirm = !requiresText || typed.trim() === options?.requireText;

  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && resolveConfirm(false)}>
      <DialogContent
        showCloseButton={false}
        className="z-[110] max-w-md gap-5"
        onEscapeKeyDown={() => resolveConfirm(false)}
        onPointerDownOutside={() => resolveConfirm(false)}
        onInteractOutside={() => resolveConfirm(false)}
      >
        {options && (
          <>
            <DialogHeader className="gap-3 pr-6">
              <span
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full',
                  style.badge,
                )}
                aria-hidden="true"
              >
                <ToneIcon className="h-5 w-5" />
              </span>
              <div className="space-y-1.5">
                <DialogTitle>{options.title}</DialogTitle>
                {options.description && <DialogDescription>{options.description}</DialogDescription>}
              </div>
            </DialogHeader>

            {options.bullets && options.bullets.length > 0 && (
              <ul className="space-y-1.5 rounded-[12px] border border-slate-100 bg-slate-50/60 px-4 py-3">
                {options.bullets.map((bullet, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-600"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}

            {requiresText && (
              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-dialog-input"
                  className="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Type <span className="text-slate-600">{options.requireText}</span> to continue
                </label>
                <input
                  id="confirm-dialog-input"
                  type="text"
                  autoComplete="off"
                  autoFocus
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && canConfirm) {
                      event.preventDefault();
                      resolveConfirm(true);
                    }
                  }}
                  className="h-9 w-full rounded-[10px] border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-500/10"
                />
              </div>
            )}

            <DialogFooter className="gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-[10px] border-slate-200 text-[12px] text-slate-600"
                onClick={() => resolveConfirm(false)}
              >
                {options.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                type="button"
                disabled={!canConfirm}
                className={cn('h-9 rounded-[10px] text-[12px] shadow-xs', style.confirmButton)}
                onClick={() => resolveConfirm(true)}
              >
                {options.confirmLabel ?? 'Delete'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}