import { Info, Loader2, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Button } from '../../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';

interface CorrectionRequestDialogProps {
  open: boolean;
  reason: string;
  busy: boolean;
  onReasonChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function CorrectionRequestDialog({
  open,
  reason,
  busy,
  onReasonChange,
  onCancel,
  onSubmit,
}: CorrectionRequestDialogProps) {
  const tooShort = reason.trim().length < 3;

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onCancel() : undefined)}>
      <DialogContent className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-base font-bold text-slate-900">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <RotateCcw className="h-4 w-4" />
            </span>
            Request leave correction
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Use this when approved leave was not taken. A reviewer must approve the correction before the balance is
            restored.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="correction-reason" className="text-xs font-semibold">Why should this leave be cancelled?</Label>
          <Textarea
            id="correction-reason"
            rows={4}
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            placeholder="e.g. Returned to work early, dates were entered incorrectly…"
            className="rounded-xl resize-none text-xs"
          />
          {tooShort && reason.length > 0 && (
            <p className="text-xs font-semibold text-rose-600">Add at least 3 characters.</p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={busy} className="rounded-xl h-10 text-xs">
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={busy || tooShort} className="rounded-xl h-10 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? 'Submitting…' : 'Submit correction'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface CorrectionReviewDialogProps {
  decision: 'Approved' | 'Rejected' | null;
  notes: string;
  busy: boolean;
  onNotesChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function CorrectionReviewDialog({
  decision,
  notes,
  busy,
  onNotesChange,
  onCancel,
  onSubmit,
}: CorrectionReviewDialogProps) {
  const approving = decision === 'Approved';

  return (
    <Dialog open={Boolean(decision)} onOpenChange={(next) => (!next ? onCancel() : undefined)}>
      <DialogContent className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900">{approving ? 'Approve' : 'Reject'} leave correction</DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {approving
              ? 'Approving cancels the leave, restores its deducted balance, clears attendance placeholders, and restores affected roster assignments.'
              : 'Rejecting keeps the approved leave and its deduction unchanged.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="correction-notes" className="text-xs font-semibold">Reviewer notes (optional)</Label>
          <Textarea
            id="correction-notes"
            rows={3}
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="Add context for the employee…"
            className="rounded-xl resize-none text-xs"
          />
        </div>

        <Alert variant={approving ? 'info' : 'warning'} className="rounded-xl">
          <Info className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {approving
              ? 'The employee is notified and the leave is marked as cancelled.'
              : 'The leave stays approved and no balance is restored.'}
          </AlertDescription>
        </Alert>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={busy} className="rounded-xl h-10 text-xs">
            Cancel
          </Button>
          <Button
            className={`rounded-xl h-10 text-xs font-bold text-white shadow-xs ${approving ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-rose-600 hover:bg-rose-700'}`}
            onClick={onSubmit}
            disabled={busy}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? 'Saving…' : `Confirm ${approving ? 'approval' : 'rejection'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
