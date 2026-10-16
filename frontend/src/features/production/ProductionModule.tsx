import ProductionHeader from './ProductionHeader';
import ProductionBoard from './ProductionBoard';
import { useProductionContext } from './ProductionContext';
import { createPortal } from 'react-dom';
import CreateDesignDialog from './CreateDesignDialog';
import CreateProductionTaskDialog from './CreateProductionTaskDialog';

interface Props { canManage: boolean; }

export default function ProductionModule({ canManage }: Props) {
  const { f, businesses, loadingBusinesses, businessRows, campaigns, groups, loading, adding, isBoss, actionFor, handleAdd, showCreateDesign, setShowCreateDesign, designers, taskTarget, setTaskTarget, addingTask, handleAddTask } = useProductionContext();

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        {f.business ? (
            <ProductionHeader f={f} campaigns={campaigns} designers={designers} businessCount={businessRows.length} canManage={canManage} isBoss={isBoss} adding={adding} onAdd={() => setShowCreateDesign(true)} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs font-semibold text-slate-500">Select a business in the sidebar to view its production flow.</div>
        )}
        {f.business ? (
            <ProductionBoard loading={loading} business={f.business} groups={groups} businessCount={businessRows.length} designers={designers} actionFor={actionFor} />
        ) : (
          !loadingBusinesses && businesses.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center text-xs font-semibold text-slate-400">Select a business in the sidebar to view its production flow.</div>
          )
        )}
      </div>
      {showCreateDesign && createPortal(
        <CreateDesignDialog campaigns={campaigns} designers={designers} initialCampaign={f.fCampaign !== 'All' ? f.fCampaign : campaigns[0] ?? ''} busy={adding} onClose={() => setShowCreateDesign(false)} onConfirm={handleAdd} />,
        document.body,
      )}
      {taskTarget && createPortal(
        <CreateProductionTaskDialog design={taskTarget} designers={designers} busy={addingTask} onClose={() => setTaskTarget(null)} onConfirm={handleAddTask} />,
        document.body,
      )}
    </div>
  );
}
