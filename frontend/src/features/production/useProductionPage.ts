import { useRef, useState } from 'react';
import type { AuthUser } from '../../types';
import * as productionApi from '../../services/production';
import type { ProductionBusinessDoc, ProductionDesignDoc } from '../../services/production';
import { toast } from '../../services/toast';
import type { RowActions } from './ProductionRow';
import { useProductionBusinesses, useProductionDesigns, useProductionDesigners, useProductionFilters, useProductionGroups } from './useProduction';
import type { NewDesignInput } from './CreateDesignDialog';
import type { CreateTaskInput } from '../../services/task';
import * as taskApi from '../../services/task';

interface Props { user: AuthUser; canManage: boolean; canCreateTasks: boolean; enabled: boolean; active: boolean; }

export function useProductionPage({ user, canManage, canCreateTasks, enabled, active }: Props) {
  const { businesses, setBusinesses, loadingBusinesses } = useProductionBusinesses(enabled);
  const { designers, loadingDesigners } = useProductionDesigners(enabled);
  const f = useProductionFilters(user, businesses.map((b) => b.name));
  const selectedBusiness = businesses.find((b) => b.name === f.business) ?? null;
  const selectedBusinessId = selectedBusiness?.id ?? null;
  const { designs, setDesigns, loading, savingId, setSavingId, mutate: baseMutate } = useProductionDesigns(enabled && active ? selectedBusinessId : null);
  const { businessRows, campaigns, groups } = useProductionGroups(designs, f, selectedBusinessId);
  const [adding, setAdding] = useState(false);
  const [showCreateDesign, setShowCreateDesign] = useState(false);
  const [taskTarget, setTaskTarget] = useState<ProductionDesignDoc | null>(null);
  const [addingTask, setAddingTask] = useState(false);
  const [dialog, setDialog] = useState<null | { mode: 'add' } | { mode: 'rename'; business: ProductionBusinessDoc }>(null);
  const [pendingDelete, setPendingDelete] = useState<null | { kind: 'business'; business: ProductionBusinessDoc } | { kind: 'design'; design: ProductionDesignDoc }>(null);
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
    const pendingEdit = editQueues.current.get(id);
    return pendingEdit ? pendingEdit.then(() => baseMutate(id, fn, message)).catch(() => undefined) : baseMutate(id, fn, message);
  };
  const onUpdate: RowActions['onUpdate'] = (id, patch) => {
    if (!guard()) return;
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
      setDesigns((prev) => [...prev, created]);
      setBusinesses((prev) => prev.map((b) => (b.id === selectedBusiness.id ? { ...b, designCount: b.designCount + 1 } : b)));
      toast.success('Design idea added');
      return true;
    } catch { return false; } finally { setAdding(false); }
  };
  const handleAddTask = async (input: Omit<CreateTaskInput, 'assignedByName'>): Promise<boolean> => {
    if (!canCreateTasks || !taskTarget) {
      toast.error('You do not have permission to create tasks');
      return false;
    }
    setAddingTask(true);
    try {
      await taskApi.createTask({ ...input, assignedByName: user.name });
      toast.success('Task added');
      return true;
    } catch { return false; } finally { setAddingTask(false); }
  };
  const actionFor = (rowId: string): RowActions => ({
    busy: savingId === rowId, canManage, isBoss, writerOk, designOk, who, onUpdate, onMutate,
    onDelete: (design) => setPendingDelete({ kind: 'design', design }),
    canCreateTask: canCreateTasks,
    onAddTask: setTaskTarget,
  });
  const selectBusiness = (name: string) => {
    f.setBusiness(name);
    f.setFCampaign('All'); f.setFStatus('All'); f.setFDesigner('All');
  };
  return { f, businesses, setBusinesses, loadingBusinesses, designers, loadingDesigners, businessRows, campaigns, groups, designs, setDesigns, loading, adding, showCreateDesign, setShowCreateDesign, taskTarget, setTaskTarget, addingTask, dialog, setDialog, pendingDelete, setPendingDelete, deleting, confirmDelete, isBoss, actionFor, handleAdd, handleAddTask, selectBusiness };
}

export type ProductionPage = ReturnType<typeof useProductionPage>;
