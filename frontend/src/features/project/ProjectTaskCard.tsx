import { Calendar, ClipboardCheck, Clock, MessageSquare, RotateCcw, Tag, XCircle } from 'lucide-react';
import type { Task } from '../../types';
import {
  AssigneeAvatar,
  formatDue,
  formatTimestamp,
  isOverdue,
  PriorityBadge,
  TaskStatusBadge,
  taskProgress,
  isTaskReadyForReview,
} from './projectShared';

export default function TaskCard({
  task,
  assigneeName,
  onDragStart,
  onDragEnd,
  onOpen,
  canSubmitReview,
  canReview,
  onSubmitReview,
  onReview,
}: {
  task: Task;
  assigneeName: string;
  onDragStart: () => void;
  onDragEnd: () => void;
  onOpen: () => void;
  canSubmitReview: boolean;
  canReview: boolean;
  onSubmitReview: () => void;
  onReview: (decision: 'APPROVED' | 'CHANGES_REQUESTED') => void;
}) {
  const progress = taskProgress(task);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      className={`group border rounded-xl p-3.5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-grab active:cursor-grabbing space-y-2.5 ${task.status === 'Cancelled'
        ? 'bg-rose-50 border-rose-200 hover:border-rose-300'
        : 'bg-white border-slate-150 hover:border-teal-200'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} compact />
        <TaskStatusBadge status={task.status} compact />
      </div>

      <p className={`text-xs font-extrabold leading-snug transition line-clamp-2 ${task.status === 'Cancelled' ? 'text-rose-900 group-hover:text-rose-700' : 'text-slate-900 group-hover:text-teal-800'}`}>
        {task.title}
      </p>

      {task.status === 'Cancelled' && (
        <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-100 px-2 py-1.5 text-[9px] font-black text-rose-700">
          <XCircle className="h-3 w-3" /> Cancelled task
        </div>
      )}

      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-0.5 text-[8px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded px-1.5 py-0.5"
            >
              <Tag className="w-2.5 h-2.5 text-teal-700" />
              {tag}
            </span>
          ))}
        </div>
      )}

      {progress.total > 0 && (
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-slate-100 h-1 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${progress.done === progress.total ? 'bg-emerald-500' : 'bg-teal-600'}`}
              style={{ width: `${progress.pct}%` }}
            />
          </div>
          <span className="text-[9px] font-bold text-slate-400">
            {progress.done}/{progress.total}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <AssigneeAvatar name={assigneeName} size="h-6 w-6 text-[8px]" />
          {task.dueDate && isOverdue(task.dueDate) && task.status !== 'Completed' ? (
            <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-white bg-rose-500 border border-rose-500 rounded-md px-1.5 py-0.5 shadow-sm shadow-rose-500/30">
              <Calendar className="w-2.5 h-2.5" />
              Overdue
            </span>
          ) : task.dueDate && task.status === 'Completed' ? (
            <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-0.5">
              <Calendar className="w-2.5 h-2.5" />
              {formatDue(task.dueDate)}
            </span>
          ) : (
            <span className="text-[9px] font-bold text-slate-400 flex items-center gap-0.5">
              <Calendar className="w-2.5 h-2.5" />
              {formatDue(task.dueDate)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-slate-400">
          <span
            className="inline-flex items-center gap-0.5 text-[9px] font-bold"
            title={`Created ${formatTimestamp(task.createdAt)}`}
          >
            <Clock className="w-3 h-3" />
            {formatTimestamp(task.createdAt)}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold">
            <MessageSquare className="w-3 h-3" />
            {task.comments?.length ?? 0}
          </span>
        </div>
      </div>

      {task.status === 'Awaiting Review' && (
        <div className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[9px] font-black text-amber-800">
          <ClipboardCheck className="h-3 w-3" /> Awaiting review
        </div>
      )}
      {task.reviewStatus === 'CHANGES_REQUESTED' && task.reviewFeedback && (
        <div className="rounded-lg border border-rose-100 bg-rose-50 px-2 py-1.5 text-[9px] font-semibold text-rose-700">
          <span className="font-black">Feedback:</span> {task.reviewFeedback}
        </div>
      )}
      {task.reviewStatus === 'APPROVED' && (
        <div className="flex items-center gap-1.5 text-[9px] font-black text-emerald-700">
          <ClipboardCheck className="h-3 w-3" /> QA passed
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {canSubmitReview && isTaskReadyForReview(task) && (
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onSubmitReview(); }}
            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[9px] font-black text-teal-800 hover:bg-teal-100"
          >
            <ClipboardCheck className="h-3 w-3" /> Submit work for QA
          </button>
        )}
        {canReview && task.status === 'Awaiting Review' && task.reviewStatus === 'PENDING' && (
          <>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); onReview('APPROVED'); }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-black text-emerald-800 hover:bg-emerald-100"
            >
              <ClipboardCheck className="h-3 w-3" /> QA Pass
            </button>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); onReview('CHANGES_REQUESTED'); }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[9px] font-black text-rose-800 hover:bg-rose-100"
            >
              <RotateCcw className="h-3 w-3" /> QA Fail
            </button>
          </>
        )}
      </div>
    </div>
  );
}



