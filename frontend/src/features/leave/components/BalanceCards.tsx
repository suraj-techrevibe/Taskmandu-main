import { CalendarDays, HeartPulse, Plane, Umbrella, type LucideIcon } from 'lucide-react';
import type { LeaveBalance } from '../../../services/leave';
import { Skeleton } from '../../../components/ui/skeleton';

interface BalanceTile {
  key: string;
  label: string;
  hint: string;
  Icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  barColor: string;
  badgeBg: string;
  allocated: number;
  used: number;
  remaining: number;
}

interface BalanceCardsProps {
  balance: LeaveBalance | null;
  loading: boolean;
}

function tileFrom(balance: LeaveBalance): BalanceTile[] {
  return [
    {
      key: 'annual',
      label: 'Annual Leave',
      hint: 'Vacation & planned holidays',
      Icon: Plane,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      iconColor: 'text-emerald-600',
      barColor: 'bg-emerald-500',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      allocated: balance.annualLeave,
      used: balance.usedAnnualLeave,
      remaining: balance.remainingAnnualLeave,
    },
    {
      key: 'sick',
      label: 'Sick Leave',
      hint: 'Medical recovery & health care',
      Icon: HeartPulse,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
      iconColor: 'text-rose-600',
      barColor: 'bg-rose-500',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      allocated: balance.sickLeave,
      used: balance.usedSickLeave,
      remaining: balance.remainingSickLeave,
    },
    {
      key: 'casual',
      label: 'Casual Leave',
      hint: 'Personal affairs & short breaks',
      Icon: Umbrella,
      iconBg: 'bg-sky-50 text-sky-600 border-sky-100',
      iconColor: 'text-sky-600',
      barColor: 'bg-sky-500',
      badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
      allocated: balance.casualLeave,
      used: balance.usedCasualLeave,
      remaining: balance.remainingCasualLeave,
    },
  ];
}

export default function BalanceCards({ balance, loading }: BalanceCardsProps) {
  if (loading && !balance) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-3">
              <Skeleton className="h-5 w-28 rounded-md" />
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!balance) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs">
        <p className="font-bold text-slate-800 text-sm">No leave balance available</p>
        <p className="mt-1 text-slate-500">
          This account is not linked to an employee profile, so balance allowances cannot be shown.
        </p>
      </div>
    );
  }

  const tiles = tileFrom(balance);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Modern Header */}
      <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Leave Entitlements &amp; Balances
          </h2>
          <p className="text-xs text-slate-500">
            Available annual allowance, tracked absences, and remaining quota
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-2xs sm:self-auto">
          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
          <span>Fiscal Year 2026</span>
        </div>
      </div>

      {/* Modern 3-Column Card Grid */}
      <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        {tiles.map(({ key, label, hint, Icon, iconBg, barColor, badgeBg, allocated, used, remaining }) => {
          const percent = allocated > 0 ? Math.min(100, Math.round((used / allocated) * 100)) : 0;
          return (
            <div key={key} className="p-5 transition hover:bg-slate-50/40">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{label}</p>
                    <p className="text-xs text-slate-400">{hint}</p>
                  </div>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${badgeBg}`}>
                  {remaining} left
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                    {remaining}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">/ {allocated} days allocated</span>
                </div>
                <span className="text-xs text-slate-500 font-semibold tabular-nums">{percent}% used</span>
              </div>

              {/* Smooth Rounded Progress Bar */}
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${label} usage`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                <span>Used: <strong className="font-bold text-slate-800">{used} days</strong></span>
                <span>Remaining: <strong className="font-bold text-slate-800">{remaining} days</strong></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
