import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  PackageOpen,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { InventoryItem } from '../../../types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { CATEGORY_CONFIG } from '../constants';
import { cn } from '@/src/lib/utils';

const CONDITION_DOT_MAP: Record<string, string> = {
  New: 'bg-emerald-500',
  Good: 'bg-teal-500',
  Used: 'bg-amber-500',
  Damaged: 'bg-rose-500',
  'Under Maintenance': 'bg-blue-500',
};

const AVAILABILITY_DOT_MAP: Record<string, string> = {
  Available: 'bg-emerald-500',
  Assigned: 'bg-sky-500',
  Unavailable: 'bg-slate-400',
  'Out of Stock': 'bg-rose-500',
};

interface InventoryTableProps {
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

export default function InventoryTable({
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
}: InventoryTableProps) {
  const [copiedSku, setCopiedSku] = useState<string | null>(null);

  const handleCopySku = (sku: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(sku);
    setCopiedSku(sku);
    setTimeout(() => setCopiedSku(null), 2000);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden p-6 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 bg-slate-100/70 rounded-md animate-pulse" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 bg-slate-100 rounded-md flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
          <PackageOpen className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">No electronics found</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
          No inventory records matched your active search or filter criteria. Try clearing your filters.
        </p>
        {onResetFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="rounded-md border-slate-200 text-xs font-bold h-9 px-3.5 shadow-xs hover:bg-slate-50 cursor-pointer"
          >
            Clear All Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200/90">
              <TableHead className="w-[300px] text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 pl-4">
                Product Details
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                SKU / Identifier
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                Category
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 text-center">
                Available Stock
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                Condition
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">
                Availability
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 text-right pr-4">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {items.map((item) => {
              const categoryConf = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG['Other'];
              const CategoryIcon = categoryConf.icon;

              const isLowStock =
                item.quantity > 0 && item.quantity <= (item.minStockAlert ?? 2);
              const isOutOfStock = item.quantity === 0;

              return (
                <TableRow
                  key={item.id}
                  data-testid={`inventory-row-${item.id}`}
                  onClick={() => onView(item)}
                  className="hover:bg-slate-50/70 transition-colors cursor-pointer group border-b border-slate-100 last:border-b-0"
                >
                  {/* Product Details Cell */}
                  <TableCell className="py-2.5 pl-4">
                    <div className="flex items-center gap-3">
                      {/* Product Thumbnail with rounded-md (6px) */}
                      <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <CategoryIcon className="w-4 h-4 text-slate-400" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 text-xs sm:text-sm group-hover:text-teal-700 transition-colors block truncate">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                          <span className="font-medium text-slate-700">{item.brand}</span> · {item.model}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* SKU / Identifiers Cell: subtle monospace text, small copy icon, serial underneath */}
                  <TableCell className="py-2.5">
                    <div className="flex flex-col gap-0.5 items-start">
                      <div className="flex items-center gap-1.5 group/sku">
                        <span className="font-mono text-xs font-medium text-slate-700 tracking-tight">
                          {item.sku}
                        </span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={(e) => handleCopySku(item.sku, e)}
                              aria-label="Copy SKU"
                              className="text-slate-400 hover:text-slate-700 transition-colors p-0.5 rounded hover:bg-slate-100 cursor-pointer"
                            >
                              {copiedSku === item.sku ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 opacity-60 group-hover/sku:opacity-100 transition-opacity" />
                              )}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent className="rounded-md text-[11px]">
                            {copiedSku === item.sku ? 'Copied!' : 'Click to copy SKU'}
                          </TooltipContent>
                        </Tooltip>
                      </div>

                      {item.serialNumber ? (
                        <span className="text-[11px] text-slate-400 font-mono truncate max-w-[140px]">
                          S/N: {item.serialNumber}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-300 font-mono">—</span>
                      )}
                    </div>
                  </TableCell>

                  {/* Category Cell: neutral-colored category icon + category name, no pill backgrounds */}
                  <TableCell className="py-2.5">
                    <div className="inline-flex items-center gap-2 text-xs text-slate-600 font-normal">
                      <CategoryIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.category}</span>
                    </div>
                  </TableCell>

                  {/* Available Stock Cell */}
                  <TableCell className="text-center py-2.5">
                    <div className="inline-flex flex-col items-center">
                      <span
                        className={cn(
                          'text-xs font-semibold tabular-nums',
                          isOutOfStock
                            ? 'text-rose-600 font-bold'
                            : isLowStock
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-800',
                        )}
                      >
                        {item.quantity}
                      </span>
                      {isOutOfStock && (
                        <span className="text-[10px] font-medium text-rose-500 uppercase tracking-tight">
                          Out of stock
                        </span>
                      )}
                      {isLowStock && (
                        <span className="text-[10px] font-medium text-amber-600 inline-flex items-center gap-0.5">
                          <AlertTriangle className="w-2.5 h-2.5" /> Low
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Condition Cell: small semantic colored dot + normal-weight text */}
                  <TableCell className="py-2.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-normal text-slate-700">
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full shrink-0',
                          CONDITION_DOT_MAP[item.condition] || 'bg-slate-400',
                        )}
                      />
                      <span>{item.condition}</span>
                    </div>
                  </TableCell>

                  {/* Availability Cell: small status indicator dot + semibold text */}
                  <TableCell className="py-2.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full shrink-0',
                          AVAILABILITY_DOT_MAP[item.availability] || 'bg-slate-400',
                        )}
                      />
                      <span>{item.availability}</span>
                    </div>
                  </TableCell>

                  {/* Actions Cell: view, adjust stock, edit, delete with consistent sizing & tooltips */}
                  <TableCell className="text-right pr-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="View details"
                            onClick={() => onView(item)}
                            className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="rounded-md">View details</TooltipContent>
                      </Tooltip>

                      {canUpdate && (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label="Adjust stock"
                                onClick={() => onAdjustStock(item)}
                                className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                              >
                                <SlidersHorizontal className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent className="rounded-md">Adjust stock</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label="Edit product"
                                onClick={() => onEdit(item)}
                                className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent className="rounded-md">Edit product</TooltipContent>
                          </Tooltip>
                        </>
                      )}

                      {canDelete && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Delete product"
                              onClick={() => onDelete(item)}
                              className="h-8 w-8 p-0 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="rounded-md">Delete product</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/60 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-medium">Rows per page:</span>
          <Select
            value={String(limit)}
            onValueChange={(val) => onLimitChange(parseInt(val, 10))}
          >
            <SelectTrigger className="h-8 w-[70px] rounded-md text-xs font-bold bg-white border-slate-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-xl">
              <SelectItem value="10" className="text-xs">10</SelectItem>
              <SelectItem value="20" className="text-xs">20</SelectItem>
              <SelectItem value="50" className="text-xs">50</SelectItem>
            </SelectContent>
          </Select>
          <span className="hidden sm:inline font-medium">
            Total <span className="font-bold text-slate-800">{totalItems}</span> items
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-2 font-medium">
            Page <span className="font-bold text-slate-900">{page}</span> of{' '}
            <span className="font-bold text-slate-900">{totalPages}</span>
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-8 w-8 p-0 rounded-md border-slate-200 bg-white hover:bg-slate-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-8 w-8 p-0 rounded-md border-slate-200 bg-white hover:bg-slate-100"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
