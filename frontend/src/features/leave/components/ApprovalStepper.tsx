import { ArrowRight, Check, Clock, Minus, X } from 'lucide-react';
import type { LeaveRequest } from '../../../types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../../components/ui/tooltip';
import { hrStageState, managerStageState } from '../leave-status';

type StageState = 'approved' | 'rejected' | 'skipped' | 'pending' | 'pending-hr' | 'queued' | 'not-reached';

const STAGE_CONFIG: Record<StageState, { pill: string; dot: string }> = {
  approved: {
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-2xs',
    dot: 'bg-emerald-500',
  },
  rejected: {
    pill: 'border-rose-200 bg-rose-50 text-rose-800 shadow-2xs',
    dot: 'bg-rose-500',
  },
  skipped: {
    pill: 'border-slate-200 bg-slate-100 text-slate-600',
    dot: 'bg-slate-400',
  },
  pending: {
    pill: 'border-amber-300 bg-amber-50 text-amber-900 shadow-2xs',
    dot: 'bg-amber-500',
  },
  'pending-hr': {
    pill: 'border-sky-300 bg-sky-50 text-sky-900 shadow-2xs',
    dot: 'bg-sky-500',
  },
  queued: {
    pill: 'border-slate-200 bg-slate-50 text-slate-400',
    dot: 'bg-slate-300',
  },
  'not-reached': {
    pill: 'border-slate-200 bg-slate-50 text-slate-400',
    dot: 'bg-slate-300',
  },
};

function StageIcon({ state }: { state: StageState }) {
  const className = 'h-3 w-3 shrink-0';
  if (state === 'approved') return <Check className={className} />;
  if (state === 'rejected') return <X className={className} />;
  if (state === 'skipped') return <Minus className={className} />;
  return <Clock className={className} />;
}

interface StagePillProps {
  label: string;
  state: StageState;
  tooltip: string;
  size: 'sm' | 'md';
}

function StageLozenge({ label, state, tooltip, size }: StagePillProps) {
  const isActionPending = state === 'pending' || state === 'pending-hr';
  const config = STAGE_CONFIG[state];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide transition-all cursor-help ${
            config.pill
          } ${size === 'sm' ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'}`}
        >
          {isActionPending ? (
            <span className="relative flex h-2 w-2">
              <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${config.dot} opacity-75`} />
              <span className={`relative inline-flex h-2 w-2 rounded-full ${config.dot}`} />
            </span>
          ) : (
            <StageIcon state={state} />
          )}
          <span>{label}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs rounded-lg shadow-md">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

interface ApprovalStepperProps {
  req: LeaveRequest;
  size?: 'sm' | 'md';
}

/**
 * Two-stage approval timeline: line manager first, then HR.
 * Rendered with modern Shadcn rounded pill components.
 */
export default function ApprovalStepper({ req, size = 'sm' }: ApprovalStepperProps) {
  const managerState = managerStageState(req);
  const hrBase = hrStageState(req);
  const hrState: StageState = hrBase === 'pending' ? 'pending-hr' : (hrBase as StageState);

  const managerName = req.managerApproval?.actionedByName || 'Manager';
  const managerNotes = req.managerApproval?.notes || req.managerNotes;
  const hrName = req.hrApproval?.actionedByName || 'HR';
  const hrNotes = req.hrApproval?.notes;

  const managerTooltip =
    managerState === 'skipped'
      ? 'Stage 1: Skipped — no reporting manager assigned'
      : managerState === 'approved'
      ? `Stage 1: Approved by ${managerName}${managerNotes ? ` — "${managerNotes}"` : ''}`
      : managerState === 'rejected'
      ? `Stage 1: Rejected by ${managerName}${managerNotes ? ` — "${managerNotes}"` : ''}`
      : 'Stage 1: Awaiting line manager review';

  const hrTooltip =
    hrState === 'approved'
      ? `Stage 2: Approved by ${hrName}${hrNotes ? ` — "${hrNotes}"` : ''}`
      : hrState === 'rejected'
      ? `Stage 2: Rejected by ${hrName}${hrNotes ? ` — "${hrNotes}"` : ''}`
      : hrState === 'pending-hr'
      ? 'Stage 2: Awaiting HR final approval'
      : hrState === 'not-reached'
      ? 'Stage 2: Not reached'
      : 'Stage 2: Queued';

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-1">
        <div className="inline-flex flex-wrap items-center gap-2">
          <StageLozenge
            label={managerState === 'skipped' ? '1. Manager (skip)' : '1. Manager'}
            state={managerState}
            tooltip={managerTooltip}
            size={size}
          />
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
          <StageLozenge label="2. HR" state={hrState} tooltip={hrTooltip} size={size} />
        </div>
        {size === 'md' && managerNotes && managerState !== 'pending' && (
          <p className="line-clamp-2 text-xs italic text-slate-500" title={managerNotes}>
            Manager note: “{managerNotes}”
          </p>
        )}
      </div>
    </TooltipProvider>
  );
}
