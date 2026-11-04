import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import type {
  CreateProductionDesignInput,
  ProductionDesignDoc,
  ProductionDesignerOption,
} from "../../services/production";

interface Props {
  design: ProductionDesignDoc;
  designers: ProductionDesignerOption[];
  busy: boolean;
  onClose: () => void;
  onConfirm: (patch: Partial<CreateProductionDesignInput>) => Promise<boolean>;
}

export default function EditDesignDialog({
  design,
  designers,
  busy,
  onClose,
  onConfirm,
}: Props) {
  const [values, setValues] = useState({
    campaign: design.campaign,
    brief: design.brief,
    contentTitle: design.contentTitle,
    contentBody: design.contentBody,
    designer: design.designer,
    feedback: design.feedback,
    publishDate: design.publishDate,
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);
  const set = (key: keyof typeof values, value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const submit = async () => {
    if (!values.campaign.trim() || !values.designer || busy) return;
    const patch: Partial<CreateProductionDesignInput> =
      design.status === "Final uploaded"
        ? { publishDate: values.publishDate }
        : {
            ...values,
            campaign: values.campaign.trim(),
            feedbackBy: values.feedback.trim() ? design.feedbackBy : "",
          };
    if (await onConfirm(patch)) onClose();
  };
  const disabled = busy || design.status === "Final uploaded";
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
        aria-labelledby="edit-design-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="edit-design-title"
              className="text-base font-black text-slate-900"
            >
              Edit design
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Update the row details. Status changes remain in the workflow
              controls.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">
            Campaign
            <input
              value={values.campaign}
              onChange={(e) => set("campaign", e.target.value)}
              maxLength={200}
              disabled={disabled}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Designer
            <select
              value={values.designer}
              onChange={(e) => set("designer", e.target.value)}
              disabled={disabled}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            >
              {designers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">
            Idea / brief
            <textarea
              value={values.brief}
              onChange={(e) => set("brief", e.target.value)}
              maxLength={2000}
              rows={3}
              disabled={disabled}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Content title
            <input
              value={values.contentTitle}
              onChange={(e) => set("contentTitle", e.target.value)}
              maxLength={200}
              disabled={disabled}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Publish date
            <input
              type="date"
              value={
                /^\d{4}-\d{2}-\d{2}$/.test(values.publishDate)
                  ? values.publishDate
                  : ""
              }
              onChange={(e) => set("publishDate", e.target.value)}
              disabled={busy}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">
            Content body
            <textarea
              value={values.contentBody}
              onChange={(e) => set("contentBody", e.target.value)}
              maxLength={5000}
              rows={4}
              disabled={disabled}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">
            Feedback
            <textarea
              value={values.feedback}
              onChange={(e) => set("feedback", e.target.value)}
              maxLength={2000}
              rows={3}
              disabled={disabled}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-teal-600"
            />
          </label>
        </div>
        {design.status === "Final uploaded" && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            Finalized designs can only change their publish date.
          </p>
        )}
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
            disabled={!values.campaign.trim() || !values.designer || busy}
            className="flex items-center gap-1.5 rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Save
            changes
          </button>
        </div>
      </div>
    </div>
  );
}
