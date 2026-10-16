import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AuthUser } from '../../types';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import { useProductionPage, type ProductionPage } from './useProductionPage';

const ProductionContext = createContext<ProductionPage | null>(null);

export function ProductionProvider({ user, canManage, enabled, active, children }: {
  user: AuthUser;
  canManage: boolean;
  enabled: boolean;
  active: boolean;
  children: ReactNode;
}) {
  const page = useProductionPage({ user, canManage, enabled, active });
  const pending = page.pendingDelete;
  const title = pending?.kind === 'business' ? `Delete ${pending.business.name}?` : pending?.kind === 'campaign' ? `Delete ${pending.campaign}?` : 'Delete design?';
  const description = pending?.kind === 'business'
    ? 'Only empty businesses can be deleted. This action cannot be undone.'
    : pending?.kind === 'campaign'
    ? `This will permanently delete ${pending.count} design${pending.count === 1 ? '' : 's'} in the “${pending.campaign}” row. This action cannot be undone.`
    : `This design${pending?.kind === 'design' && pending.design.brief ? `, “${pending.design.brief.slice(0, 80)}”,` : ''} will be removed from production. This action cannot be undone.`;

  return (
    <ProductionContext.Provider value={page}>
      {children}
      {pending && createPortal(
        <ConfirmDeleteDialog title={title} description={description} busy={page.deleting} onClose={() => page.setPendingDelete(null)} onConfirm={page.confirmDelete} />,
        document.body,
      )}
    </ProductionContext.Provider>
  );
}

export function useProductionContext() {
  const page = useContext(ProductionContext);
  if (!page) throw new Error('ProductionProvider is missing');
  return page;
}
