import React from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  PackageOpen,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { InventoryItem } from '../../../types';
import { Card, CardContent } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { CATEGORY_CONFIG, CONDITION_CONFIG, AVAILABILITY_CONFIG } from '../constants';
import { cn } from '@/src/lib/utils';

interface InventoryCardGridProps {
  items: InventoryItem[];
  loading?: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onView: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onAdjustStock: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
  page: number;
  totalPages: number;
  totalItems: number;
  limit: number;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onResetFilters?: () => void;
}

export default function InventoryCardGrid({
  items,
  loading = false,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onAdjustStock,
  onDelete,
  page,
  totalPages,
  totalItems,
  limit,
  onPageChange,
  onLimitChange,
  onResetFilters,
}: InventoryCardGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-72 bg-slate-100 rounded-lg animate-pulse border border-slate-200/70"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 bg-slate-100 rounded-md flex items-center justify-center text-slate-400 mb-3.5 border border-slate-200">
          <PackageOpen className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">No electronics found</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
          No inventory records matched your active search or filter criteria.
        </p>
        {onResetFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="rounded-md border-slate-200 text-xs font-bold"
          >
            Clear All Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((item) => {
          const categoryConf = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG['Other'];
          const CategoryIcon = categoryConf.icon;
          const conditionConf = CONDITION_CONFIG[item.condition] ?? CONDITION_CONFIG['Good'];
          const ConditionIcon = conditionConf.icon;
          const availabilityConf =
            AVAILABILITY_CONFIG[item.availability] ?? AVAILABILITY_CONFIG['Available'];

          const isLowStock =
            item.quantity > 0 && item.quantity <= (item.minStockAlert ?? 2);
          const isOutOfStock = item.quantity === 0;

          return (
            <div
              key={item.id}
              data-testid={`inventory-card-${item.id}`}
              onClick={() => onView(item)}
              className="rounded-lg border border-slate-200 bg-white shadow-xs overflow-hidden hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col cursor-pointer group"
            >
              {/* Product Hero Image / Thumbnail */}
              <div className="relative h-44 w-full bg-slate-100 overflow-hidden flex items-center justify-center border-b border-slate-100">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <CategoryIcon className="w-12 h-12 text-slate-300" />
                )}

                {/* Floating stock quantity badge */}
                <div className="absolute top-2.5 right-2.5">
                  <span
                    className={cn(
                      'text-xs font-bold rounded-sm px-2 py-0.5 shadow-xs border inline-block',
                      isOutOfStock
                        ? 'bg-rose-500 text-white border-transparent'
                        : isLowStock
                        ? 'bg-amber-500 text-white border-transparent'
                        : 'bg-white/95 text-slate-900 border-slate-200',
                    )}
                  >
                    {item.quantity} in stock
                  </span>
                </div>

                {/* Floating category badge */}
                <div className="absolute bottom-2.5 left-2.5">
                  <span
                    className={cn(
                      'text-[11px] font-bold rounded-sm px-2 py-0.5 border shadow-2xs inline-flex items-center gap-1.5',
                      categoryConf.bgColor,
                      categoryConf.color,
                      categoryConf.borderColor,
                    )}
                  >
                    <CategoryIcon className="w-3.5 h-3.5" />
                    <span>{item.category}</span>
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                    {item.sku}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm mt-0.5 line-clamp-1 group-hover:text-teal-700 transition-colors">
                    {item.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                    <span className="font-bold text-slate-700">{item.brand}</span> · {item.model}
                  </p>
                </div>

                {/* Status Badges: Condition & Availability */}
                <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                  <span
                    className={cn(
                      'text-[11px] font-bold rounded-sm py-0.5 px-2 inline-flex items-center gap-1 border shadow-2xs',
                      conditionConf.badgeClass,
                    )}
                  >
                    <ConditionIcon className="w-3 h-3" />
                    <span>{item.condition}</span>
                  </span>

                  <div
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-bold border shadow-2xs',
                      availabilityConf.badgeClass,
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', availabilityConf.dotClass)} />
                    <span>{item.availability}</span>
                  </div>
                </div>

                {/* Quick actions strip */}
                <div
                  className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-black text-slate-800 text-sm">
                    {item.unitPrice ? `NPR ${item.unitPrice.toLocaleString()}` : '—'}
                  </span>

                  <div className="flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onView(item)}
                          className="h-8 w-8 p-0 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Inspect</TooltipContent>
                    </Tooltip>

                    {canUpdate && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Adjust stock"
                            onClick={() => onAdjustStock(item)}
                            className="h-8 w-8 p-0 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Adjust Stock</TooltipContent>
                      </Tooltip>
                    )}

                    {canUpdate && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Edit product"
                            onClick={() => onEdit(item)}
                            className="h-8 w-8 p-0 rounded-md text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit</TooltipContent>
                      </Tooltip>
                    )}

                    {canDelete && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Delete product"
                            onClick={() => onDelete(item)}
                            className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modern Rounded Pagination Footer for Card Grid */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 bg-white rounded-lg border border-slate-200/90 shadow-xs text-xs text-slate-500">
        <div className="flex items-center gap-2.5">
          <span className="font-medium">Items per page:</span>
          <Select
            value={String(limit)}
            onValueChange={(val) => onLimitChange(parseInt(val, 10))}
          >
            <SelectTrigger className="h-8 w-[72px] rounded-md text-xs font-bold bg-white border-slate-200 shadow-2xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-xl">
              <SelectItem value="12" className="text-xs rounded-sm">12</SelectItem>
              <SelectItem value="24" className="text-xs rounded-sm">24</SelectItem>
              <SelectItem value="48" className="text-xs rounded-sm">48</SelectItem>
            </SelectContent>
          </Select>
          <span className="font-medium">
            Total <span className="font-bold text-slate-800">{totalItems}</span> items
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-2 font-medium">
            Page <span className="font-bold text-slate-900">{page}</span> of{' '}
            <span className="font-bold text-slate-900">{totalPages}</span>
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-8 w-8 p-0 rounded-md border-slate-200 bg-white hover:bg-slate-100 shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-8 w-8 p-0 rounded-md border-slate-200 bg-white hover:bg-slate-100 shadow-2xs"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
