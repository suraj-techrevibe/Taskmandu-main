import { CalendarDays, CheckCircle2, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { Skeleton } from '../../../components/ui/skeleton';

export interface TeamLeaveCounts {
  manager: number;
  hr: number;
  approved: number;
  today: number;
}

interface Metric {
  key: keyof TeamLeaveCounts;
  label: string;
  hint: string;
  Icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  badgeBg: string;
}

const METRICS: Metric[] = [
  {
    key: 'manager',
    label: 'Awaiting Manager',
    hint: 'Stage 1 recommendation',
    Icon: UserRound,
    iconBg: 'bg-amber-50 border-amber-100',
    iconColor: 'text-amber-600',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    key: 'hr',
    label: 'Awaiting HR',
    hint: 'Stage 2 sign-off',
    Icon: ShieldCheck,
    iconBg: 'bg-sky-50 border-sky-100',
    iconColor: 'text-sky-600',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  {
    key: 'approved',
    label: 'Approved Leaves',
    hint: 'Finalized requests',
    Icon: CheckCircle2,
    iconBg: 'bg-emerald-50 border-emerald-100',
    iconColor: 'text-emerald-600',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    key: 'today',
    label: 'On Leave Today',
    hint: 'Currently out of office',
    Icon: CalendarDays,
    iconBg: 'bg-indigo-50 border-indigo-100',
    iconColor: 'text-indigo-600',
    badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
];

interface TeamLeaveMetricsProps {
  counts: TeamLeaveCounts;
  loading?: boolean;
}

export default function TeamLeaveMetrics({ counts, loading = false }: TeamLeaveMetricsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {METRICS.map(({ key, label, hint, Icon, iconBg, iconColor, badgeBg }) => (
        <div
          key={key}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className={`grid h-9 w-9 place-items-center rounded-xl border ${iconBg} ${iconColor}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeBg}`}>
              {key === 'today' ? 'Active' : 'Queue'}
            </span>
          </div>

          <div className="mt-3">
            {loading ? (
              <Skeleton className="h-8 w-14 rounded-lg" />
            ) : (
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {counts[key]}
              </p>
            )}
            <p className="mt-1 truncate text-xs font-bold text-slate-800">{label}</p>
            <p className="text-xs text-slate-400">{hint}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
