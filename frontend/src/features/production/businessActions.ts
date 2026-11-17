import * as productionApi from '../../services/production';
import { toast } from '../../services/toast';
import type { ProductionPage } from './useProductionPage';

export async function confirmBusinessDialog(p: ProductionPage, name: string) {
  const { dialog, setDialog, f } = p;
  if (!name || !dialog) return;
  if (dialog.mode === 'add') {
    const created = await productionApi.createProductionBusiness(name);
    p.setBusinesses((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    p.selectBusiness(created.name);
    setDialog(null);
    toast.success(`Business "${created.name}" added`);
  } else {
    const before = dialog.business.name;
    const updated = await productionApi.renameProductionBusiness(dialog.business.id, name);
    p.setBusinesses((prev) => prev.map((business) => business.id === updated.id ? { ...business, name: updated.name } : business).sort((a, b) => a.name.localeCompare(b.name)));
    if (f.business === before) p.selectBusiness(updated.name);
    setDialog(null);
    toast.success('Business renamed');
  }
}

