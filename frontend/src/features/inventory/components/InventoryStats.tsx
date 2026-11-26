import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Layers,
  Lock,
  Wrench,
} from 'lucide-react';
import type { InventoryStats as StatsType } from '../../../types';
import { cn } from '@/src/lib/utils';

interface InventoryStatsProps {
  stats: StatsType | null;
  loading?: boolean;
  activeFilter?: { type: 'availability' | 'condition'; value: string } | null;
  onFilterClick?: (filter: { type: 'availability' | 'condition'; value: string } | null) => void;
  onShowAll?: () => void;
}

export default function InventoryStats({
  stats,
  loading = false,
  activeFilter,
  onFilterClick,
  onShowAll,
}: InventoryStatsProps) {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-24 bg-slate-100/70 rounded-lg animate-pulse border border-slate-200/60"
          />
        ))}
      </div>
    );
  }

  const statCards: Array<{
    id: string;
    label: string;
    value: number;
    subtext: string;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
    filter?: { type: 'availability' | 'condition'; value: string };
  }> = [
    {
      id: 'total-stock',
      label: 'Total Stock Units',
      value: stats.totalStockQuantity,
      subtext: `${stats.totalProducts} unique SKUs`,
      icon: Layers,
      iconColor: 'text-slate-600',
    },
    {
      id: 'available',
      label: 'Available in Stock',
      value: stats.availableItems,
      subtext: `${stats.availableQuantity} units ready`,
      icon: CheckCircle,
      iconColor: 'text-emerald-600',
      filter: { type: 'availability', value: 'Available' },
    },
    {
      id: 'unavailable',
      label: 'Assigned / Reserved',
      value: stats.unavailableItems,
      subtext: `${stats.unavailableQuantity} units deployed`,
      icon: Lock,
      iconColor: 'text-sky-600',
      filter: { type: 'availability', value: 'Unavailable' },
    },
    {
      id: 'out-of-stock',
      label: 'Out of Stock',
      value: stats.outOfStockItems,
      subtext: '0 units in warehouse',
      icon: AlertCircle,
      iconColor: 'text-rose-600',
      filter: { type: 'availability', value: 'Out of Stock' },
    },
    {
      id: 'damaged',
      label: 'Damaged Hardware',
      value: stats.damagedItems,
      subtext: 'Needs repair or claim',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
      filter: { type: 'condition', value: 'Damaged' },
    },
    {
      id: 'maintenance',
      label: 'In Maintenance',
      value: stats.underMaintenanceItems,
      subtext: 'Under diagnostic service',
      icon: Wrench,
      iconColor: 'text-blue-600',
      filter: { type: 'condition', value: 'Under Maintenance' },
    },
  ];

  return (
    <div className="space-y-3 mb-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isSelected =
            card.filter &&
            activeFilter?.type === card.filter.type &&
            activeFilter?.value === card.filter.value;

          return (
            <div
              key={card.id}
              data-testid={`stat-card-${card.id}`}
              onClick={() => {
                if (!card.filter || !onFilterClick) return;
                onFilterClick(isSelected ? null : card.filter);
              }}
              className={cn(
                'rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-xs transition-colors duration-150 flex flex-col justify-between group cursor-pointer hover:border-slate-300 hover:bg-slate-50/50',
                isSelected && 'border-slate-900 ring-1 ring-slate-900/10 bg-slate-50/60',
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600 truncate">{card.label}</span>
                <Icon className={cn('h-4 w-4 shrink-0', card.iconColor)} />
              </div>

              <div className="mt-2.5">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {card.value.toLocaleString()}
                </p>
                <p className="truncate text-[11px] font-normal text-slate-400 mt-0.5">
                  {card.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Low stock alert banner */}
      {stats.lowStockItems > 0 && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-amber-50/70 border border-amber-200/70 rounded-lg text-xs text-amber-900">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <p className="truncate">
              <span className="font-semibold text-amber-950">Low stock alert:</span>{' '}
              <span className="text-amber-900">
                {stats.lowStockItems} electronic {stats.lowStockItems === 1 ? 'item is' : 'items are'} at or below reorder threshold.
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onShowAll || (() => onFilterClick?.(null))}
            className="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/70 shadow-2xs transition-colors cursor-pointer"
          >
            Show All
          </button>
        </div>
      )}
    </div>
  );
}
