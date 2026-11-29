import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { AuthUser } from '../../types';
import * as productionApi from '../../services/production';
import type { ProductionBusinessDoc, ProductionDesignDoc, ProductionLens, ProductionDesignerOption } from '../../services/production';
import { toast } from '../../services/toast';

export function useProductionBusinesses(enabled = true) {
  const [businesses, setBusinesses] = useState<ProductionBusinessDoc[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(true);

  useEffect(() => {
    if (!enabled) { setBusinesses([]); setLoadingBusinesses(false); return; }
    let cancelled = false;
    setLoadingBusinesses(true);
    productionApi.listProductionBusinesses().then((rows) => {
      if (!cancelled) setBusinesses(rows);
    }).catch(() => {
      if (!cancelled) toast.error('Could not load businesses');
    }).finally(() => {
      if (!cancelled) setLoadingBusinesses(false);
    });
    return () => { cancelled = true; };
  }, [enabled]);

  return { businesses, setBusinesses, loadingBusinesses };
}

export function useProductionDesigners(enabled = true) {
  const [designers, setDesigners] = useState<ProductionDesignerOption[]>([]);
  const [loadingDesigners, setLoadingDesigners] = useState(true);
  useEffect(() => {
    if (!enabled) { setDesigners([]); setLoadingDesigners(false); return; }
    let cancelled = false;
    setLoadingDesigners(true);
    productionApi.listProductionDesigners().then((rows) => { if (!cancelled) setDesigners(rows); })
      .catch(() => { if (!cancelled) toast.error('Could not load designer users'); })
      .finally(() => { if (!cancelled) setLoadingDesigners(false); });
    return () => { cancelled = true; };
  }, [enabled]);
  return { designers, loadingDesigners };
}

export function useProductionDesigns(businessId: string | null, productionDate = '', archived = false) {
  const [designs, setDesigns] = useState<ProductionDesignDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) { setDesigns([]); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    productionApi.listProductionDesigns({ businessId, productionDate: productionDate || undefined, archived, limit: 100 }).then((rows) => {
      if (!cancelled) setDesigns(rows);
    }).catch(() => {
      if (!cancelled) toast.error('Could not load production designs');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [businessId, productionDate, archived]);

  const mutate = async (id: string, fn: () => Promise<ProductionDesignDoc>, message?: string) => {
    setSavingId(id);
    try {
      const updated = await fn();
      setDesigns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (message) toast.success(message);
    } catch { /* toast shown by http layer */ } finally { setSavingId(null); }
  };

  return { designs, setDesigns, loading, savingId, setSavingId, mutate };
}

export interface ProductionFilters {
  business: string;
  setBusiness: (b: string) => void;
  lens: ProductionLens;
  setLens: (l: ProductionLens) => void;
  fCampaign: string;
  setFCampaign: (v: string) => void;
  fStatus: string;
  setFStatus: (v: string) => void;
  fDesigner: string;
  setFDesigner: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  productionDate: string;
  setProductionDate: (v: string) => void;
  archiveView: 'active' | 'archived';
  setArchiveView: (v: 'active' | 'archived') => void;
  user: AuthUser;
}

export function useProductionFilters(user: AuthUser, businessNames: string[]) {
  const location = useLocation();
  const [business, setBusiness] = useState('');
  const [lens, setLens] = useState<ProductionLens>('Boss');
  const [fCampaign, setFCampaign] = useState('All');
  const [fStatus, setFStatus] = useState('All');
  const [fDesigner, setFDesigner] = useState('All');
  const [search, setSearch] = useState('');
  const [productionDate, setProductionDate] = useState('');
  const [archiveView, setArchiveView] = useState<'active' | 'archived'>('active');
  const queryBusiness = location.pathname === '/production'
    ? new URLSearchParams(location.search).get('tab')
    : null;

  useEffect(() => {
    if (businessNames.length === 0 && business) setBusiness('');
    if (businessNames.length === 0) return;
    const restoredBusiness = queryBusiness && businessNames.includes(queryBusiness)
      ? queryBusiness
      : businessNames.includes(business)
        ? business
        : businessNames[0];
    if (business !== restoredBusiness) setBusiness(restoredBusiness);
  }, [business, businessNames, queryBusiness]);
  return { business, setBusiness, lens, setLens, fCampaign, setFCampaign, fStatus, setFStatus, fDesigner, setFDesigner, search, setSearch, productionDate, setProductionDate, archiveView, setArchiveView, user };
}

export function useProductionGroups(designs: ProductionDesignDoc[], f: Pick<ProductionFilters, 'business' | 'fCampaign' | 'fStatus' | 'fDesigner' | 'search'>, businessId: string | null) {
  const businessRows = useMemo(() => designs.filter((r) => r.businessId === businessId), [designs, businessId]);
  const campaigns = useMemo(() => {
    const list: string[] = [];
    businessRows.forEach((r) => { if (!list.includes(r.campaign)) list.push(r.campaign); });
    return list;
  }, [businessRows]);
  const groups = useMemo(() => {
    const filtering = f.fCampaign !== 'All' || f.fStatus !== 'All' || f.fDesigner !== 'All' || f.search.trim() !== '';
    const q = f.search.trim().toLowerCase();
    const out: { campaign: string; all: ProductionDesignDoc[]; shown: ProductionDesignDoc[]; done: number; parts: string }[] = [];
    campaigns.forEach((campaign) => {
      const all = businessRows.filter((r) => r.campaign === campaign);
      const shown = all.filter((r) => {
        if (f.fCampaign !== 'All' && campaign !== f.fCampaign) return false;
        if (f.fStatus !== 'All' && r.status !== f.fStatus) return false;
        if (f.fDesigner !== 'All' && r.designer !== f.fDesigner) return false;
        if (q && !`${r.brief} ${r.contentTitle} ${r.contentBody} ${r.feedback}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (filtering && shown.length === 0) return;
      const done = all.filter((r) => r.status === 'Approved' || r.status === 'Final uploaded').length;
      const bits = [`${done} of ${all.length} done`];
      const nn = (s: string) => all.filter((r) => r.status === s).length;
      if (nn('In review')) bits.push(`${nn('In review')} in review`);
      if (nn('Changes requested')) bits.push(`${nn('Changes requested')} changes requested`);
      if (nn('Content ready')) bits.push(`${nn('Content ready')} content ready`);
      if (nn('Idea')) bits.push(`${nn('Idea')} idea`);
      out.push({ campaign, all, shown, done, parts: bits.join(' · ') });
    });
    return out;
  }, [businessRows, campaigns, f.business, f.fCampaign, f.fDesigner, f.fStatus, f.search]);
  return { businessRows, campaigns, groups };
}
