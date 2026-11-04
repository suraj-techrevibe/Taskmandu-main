import { useState } from "react";
import { ArrowRightLeft, Loader2, X } from "lucide-react";
import type {
  ProductionBusinessDoc,
  ProductionDesignDoc,
} from "../../services/production";

interface Props {
  design: ProductionDesignDoc;
  businesses: ProductionBusinessDoc[];
  busy: boolean;
  onClose: () => void;
  onConfirm: (businessId: string) => Promise<boolean>;
}
export default function MoveDesignDialog({
  design,
  businesses,
  busy,
  onClose,
  onConfirm,
}: Props) {
  const [businessId, setBusinessId] = useState(
    businesses.find((business) => business.id !== design.businessId)?.id ?? "",
  );
  const submit = async () => {
    if (businessId && !busy && (await onConfirm(businessId))) onClose();
  };
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900">Move design</h2>
            <p className="mt-1 text-xs text-slate-500">
              Move “{design.brief.slice(0, 70) || design.campaign}” to another
              business.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="mt-5 block text-xs font-bold text-slate-700">
          Destination business
          <select
            autoFocus
            value={businessId}
            onChange={(e) => setBusinessId(e.target.value)}
            disabled={busy}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-teal-600"
          >
            <option value="">Select a business</option>
            {businesses
              .filter((business) => business.id !== design.businessId)
              .map((business) => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
          </select>
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!businessId || busy}
            className="flex items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ArrowRightLeft className="h-3.5 w-3.5" />
            )}
            Move design
          </button>
        </div>
      </div>
    </div>
  );
}
