import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AuthUser } from '../../types';
import * as productionApi from '../../services/production';
import type { ProductionBusinessDoc, ProductionDesignDoc } from '../../services/production';
import { toast } from '../../services/toast';
import type { RowActions } from './ProductionRow';
import { useProductionBusinesses, useProductionDesigns, useProductionDesigners, useProductionFilters, useProductionGroups } from './useProduction';
import type { NewDesignInput } from './CreateDesignDialog';

interface Props { user: AuthUser; canManage: boolean; enabled: boolean; active: boolean; }

export function useProductionPage({ user, canManage, enabled, active }: Props) {
  const navigate = useNavigate();
  const { businesses, setBusinesses, loadingBusinesses } = useProductionBusinesses(enabled);
  const { designers, loadingDesigners } = useProductionDesigners(enabled);
  const f = useProductionFilters(user, businesses.map((b) => b.name));
  const selectedBusiness = businesses.find((b) => b.name === f.business) ?? null;
  const selectedBusinessId = selectedBusiness?.id ?? null;
  const isArchivedView = f.archiveView === 'archived';
  const { designs, setDesigns, loading, savingId, setSavingId, mutate: baseMutate } = useProductionDesigns(enabled && active ? selectedBusinessId : null, f.productionDate, isArchivedView);
  const { businessRows, campaigns, groups } = useProductionGroups(designs, f, selectedBusinessId);
  const [adding, setAdding] = useState(false);
  const [showCreateDesign, setShowCreateDesign] = useState(false);
  const [createDesignCampaign, setCreateDesignCampaign] = useState('');
  const [editingCampaign, setEditingCampaign] = useState<string | null>(null);
  const [editingDesign, setEditingDesign] = useState<ProductionDesignDoc | null>(null);
  const [movingDesign, setMovingDesign] = useState<ProductionDesignDoc | null>(null);
  const [editingDesignBusy, setEditingDesignBusy] = useState(false);
  const [movingDesignBusy, setMovingDesignBusy] = useState(false);
  const [renamingCampaign, setRenamingCampaign] = useState(false);
  const [archivingCampaign, setArchivingCampaign] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | { mode: 'add' } | { mode: 'rename'; business: ProductionBusinessDoc }>(null);
  const [pendingDelete, setPendingDelete] = useState<null | { kind: 'business'; business: ProductionBusinessDoc } | { kind: 'campaign'; businessId: string; campaign: string; count: number } | { kind: 'design'; design: ProductionDesignDoc }>(null);
  const [pendingArchive, setPendingArchive] = useState<null | { kind: 'campaign'; campaign: string; count: number } | { kind: 'design'; design: ProductionDesignDoc }>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteInFlight = useRef(false);
  const editQueues = useRef(new Map<string, Promise<void>>());

  const isBoss = f.lens === 'Boss';
  const writerOk = isBoss || f.lens === 'Writer';
  const designOk = isBoss || f.lens === 'Designer';
  const who = f.lens === 'Writer' ? 'Writer 1' : f.lens === 'Designer' ? 'Designer 1' : user.name || 'Boss';

  const guard = () => {
    if (!canManage) { toast.error('You do not have permission to manage production'); return false; }
    return true;
  };
  const onMutate: RowActions['onMutate'] = (id, fn, message) => {
    if (!guard()) return Promise.resolve();
    if (isArchivedView) { toast.error('Restore this archived campaign before modifying designs'); return Promise.resolve(); }
    const pendingEdit = editQueues.current.get(id);
    return pendingEdit ? pendingEdit.then(() => baseMutate(id, fn, message)).catch(() => undefined) : baseMutate(id, fn, message);
  };
  const onUpdate: RowActions['onUpdate'] = (id, patch) => {
    if (!guard()) return;
    if (isArchivedView) { toast.error('Restore this archived campaign before modifying designs'); return; }
    const previous = editQueues.current.get(id) ?? Promise.resolve();
    const task = previous.catch(() => undefined).then(async () => {
      await productionApi.updateProductionDesign(id, patch);
      setDesigns((prev) => prev.map((row) => row.id === id ? { ...row, ...patch } : row));
    });
    editQueues.current.set(id, task);
    const clear = () => { if (editQueues.current.get(id) === task) editQueues.current.delete(id); };
    void task.then(clear, clear);
    void task.catch(() => { /* toast shown by API layer */ });
  };
  const confirmDelete = async () => {
    if (!pendingDelete || deleteInFlight.current || !guard() || !isBoss) return;
    deleteInFlight.current = true;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'business') {
        const { business } = pendingDelete;
        await productionApi.deleteProductionBusiness(business.id);
        const remaining = businesses.filter((row) => row.id !== business.id);
        setBusinesses((prev) => prev.filter((row) => row.id !== business.id));
        if (f.business === business.name) {
          f.setBusiness(remaining[0]?.name ?? '');
          f.setFCampaign('All'); f.setFStatus('All'); f.setFDesigner('All');
        }
        toast.success('Business deleted');
      } else if (pendingDelete.kind === 'campaign') {
        const { businessId, campaign, count } = pendingDelete;
        await productionApi.deleteProductionCampaign(businessId, campaign);
        setDesigns((prev) => prev.filter((row) => !(row.businessId === businessId && row.campaign === campaign)));
        setBusinesses((prev) => prev.map((b) => (b.id === businessId ? { ...b, designCount: Math.max(0, b.designCount - count) } : b)));
        toast.success('Design row deleted');
      } else {
        const { design } = pendingDelete;
        setSavingId(design.id);
        await productionApi.deleteProductionDesign(design.id);
        setDesigns((prev) => prev.filter((r) => r.id !== design.id));
        setBusinesses((prev) => prev.map((b) => (b.id === design.businessId ? { ...b, designCount: Math.max(0, b.designCount - 1) } : b)));
        toast.success('Design deleted');
      }
      setPendingDelete(null);
    } catch { /* error shown by the API layer; keep the dialog open */ } finally {
      setSavingId(null);
      setDeleting(false);
      deleteInFlight.current = false;
    }
  };
  const handleAdd = async (input: NewDesignInput): Promise<boolean> => {
    if (!guard() || !isBoss || !selectedBusiness) { toast.error('Only the Boss adds ideas'); return false; }
    setAdding(true);
    try {
      const created = await productionApi.createProductionDesign({ businessId: selectedBusiness.id, ...input });
      // Keep the optimistic list in the same order as the API, which sorts
      // production designs by newest `createdAt` first.
      setDesigns((prev) => [created, ...prev]);
      setBusinesses((prev) => prev.map((b) => (b.id === selectedBusiness.id ? { ...b, designCount: b.designCount + 1 } : b)));
      toast.success('Design idea added');
      return true;
    } catch { return false; } finally { setAdding(false); }
  };
  const actionFor = (rowId: string): RowActions => ({
    busy: savingId === rowId, canManage, isBoss, writerOk, designOk, who, onUpdate, onMutate,
    onDelete: (design) => setPendingDelete({ kind: 'design', design }),
    onEdit: (design) => setEditingDesign(design),
    onMove: (design) => setMovingDesign(design),
    onArchive: (design) => {
      if (design.isArchived) {
        void archiveDesign(design, false);
        return;
      }
      setPendingArchive({ kind: 'design', design });
    },
  });
  const saveDesign = async (id: string, patch: Partial<productionApi.CreateProductionDesignInput>): Promise<boolean> => {
    if (!guard()) return false;
    setEditingDesignBusy(true);
    try {
      const updated = await productionApi.updateProductionDesign(id, patch);
      setDesigns((prev) => prev.map((row) => row.id === id ? updated : row));
      toast.success('Design updated');
      return true;
    } catch { return false; } finally { setEditingDesignBusy(false); }
  };
  const moveDesign = async (design: ProductionDesignDoc, businessId: string): Promise<boolean> => {
    if (!guard() || !isBoss || design.businessId === businessId) return false;
    setMovingDesignBusy(true);
    try {
      const moved = await productionApi.moveProductionDesign(design.id, businessId);
      setDesigns((prev) => prev.filter((row) => row.id !== design.id));
      setBusinesses((prev) => prev.map((business) => business.id === design.businessId
        ? { ...business, designCount: Math.max(0, business.designCount - 1) }
        : business.id === businessId ? { ...business, designCount: business.designCount + 1 } : business));
      setMovingDesign(null);
      toast.success(`Moved to ${businesses.find((business) => business.id === moved.businessId)?.name ?? 'business'}`);
      return true;
    } catch { return false; } finally { setMovingDesignBusy(false); }
  };
  const openCreateDesign = (campaign = '') => {
    setCreateDesignCampaign(campaign);
    setShowCreateDesign(true);
  };
  const requestCampaignDelete = (campaign: string, count: number) => {
    if (!selectedBusinessId) return;
    setPendingDelete({ kind: 'campaign', businessId: selectedBusinessId, campaign, count });
  };
  const renameCampaign = async (name: string): Promise<boolean> => {
    if (!editingCampaign || !selectedBusinessId || !guard() || !isBoss) return false;
    setRenamingCampaign(true);
    try {
      await productionApi.renameProductionCampaign(selectedBusinessId, editingCampaign, name);
      setDesigns((prev) => prev.map((row) => row.businessId === selectedBusinessId && row.campaign === editingCampaign ? { ...row, campaign: name } : row));
      if (f.fCampaign === editingCampaign) f.setFCampaign(name);
      toast.success('Design row updated');
      return true;
    } catch { return false; } finally { setRenamingCampaign(false); }
  };
  const archiveCampaign = async (campaign: string, isArchived: boolean): Promise<boolean> => {
    if (!selectedBusinessId || !guard() || !isBoss || archivingCampaign) return false;
    setArchivingCampaign(campaign);
    try {
      const affectedCount = designs.filter((row) => row.businessId === selectedBusinessId && row.campaign === campaign).length;
      await productionApi.archiveProductionCampaign(selectedBusinessId, campaign, isArchived);
      setDesigns((prev) => prev.filter((row) => !(row.businessId === selectedBusinessId && row.campaign === campaign)));
      setBusinesses((prev) => prev.map((b) => (b.id === selectedBusinessId
        ? { ...b, designCount: isArchived ? Math.max(0, b.designCount - affectedCount) : b.designCount + affectedCount }
        : b)));
      if (f.fCampaign === campaign) f.setFCampaign('All');
      toast.success(isArchived ? `Archived "${campaign}"` : `Restored "${campaign}"`);
      return true;
    } catch { return false; } finally { setArchivingCampaign(null); }
  };
  const archiveDesign = async (design: ProductionDesignDoc, isArchived: boolean): Promise<boolean> => {
    if (!guard() || !isBoss || savingId === design.id) return false;
    setSavingId(design.id);
    try {
      await productionApi.archiveProductionDesign(design.id, isArchived);
      const remainingInCampaign = designs.filter(
        (row) => row.businessId === design.businessId && row.campaign === design.campaign && row.id !== design.id,
      ).length;
      setDesigns((prev) => prev.filter((row) => row.id !== design.id));
      setBusinesses((prev) => prev.map((b) => (b.id === design.businessId
        ? { ...b, designCount: isArchived ? Math.max(0, b.designCount - 1) : b.designCount + 1 }
        : b)));
      if (f.fCampaign === design.campaign && remainingInCampaign === 0) f.setFCampaign('All');
      toast.success(isArchived ? 'Design archived' : 'Design restored');
      return true;
    } catch { return false; } finally { setSavingId(null); }
  };
  const requestCampaignArchive = (campaign: string, nextArchived: boolean) => {
    if (!nextArchived) {
      void archiveCampaign(campaign, false);
      return;
    }
    if (!selectedBusinessId) return;
    const count = designs.filter((row) => row.businessId === selectedBusinessId && row.campaign === campaign).length;
    setPendingArchive({ kind: 'campaign', campaign, count });
  };
  const confirmArchive = async () => {
    if (!pendingArchive) return;
    const ok = pendingArchive.kind === 'campaign'
      ? await archiveCampaign(pendingArchive.campaign, true)
      : await archiveDesign(pendingArchive.design, true);
    if (ok) setPendingArchive(null);
  };
  const archiveBusy = Boolean(archivingCampaign) || (pendingArchive?.kind === 'design' && savingId === pendingArchive.design.id);
  const selectBusiness = (name: string) => {
    f.setBusiness(name);
    f.setFCampaign('All'); f.setFStatus('All'); f.setFDesigner('All');
    navigate(`/production?tab=${encodeURIComponent(name)}`);
  };
  return { f, isArchivedView, businesses, setBusinesses, loadingBusinesses, designers, loadingDesigners, businessRows, campaigns, groups, designs, setDesigns, loading, adding, showCreateDesign, setShowCreateDesign, createDesignCampaign, openCreateDesign, editingCampaign, setEditingCampaign, renamingCampaign, renameCampaign, archivingCampaign, archiveCampaign, pendingArchive, setPendingArchive, archiveBusy, confirmArchive, requestCampaignArchive, editingDesign, setEditingDesign, editingDesignBusy, saveDesign, movingDesign, setMovingDesign, movingDesignBusy, moveDesign, dialog, setDialog, pendingDelete, setPendingDelete, deleting, confirmDelete, isBoss, actionFor, handleAdd, requestCampaignDelete, selectBusiness };
}

export type ProductionPage = ReturnType<typeof useProductionPage>;
