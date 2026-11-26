import React from 'react';
import {
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  CATEGORY_CONFIG,
  CONDITION_CONFIG,
  AVAILABILITY_CONFIG,
  INVENTORY_CATEGORIES,
} from '../constants';
import { cn } from '@/src/lib/utils';

interface InventoryToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  condition: string;
  onConditionChange: (value: string) => void;
  availability: string;
  onAvailabilityChange: (value: string) => void;
  sortBy: string;
  onSortByChange: (value: string) => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  canCreate: boolean;
  onAddClick: () => void;
  totalFiltered: number;
}

export default function InventoryToolbar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  condition,
  onConditionChange,
  availability,
  onAvailabilityChange,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
  onResetFilters,
  hasActiveFilters,
  canCreate,
  onAddClick,
  totalFiltered,
}: InventoryToolbarProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs space-y-3 mb-4">
      {/* Top row: search + action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Search bar with standardized h-9 and rounded-md */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search inventory"
            placeholder="Search by product name, SKU, brand, model..."
            className="pl-9 pr-8 h-9 rounded-md border-slate-200 bg-slate-50 focus-visible:bg-white text-xs font-medium"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right action group: Filters + View Switcher + Add Button */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Condition Select */}
          <Select value={condition} onValueChange={onConditionChange}>
            <SelectTrigger className="h-9 w-[138px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
              <SelectValue placeholder="All Conditions" />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-xl">
              <SelectItem value="ALL" className="text-xs">All Conditions</SelectItem>
              {Object.entries(CONDITION_CONFIG).map(([cond, conf]) => {
                const Icon = conf.icon;
                return (
                  <SelectItem key={cond} value={cond} className="text-xs">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-500" />
                      <span>{cond}</span>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          {/* Availability Select */}
          <Select value={availability} onValueChange={onAvailabilityChange}>
            <SelectTrigger className="h-9 w-[142px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
              <SelectValue placeholder="All Availability" />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-xl">
              <SelectItem value="ALL" className="text-xs">All Availability</SelectItem>
              {Object.entries(AVAILABILITY_CONFIG).map(([avail, conf]) => (
                <SelectItem key={avail} value={avail} className="text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${conf.dotClass}`} />
                    <span>{avail}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort By Select */}
          <Select value={sortBy} onValueChange={onSortByChange}>
            <SelectTrigger className="h-9 w-[150px] rounded-md text-xs font-medium bg-slate-50 border-slate-200">
              <div className="flex items-center gap-1.5 text-slate-700 truncate">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <SelectValue placeholder="Sort by" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-xl">
              <SelectItem value="createdAt:desc" className="text-xs">Newest Added</SelectItem>
              <SelectItem value="createdAt:asc" className="text-xs">Oldest Added</SelectItem>
              <SelectItem value="name:asc" className="text-xs">Name (A-Z)</SelectItem>
              <SelectItem value="name:desc" className="text-xs">Name (Z-A)</SelectItem>
              <SelectItem value="quantity:desc" className="text-xs">Stock (High-Low)</SelectItem>
              <SelectItem value="quantity:asc" className="text-xs">Stock (Low-High)</SelectItem>
              <SelectItem value="purchaseDate:desc" className="text-xs">Recent Purchase</SelectItem>
            </SelectContent>
          </Select>

          {/* View Mode Segmented Switcher */}
          <div className="h-9 flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              onClick={() => onViewModeChange('table')}
              aria-label="Table view"
              aria-pressed={viewMode === 'table'}
              className={cn(
                'h-7.5 w-7.5 flex items-center justify-center rounded-[5px] text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800',
              )}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewModeChange('grid')}
              aria-label="Card grid view"
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'h-7.5 w-7.5 flex items-center justify-center rounded-[5px] text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800',
              )}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          {/* Add Product Button */}
          {canCreate && (
            <Button
              onClick={onAddClick}
              className="h-9 px-3.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Button>
          )}
        </div>
      </div>

      {/* Bottom row: Category Navigation & Product Count */}
      <div className="pt-2.5 border-t border-slate-100">
        {/* Mobile Category Dropdown (sm:hidden) */}
        <div className="sm:hidden flex items-center justify-between gap-2">
          <div className="flex-1 flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium shrink-0">Category:</span>
            <Select value={category} onValueChange={onCategoryChange}>
              <SelectTrigger className="h-8 flex-1 rounded-md text-xs font-medium bg-slate-50 border-slate-200">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border-slate-200 shadow-xl">
                <SelectItem value="ALL" className="text-xs">All Products</SelectItem>
                {INVENTORY_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-7 px-2 rounded-md text-slate-500 hover:text-slate-900 text-xs font-medium gap-1 bg-slate-100 border border-slate-200/60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </Button>
            )}
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {totalFiltered} {totalFiltered === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>

        {/* Desktop Single-Row Category Navigation (hidden sm:flex) */}
        <div className="hidden sm:flex items-center justify-between gap-3 min-w-0">
          {/* Scrollable single row of compact rectangular tabs */}
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
            {/* "All Products" tab */}
            <button
              type="button"
              onClick={() => onCategoryChange('ALL')}
              className={cn(
                'shrink-0 whitespace-nowrap inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                category === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              All Products
            </button>

            {/* Individual Category Tabs */}
            {INVENTORY_CATEGORIES.map((cat) => {
              const conf = CATEGORY_CONFIG[cat];
              const Icon = conf?.icon;
              const isActive = category === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={cn(
                    'shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn(
                        'w-3.5 h-3.5 shrink-0',
                        isActive ? 'text-slate-200' : 'text-slate-400',
                      )}
                    />
                  )}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Right-aligned actions: Reset Filters + Item Count */}
          <div className="shrink-0 flex items-center gap-2 whitespace-nowrap pl-1">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-7 px-2 rounded-md text-slate-500 hover:text-slate-900 text-xs font-medium gap-1 bg-slate-100 hover:bg-slate-200/80 border border-slate-200/60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </Button>
            )}

            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {totalFiltered} {totalFiltered === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
