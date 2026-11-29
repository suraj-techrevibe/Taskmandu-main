import ProductionHeader from './ProductionHeader';
import ProductionBoard from './ProductionBoard';
import { useProductionContext } from './ProductionContext';
import { createPortal } from 'react-dom';
import CreateDesignDialog from './CreateDesignDialog';
import EditCampaignDialog from './EditCampaignDialog';
import EditDesignDialog from './EditDesignDialog';
import MoveDesignDialog from './MoveDesignDialog';

interface Props { canManage: boolean; }

export default function ProductionModule({ canManage }: Props) {
  const { f, isArchivedView, businesses, loadingBusinesses, businessRows, campaigns, groups, loading, adding, isBoss, actionFor, handleAdd, showCreateDesign, setShowCreateDesign, createDesignCampaign, openCreateDesign, designers, requestCampaignDelete, editingCampaign, setEditingCampaign, renamingCampaign, renameCampaign, archivingCampaign, archiveCampaign, editingDesign, setEditingDesign, editingDesignBusy, saveDesign, movingDesign, setMovingDesign, movingDesignBusy, moveDesign } = useProductionContext();

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        {f.business ? (
            <ProductionHeader f={f} campaigns={campaigns} designers={designers} businessCount={businessRows.length} canManage={canManage} isBoss={isBoss} adding={adding} onAdd={() => openCreateDesign()} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs font-semibold text-slate-500">Select a business in the sidebar to view its production flow.</div>
        )}
        {f.business ? (
            <ProductionBoard loading={loading} business={f.business} groups={groups} businessCount={businessRows.length} productionDate={f.productionDate} designers={designers} actionFor={actionFor} onAddIdea={openCreateDesign} onDeleteCampaign={requestCampaignDelete} canDeleteCampaign={canManage && isBoss} onEditCampaign={setEditingCampaign} canEditCampaign={canManage && isBoss} onArchiveCampaign={(campaign, nextArchived) => void archiveCampaign(campaign, nextArchived)} canArchiveCampaign={canManage && isBoss} archivingCampaign={archivingCampaign} isArchivedView={isArchivedView} />
        ) : (
          !loadingBusinesses && businesses.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center text-xs font-semibold text-slate-400">Select a business in the sidebar to view its production flow.</div>
          )
        )}
      </div>
      {showCreateDesign && createPortal(
        <CreateDesignDialog campaigns={campaigns} designers={designers} initialCampaign={createDesignCampaign || (f.fCampaign !== 'All' ? f.fCampaign : '')} busy={adding} onClose={() => setShowCreateDesign(false)} onConfirm={handleAdd} />,
        document.body,
      )}
      {editingCampaign && createPortal(
        <EditCampaignDialog campaign={editingCampaign} busy={renamingCampaign} onClose={() => setEditingCampaign(null)} onConfirm={renameCampaign} />,
        document.body,
      )}
      {editingDesign && createPortal(
        <EditDesignDialog design={editingDesign} designers={designers} busy={editingDesignBusy} onClose={() => setEditingDesign(null)} onConfirm={(patch) => saveDesign(editingDesign.id, patch)} />,
        document.body,
      )}
      {movingDesign && createPortal(
        <MoveDesignDialog design={movingDesign} businesses={businesses} busy={movingDesignBusy} onClose={() => setMovingDesign(null)} onConfirm={(businessId) => moveDesign(movingDesign, businessId)} />,
        document.body,
      )}
    </div>
  );
}
