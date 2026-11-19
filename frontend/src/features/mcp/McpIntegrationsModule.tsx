import { useEffect, useState } from 'react';
import { Copy, KeyRound, Loader2, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { createMcpAccessKey, listMcpAccessKeys, revokeMcpAccessKey, type McpAccessKey } from '../../services/access';
import { toast } from '../../services/toast';
import { confirmDialog } from '../../services/confirm';
import { API_BASE_URL } from '../../services/http';

export default function McpIntegrationsModule() {
  const [keys, setKeys] = useState<McpAccessKey[]>([]);
  const [name, setName] = useState('Claude / ChatGPT');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const refresh = () => void listMcpAccessKeys().then(setKeys).catch(() => undefined).finally(() => setLoading(false));
  useEffect(() => { refresh(); }, []);

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const created = await createMcpAccessKey(name.trim());
      setNewKey(created.key);
      toast.success('MCP access key created. Copy it now; it will not be shown again.');
      refresh();
    } finally { setCreating(false); }
  };

  const copy = async (value: string) => { await navigator.clipboard.writeText(value); toast.success('Copied to clipboard'); };

  const revoke = async (key: McpAccessKey) => {
    const confirmed = await confirmDialog({
      title: `Revoke "${key.name}"?`,
      description: 'Connected Claude/ChatGPT clients will stop working immediately. This action cannot be undone.',
      confirmLabel: 'Revoke key',
      tone: 'danger',
    });
    if (!confirmed) return;

    try {
      await revokeMcpAccessKey(key._id);
      toast.success('MCP access key revoked');
      refresh();
    } catch {
      // Global error toast handles messaging
    }
  };

  return <div className="space-y-6 animate-fadeIn">
    <div><h3 className="text-base font-black text-slate-900 tracking-tight">MCP Integrations</h3><p className="text-[11px] text-slate-400 font-bold mt-0.5">Connect Claude or ChatGPT to Taskmandu through the in-process MCP endpoint.</p></div>
    <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3"><p className="text-xs font-black uppercase tracking-wider text-teal-300">Connection instructions</p><p className="text-[11px] text-slate-300">In your MCP client, add a remote HTTP server with this endpoint and send the generated key as a Bearer token.</p><div className="flex items-center gap-2"><code className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-[11px] break-all">{API_BASE_URL}/mcp</code><button onClick={() => void copy(`${API_BASE_URL}/mcp`)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20" title="Copy endpoint"><Copy className="w-4 h-4" /></button></div><p className="text-[10px] text-slate-400">Available tools: list_tasks, create_task, create_subtask. Task writes always require a confirmation response round trip.</p></div>
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex gap-3 items-start"><div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center"><ShieldCheck className="w-4 h-4" /></div><div><p className="text-sm font-black text-slate-900">Confirmation-first task creation</p><p className="text-[11px] text-slate-500 mt-1">Every MCP task or subtask request returns a clear proposal and confirmation token first. The write only happens when the client sends that token back with confirmed=true.</p></div></div>
      <div className="flex flex-col sm:flex-row gap-2"><input value={name} onChange={(e) => setName(e.target.value)} className="flex-1 bg-slate-50 border border-slate-100 px-3 py-2 rounded-xl text-xs font-bold focus:outline-none focus:border-teal-500" placeholder="Key name" /><button onClick={() => void create()} disabled={creating} className="inline-flex items-center justify-center gap-2 bg-teal-800 text-white rounded-xl px-4 py-2 text-xs font-black disabled:opacity-50">{creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Generate access key</button></div>
      {newKey && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-[10px] font-black uppercase tracking-wider text-amber-800">Copy this secret now</p><p className="text-[11px] text-amber-700 mt-1">For security, the full key is displayed only once.</p><div className="mt-2 flex gap-2"><code className="flex-1 bg-white border border-amber-200 rounded-lg px-2 py-2 text-[11px] break-all">{newKey}</code><button onClick={() => void copy(newKey)} className="p-2 bg-white border border-amber-200 rounded-lg text-amber-800" title="Copy key"><Copy className="w-4 h-4" /></button></div></div>}
    </div>
    <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden"><div className="p-5 flex items-center justify-between"><p className="text-sm font-black text-slate-900">Issued keys</p><button onClick={refresh} className="p-2 rounded-lg hover:bg-slate-50 text-slate-500"><RefreshCw className="w-4 h-4" /></button></div>{loading ? <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-teal-600" /></div> : keys.length === 0 ? <p className="px-5 pb-6 text-xs text-slate-400 font-semibold">No MCP access keys have been generated.</p> : <div className="divide-y divide-slate-100">{keys.map((key) => <div key={key._id} className="px-5 py-4 flex items-center gap-3"><KeyRound className="w-4 h-4 text-teal-700" /><div className="flex-1"><p className="text-xs font-black text-slate-800">{key.name}</p><p className="text-[10px] text-slate-400 font-mono mt-0.5">{key.keyPrefix}•••••••• • {key.revokedAt ? 'Revoked' : `Created ${new Date(key.createdAt).toLocaleDateString()}`}</p></div>{!key.revokedAt && <button onClick={() => void revoke(key)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg" title="Revoke key"><Trash2 className="w-4 h-4" /></button>}</div>)}</div>}</div>
  </div>;
}
