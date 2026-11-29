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

  const archiveTarget = page.pendingArchive;
  const archiveTitle = archiveTarget?.kind === 'campaign'
    ? `Archive ${archiveTarget.campaign}?`
    : 'Archive design?';
  const archiveDescription = archiveTarget?.kind === 'campaign'
    ? `This will move ${archiveTarget.count} design${archiveTarget.count === 1 ? '' : 's'} in “${archiveTarget.campaign}” to the Archived view. You can restore them anytime.`
    : `This design${archiveTarget?.kind === 'design' && archiveTarget.design.brief ? `, “${archiveTarget.design.brief.slice(0, 80)}”,` : ''} will be moved to the Archived view. You can restore it anytime.`;

  return (
    <ProductionContext.Provider value={page}>
      {children}
      {pending && createPortal(
        <ConfirmDeleteDialog title={title} description={description} busy={page.deleting} onClose={() => page.setPendingDelete(null)} onConfirm={page.confirmDelete} />,
        document.body,
      )}
      {archiveTarget && createPortal(
        <ConfirmDeleteDialog title={archiveTitle} description={archiveDescription} busy={page.archiveBusy} confirmLabel="Archive" tone="amber" onClose={() => page.setPendingArchive(null)} onConfirm={page.confirmArchive} />,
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
