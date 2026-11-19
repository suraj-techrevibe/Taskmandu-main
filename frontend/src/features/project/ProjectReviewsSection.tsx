import { ClipboardCheck, RotateCcw } from 'lucide-react';
import type { Task } from '../../types';
import type { Project } from './projectTypes';
import { isTaskReadyForReview } from './projectShared';

interface ProjectReviewsSectionProps {
  project: Project;
  canReviewTasks: boolean;
  currentUserId: string;
  currentEmployeeId?: string | null;
  onSubmitReview: (taskId: string) => void;
  onReviewTask: (taskId: string, decision: 'APPROVED' | 'CHANGES_REQUESTED') => void;
}

export default function ProjectReviewsSection({
  project,
  canReviewTasks,
  currentUserId,
  currentEmployeeId,
  onSubmitReview,
  onReviewTask,
}: ProjectReviewsSectionProps) {
  const assignedIds = [currentUserId, currentEmployeeId].filter(Boolean) as string[];
  const reviewTasks = project.tasks.filter((task) => {
    const isAssigned = assignedIds.some((id) => (task.assignedToId ?? []).includes(id));
    return (task.reviewStatus ?? 'NONE') !== 'NONE' || (isAssigned && isTaskReadyForReview(task));
  });

  const statusLabel: Record<NonNullable<Task['reviewStatus']>, string> = {
    NONE: 'Not submitted',
    PENDING: 'Awaiting review',
    APPROVED: 'Approved',
    CHANGES_REQUESTED: 'Changes requested',
  };

  return (
    <div className="space-y-4 animate-fadeIn text-left">
      <div className="border-b border-slate-100 pb-3">
        <h4 className="font-extrabold text-xs text-slate-900 uppercase">Task Reviews</h4>
        <p className="text-[10px] text-slate-400 font-bold">Review completed work and track feedback for this project.</p>
      </div>

      {reviewTasks.length === 0 ? (
        <p className="text-slate-400 text-xs font-semibold">No task reviews are available yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviewTasks.map((task) => {
            const isAssigned = assignedIds.some((id) => (task.assignedToId ?? []).includes(id));
            const canSubmit = isAssigned && isTaskReadyForReview(task);
            return (
              <div key={task.id} className="rounded-xl border border-slate-150 bg-slate-50/20 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h5 className="font-extrabold text-xs text-slate-900">{task.title}</h5>
                    <p className="text-[10px] text-slate-500 font-semibold mt-1">Status: {task.status}</p>
                  </div>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[9px] font-black text-slate-600">
                    {statusLabel[task.reviewStatus ?? 'NONE']}
                  </span>
                </div>

                {task.reviewFeedback && (
                  <p className="rounded-lg border border-rose-100 bg-rose-50 px-2 py-1.5 text-[10px] font-semibold text-rose-700">
                    <span className="font-black">Feedback:</span> {task.reviewFeedback}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {canSubmit && (
                    <button type="button" onClick={() => onSubmitReview(task.id)} className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[9px] font-black text-teal-800 hover:bg-teal-100">
                      <ClipboardCheck className="h-3 w-3" /> Submit completed work
                    </button>
                  )}
                  {canReviewTasks && task.reviewStatus === 'PENDING' && (
                    <>
                      <button type="button" onClick={() => onReviewTask(task.id, 'APPROVED')} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-black text-emerald-800 hover:bg-emerald-100">
                        <ClipboardCheck className="h-3 w-3" /> Approve
                      </button>
                      <button type="button" onClick={() => onReviewTask(task.id, 'CHANGES_REQUESTED')} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[9px] font-black text-rose-800 hover:bg-rose-100">
                        <RotateCcw className="h-3 w-3" /> Return
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
