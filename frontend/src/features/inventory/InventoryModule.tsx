import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BellRing,
  Boxes,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import type {
  InventoryItem,
  InventoryStats as StatsType,
  SubscriptionStats,
} from '../../types';
import {
  adjustStock,
  createInventoryItem,
  deleteInventoryItem,
  getInventory,
  getInventoryStats,
  getSubscriptionStats,
  updateInventoryItem,
} from '../../services/inventory';
import { toast } from '../../services/toast';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';

import InventoryStats from './components/InventoryStats';
import InventoryToolbar from './components/InventoryToolbar';
import InventoryTable from './components/InventoryTable';
import InventoryCardGrid from './components/InventoryCardGrid';
import InventoryItemModal from './components/InventoryItemModal';
import InventoryDetailSheet from './components/InventoryDetailSheet';
import StockAdjustDialog from './components/StockAdjustDialog';
import InventoryDeleteDialog from './components/InventoryDeleteDialog';
import SubscriptionSection from './components/SubscriptionSection';
import { cn } from '@/src/lib/utils';

interface InventoryModuleProps {
  effectivePermissions?: string[];
}

export default function InventoryModule({
  effectivePermissions = [],
}: InventoryModuleProps) {
  // RBAC Permission checks
  const canCreate = effectivePermissions.includes('inventory:create');
  const canUpdate = effectivePermissions.includes('inventory:update');
  const canDelete = effectivePermissions.includes('inventory:delete');

  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection: 'assets' | 'subscriptions' =
    searchParams.get('tab') === 'subscriptions' ? 'subscriptions' : 'assets';
  const [subscriptionAlertFilter, setSubscriptionAlertFilter] = useState<
    'ALL' | 'DUE_SOON' | 'EXPIRED' | 'ATTENTION'
  >('ALL');

  const setActiveSection = (section: 'assets' | 'subscriptions', resetAlert = false) => {
    const next = new URLSearchParams(searchParams);
    if (section === 'subscriptions') {
      next.set('tab', 'subscriptions');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
    if (resetAlert) setSubscriptionAlertFilter('ALL');
  };

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<string>('ALL');
  const [condition, setCondition] = useState<string>('ALL');
  const [availability, setAvailability] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('createdAt:desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Active KPI filter tracking
  const [activeKpiFilter, setActiveKpiFilter] = useState<{
    type: 'availability' | 'condition';
    value: string;
  } | null>(null);

  // Data states
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stats, setStats] = useState<StatsType | null>(null);
  const [subscriptionStats, setSubscriptionStats] = useState<SubscriptionStats | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [subStatsLoading, setSubStatsLoading] = useState(true);

  // Modals & Sheets
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [selectedItemForEdit, setSelectedItemForEdit] = useState<InventoryItem | null>(null);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<InventoryItem | null>(null);
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<InventoryItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedItemForDelete, setSelectedItemForDelete] = useState<InventoryItem | null>(null);

  // Search debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Inventory Stats
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getInventoryStats();
      setStats(data);
    } catch {
      // Graceful fallback
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchSubscriptionStats = useCallback(async () => {
    setSubStatsLoading(true);
    try {
      const data = await getSubscriptionStats();
      setSubscriptionStats(data);
    } catch {
      // Graceful fallback
    } finally {
      setSubStatsLoading(false);
    }
  }, []);

  // Fetch Inventory Items
  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const [field, order] = sortBy.split(':') as [string, 'asc' | 'desc'];
      const data = await getInventory({
        search: debouncedSearch.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        condition: condition !== 'ALL' ? condition : undefined,
        availability: availability !== 'ALL' ? availability : undefined,
        sortBy: field || 'createdAt',
        sortOrder: order || 'desc',
        page,
        limit,
      });

      setItems(data.items);
      setTotalPages(data.pagination.totalPages);
      setTotalItems(data.pagination.totalItems);
    } catch {
      toast.error('Failed to load electronic inventory records');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, condition, availability, sortBy, page, limit]);

  useEffect(() => {
    fetchStats();
    fetchSubscriptionStats();
  }, [fetchStats, fetchSubscriptionStats]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Handle KPI card click
  const handleKpiCardClick = (filter: { type: 'availability' | 'condition'; value: string } | null) => {
    setActiveKpiFilter(filter);
    setPage(1);
    if (!filter) {
      setAvailability('ALL');
      setCondition('ALL');
      return;
    }

    if (filter.type === 'availability') {
      setAvailability(filter.value);
      setCondition('ALL');
    } else if (filter.type === 'condition') {
      setCondition(filter.value);
      setAvailability('ALL');
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('ALL');
    setCondition('ALL');
    setAvailability('ALL');
    setActiveKpiFilter(null);
    setSortBy('createdAt:desc');
    setPage(1);
    fetchItems();
  };

  const hasActiveFilters = Boolean(
    search ||
      category !== 'ALL' ||
      condition !== 'ALL' ||
      availability !== 'ALL' ||
      activeKpiFilter,
  );

  // CRUD Handlers
  const handleAddClick = () => {
    setSelectedItemForEdit(null);
    setItemModalOpen(true);
  };

  const handleEditClick = (item: InventoryItem) => {
    setSelectedItemForEdit(item);
    setItemModalOpen(true);
  };

  const handleViewClick = (item: InventoryItem) => {
    setSelectedItemForDetail(item);
    setDetailSheetOpen(true);
  };

  const handleAdjustClick = (item: InventoryItem) => {
    setSelectedItemForAdjust(item);
    setAdjustDialogOpen(true);
  };

  const handleDeleteClick = (item: InventoryItem) => {
    setSelectedItemForDelete(item);
    setDeleteDialogOpen(true);
  };

  const handleSaveItem = async (data: Partial<InventoryItem>) => {
    if (selectedItemForEdit) {
      await updateInventoryItem(selectedItemForEdit.id, data);
      toast.success(`Updated ${data.name || selectedItemForEdit.name}`);
    } else {
      await createInventoryItem(data);
      toast.success(`Created product ${data.name}`);
    }
    await Promise.all([fetchItems(), fetchStats()]);
  };

  const handleConfirmAdjustStock = async (
    id: string,
    payload: { delta?: number; quantity?: number; notes?: string },
  ) => {
    await adjustStock(id, payload);
    toast.success('Stock adjusted successfully');
    await Promise.all([fetchItems(), fetchStats()]);
    // Also update detail sheet if viewing that item
    if (selectedItemForDetail?.id === id) {
      setSelectedItemForDetail((prev) =>
        prev
          ? {
              ...prev,
              quantity:
                payload.quantity !== undefined
                  ? payload.quantity
                  : Math.max(0, prev.quantity + (payload.delta ?? 0)),
            }
          : null,
      );
    }
  };

  const handleConfirmDelete = async (id: string) => {
    await deleteInventoryItem(id);
    toast.success('Product deleted from inventory');
    await Promise.all([fetchItems(), fetchStats()]);
  };

  return (
    <div className="space-y-5">
      {/* Modern Page Header with Breadcrumbs & Rounded Badges */}
      <div className="flex flex-col gap-4 pb-4 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Operations</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-600">Hardware Assets &amp; Subscriptions</span>
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Inventory Management
            </h1>
            <Badge
              variant="outline"
              className="bg-teal-50 text-teal-800 border-teal-200 text-xs font-bold rounded-sm px-2 py-0.5 shadow-2xs"
            >
              Assets &amp; Subscriptions
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Track physical hardware stock alongside software plans, vendors, billing costs, and renewal alerts.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveSection('assets')}
              aria-pressed={activeSection === 'assets'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                activeSection === 'assets'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Physical Assets</span>
              {stats && (
                <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600 tabular-nums">
                  {stats.totalProducts}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('subscriptions', true)}
              aria-pressed={activeSection === 'subscriptions'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                activeSection === 'subscriptions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Subscriptions</span>
              {subscriptionStats && (
                <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600 tabular-nums">
                  {subscriptionStats.totalSubscriptions}
                </span>
              )}
              {subscriptionStats && subscriptionStats.attentionCount > 0 && (
                <span
                  title={`${subscriptionStats.attentionCount} renewal/expiry alerts`}
                  className="inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums"
                >
                  {subscriptionStats.attentionCount}
                </span>
              )}
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchStats();
              fetchItems();
              fetchSubscriptionStats();
            }}
            className="rounded-md border-slate-200 text-slate-700 h-9 px-3.5 text-xs font-bold flex items-center gap-1.5 shadow-2xs hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {activeSection === 'assets' &&
        subscriptionStats &&
        subscriptionStats.attentionCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg border border-amber-200 bg-amber-50/80 text-xs text-amber-950">
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate">
                <strong>{subscriptionStats.attentionCount}</strong> software{' '}
                {subscriptionStats.attentionCount === 1 ? 'subscription requires' : 'subscriptions require'}{' '}
                renewal or expiry attention.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubscriptionAlertFilter('ATTENTION');
                setActiveSection('subscriptions');
              }}
              className="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/70 transition-colors cursor-pointer"
            >
              Review Renewals
            </button>
          </div>
        )}

      {activeSection === 'subscriptions' ? (
        <SubscriptionSection
          stats={subscriptionStats}
          statsLoading={subStatsLoading}
          onRefreshStats={fetchSubscriptionStats}
          canCreate={canCreate}
          canUpdate={canUpdate}
          canDelete={canDelete}
          initialAlertFilter={subscriptionAlertFilter}
        />
      ) : (
        <>

      {/* Interactive Inventory Dashboard Statistics */}
      <InventoryStats
        stats={stats}
        loading={statsLoading}
        activeFilter={activeKpiFilter}
        onFilterClick={handleKpiCardClick}
        onShowAll={handleResetFilters}
      />

      {/* Main Listing Section */}
      <div className="space-y-4">
        {/* Filter and Search Toolbar */}
        <InventoryToolbar
          search={search}
          onSearchChange={setSearch}
          category={category}
          onCategoryChange={(val) => {
            setCategory(val);
            setPage(1);
          }}
          condition={condition}
          onConditionChange={(val) => {
            setCondition(val);
            setActiveKpiFilter(null);
            setPage(1);
          }}
          availability={availability}
          onAvailabilityChange={(val) => {
            setAvailability(val);
            setActiveKpiFilter(null);
            setPage(1);
          }}
          sortBy={sortBy}
          onSortByChange={(val) => {
            setSortBy(val);
            setPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
          canCreate={canCreate}
          onAddClick={handleAddClick}
          totalFiltered={totalItems}
        />

        {/* Dual View: Table or Card Grid */}
        {viewMode === 'table' ? (
          <InventoryTable
            items={items}
            loading={loading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onView={handleViewClick}
            onEdit={handleEditClick}
            onAdjustStock={handleAdjustClick}
            onDelete={handleDeleteClick}
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            onResetFilters={handleResetFilters}
          />
        ) : (
          <InventoryCardGrid
            items={items}
            loading={loading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onView={handleViewClick}
            onEdit={handleEditClick}
            onAdjustStock={handleAdjustClick}
            onDelete={handleDeleteClick}
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            onResetFilters={handleResetFilters}
          />
        )}
      </div>

      {/* Modal Dialog: Add / Edit Product */}
      <InventoryItemModal
        open={itemModalOpen}
        onOpenChange={setItemModalOpen}
        item={selectedItemForEdit}
        onSave={handleSaveItem}
      />

      {/* Slide-over Sheet: Deep Product Inspection */}
      <InventoryDetailSheet
        item={selectedItemForDetail}
        open={detailSheetOpen}
        onOpenChange={setDetailSheetOpen}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onEdit={handleEditClick}
        onAdjustStock={handleAdjustClick}
        onDelete={handleDeleteClick}
      />

      {/* Dialog: Quick Stock Adjustment */}
      <StockAdjustDialog
        item={selectedItemForAdjust}
        open={adjustDialogOpen}
        onOpenChange={setAdjustDialogOpen}
        onConfirm={handleConfirmAdjustStock}
      />

      {/* Dialog: Delete Product Confirmation */}
      <InventoryDeleteDialog
        item={selectedItemForDelete}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
      />
        </>
      )}
    </div>
  );
}
