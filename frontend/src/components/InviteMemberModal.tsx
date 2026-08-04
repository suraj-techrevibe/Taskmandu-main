import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Mail, User as UserIcon, X } from 'lucide-react';
import type { Role, RoleDef } from '../types';
import { createInvitation } from '../services/access';
import { toast } from '../services/toast';

interface InviteMemberModalProps {
  roles: RoleDef[];
  onClose: () => void;
  onInvited: () => void;
}

export default function InviteMemberModal({ roles, onClose, onInvited }: InviteMemberModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!role && roles.length > 0) setRole(roles[0].name);
  }, [roles, role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!name.trim() || !email.trim() || !role) {
      setFieldErrors({
        name: !name.trim() ? 'Name is required' : '',
        email: !email.trim() ? 'Email is required' : '',
        role: !role ? 'Role is required' : '',
      });
      return;
    }

    setLoading(true);
    try {
      const result = await createInvitation({ name: name.trim(), email: email.trim(), role });
      toast.success(`Invitation sent to ${email.trim()}`);
      if (result.inviteLink) setInviteLink(result.inviteLink);
      if (result.emailDelivered) {
        onClose();
      }
      onInvited();
    } catch (err) {
      // Backend message surfaced by global error handler.
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Invite link: ${inviteLink}`);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-slate-100 p-6 animate-fadeIn">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Invite Workspace Member</h3>
              <p className="text-[10px] text-slate-400 font-bold">They'll receive an email to accept or decline</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Full Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <UserIcon className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Cooper"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
            {fieldErrors.name && <p className="text-[10px] font-bold text-rose-600">{fieldErrors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Work Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@techmandu.com"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
            {fieldErrors.email && <p className="text-[10px] font-bold text-rose-600">{fieldErrors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Assigned Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition cursor-pointer"
            >
              {roles.map((r) => (
                <option key={r._id} value={r.name}>
                  {r.name} — {r.permissions.length} permissions
                </option>
              ))}
            </select>
            <p className="text-[9px] text-slate-400 font-semibold">The invitee will see modules based on this role's permissions.</p>
            {fieldErrors.role && <p className="text-[10px] font-bold text-rose-600">{fieldErrors.role}</p>}
          </div>

          {inviteLink && (
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
              <p className="text-[10px] font-black text-teal-700 uppercase tracking-wider">SMTP not configured — share this link</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-[10px] text-teal-800 font-bold bg-white rounded-lg px-2.5 py-1.5 border border-teal-200 truncate">
                  {inviteLink}
                </code>
                <button
                  type="button"
                  onClick={copyLink}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-black transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-700 text-white text-xs font-black flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {inviteLink ? 'Send Another Invite' : 'Send Invitation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
