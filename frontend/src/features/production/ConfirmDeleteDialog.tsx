import { useEffect, useRef } from 'react';
import { Archive, Loader2, Trash2, X } from 'lucide-react';

interface Props {
  title: string;
  description: string;
  busy: boolean;
  confirmLabel?: string;
  tone?: 'danger' | 'amber';
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function ConfirmDeleteDialog({
  title,
  description,
  busy,
  confirmLabel = 'Delete',
  tone = 'danger',
  onClose,
  onConfirm,
}: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isAmber = tone === 'amber';

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="production-delete-title" aria-describedby="production-delete-description" className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div className={`shrink-0 rounded-lg p-2 ${isAmber ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'}`}>
            {isAmber ? <Archive className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="production-delete-title" className="break-words text-sm font-black text-slate-900">{title}</h2>
            <p id="production-delete-description" className="mt-2 text-xs leading-relaxed text-slate-600">{description}</p>
          </div>
          <button type="button" aria-label="Close confirmation" onClick={onClose} disabled={busy} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer">Cancel</button>
          <button type="button" onClick={() => void onConfirm()} disabled={busy} className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer ${isAmber ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
