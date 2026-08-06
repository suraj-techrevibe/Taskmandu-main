import { useCallback, useEffect, useState } from 'react';
import { Ban, Loader2, MailPlus, RefreshCw, ShieldCheck, Trash2, UserCheck, UserRound } from 'lucide-react';
import { cancelInvitation, deleteUser, listInvitations, listRoles, listUsers, updateUser } from '../../services/access';
import type { Invitation, ManagedUser, RoleDef } from '../../types';
import InviteMemberModal from '../../components/InviteMemberModal';
import { toast } from '../../services/toast';

interface TeamModuleProps {
  canInvite: boolean;
  canUpdateUser: boolean;
  canDeleteUser: boolean;
  currentUserId: string;
}

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  Expired: 'bg-slate-100 text-slate-500 border-slate-200',
};

function formatDate(value?: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function TeamModule({ canInvite, canUpdateUser, canDeleteUser, currentUserId }: TeamModuleProps) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [roles, setRoles] = useState<RoleDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [roleBusy, setRoleBusy] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [userList, inviteList, roleList] = await Promise.all([listUsers(), listInvitations(), listRoles()]);
      setUsers(userList);
      setInvitations(inviteList);
      setRoles(roleList);
    } catch {
      // Global error toast handles messaging
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRoleChange = async (userId: string, role: string) => {
    setRoleBusy(userId);
    try {
      const updated = await updateUser(userId, { role });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)));
      toast.success(`Role updated to ${updated.role}`);
    } catch {
      // Global error toast handles messaging
    } finally {
      setRoleBusy(null);
    }
  };

  const handleToggleActive = async (user: ManagedUser) => {
    setRoleBusy(user.id);
    try {
      const updated = await updateUser(user.id, { isActive: !user.isActive });
      setUsers((prev) => prev.map((u) => (u.id === userId(updated) ? updated : u)));
      toast.success(updated.isActive ? `${user.name} re-activated` : `${user.name} deactivated`);
    } catch {
      // Global error toast handles messaging
    } finally {
      setRoleBusy(null);
    }
  };

  const userId = (user: ManagedUser): string => user.id;

  const handleCancelInvite = async (invitation: Invitation) => {
    try {
      await cancelInvitation(invitation._id);
      setInvitations((prev) => prev.map((i) => (i._id === invitation._id ? { ...i, status: 'Cancelled' } : i)));
      toast.success(`Invitation to ${invitation.email} cancelled`);
    } catch {
      // Global error toast handles messaging
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch {
      // Global error toast handles messaging
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight">User Management</h3>
          <p className="text-[11px] text-slate-400 font-bold mt-0.5">Accounts, roles and invitations across the workspace</p>
        </div>
        {canInvite && (
          <button
            onClick={() => setShowInvite(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-black transition cursor-pointer"
          >
            <MailPlus className="w-4 h-4" />
            Invite Member
          </button>
        )}
      </div>

      {/* Users */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-teal-700" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">Registered Users</span>
          </div>
          <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">{users.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-600">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">
                <th className="px-5 py-3 font-black">User</th>
                <th className="px-5 py-3 font-black">Role</th>
                <th className="px-5 py-3 font-black">Status</th>
                <th className="px-5 py-3 font-black">Last Login</th>
                <th className="px-5 py-3 font-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 shrink-0 rounded-lg bg-teal-50 text-teal-700 font-black flex items-center justify-center text-[10px] ring-1 ring-teal-100">
                        {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-800">{user.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    {canUpdateUser ? (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={user.role}
                          disabled={roleBusy === user.id}
                          onChange={(e) => void handleRoleChange(user.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 focus:outline-none focus:border-teal-500 cursor-pointer disabled:opacity-50"
                        >
                          {roles.map((r) => (
                            <option key={r._id} value={r.name}>{r.name}</option>
                          ))}
                        </select>
                        {roleBusy === user.id && <Loader2 className="w-3 h-3 animate-spin text-teal-600" />}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-bold text-[11px]">
                        <ShieldCheck className="w-3 h-3" />
                        {user.role}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black ${
                      user.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                      {user.isActive ? 'Active' : 'Deactivated'}
                    </span>
                    {canUpdateUser && user.isActive && (
                      <button
                        onClick={() => void handleToggleActive(user)}
                        disabled={roleBusy === user.id}
                        title="Deactivate account"
                        className="ml-2 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-[11px] font-bold text-slate-500">{formatDate(user.lastLoginAt)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {canDeleteUser && user.id !== currentUserId && (
                      <button
                        onClick={() => setDeleteTarget(user)}
                        disabled={roleBusy === user.id}
                        title="Delete account"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center">
                    <UserRound className="w-6 h-6 mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-bold text-slate-400">No users yet. Invite your first team member.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invitations */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MailPlus className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">Pending & Sent Invitations</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">{invitations.length}</span>
            <button onClick={() => void load()} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer" title="Refresh">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-600">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">
                <th className="px-5 py-3 font-black">Invitee</th>
                <th className="px-5 py-3 font-black">Role</th>
                <th className="px-5 py-3 font-black">Status</th>
                <th className="px-5 py-3 font-black">Expires</th>
                <th className="px-5 py-3 font-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invitations.map((invitation) => (
                <tr key={invitation._id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-3.5">
                    <p className="font-extrabold text-slate-800">{invitation.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold">{invitation.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-[11px]">{invitation.role}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-1 rounded-lg border text-[10px] font-black ${STATUS_STYLES[invitation.status] ?? 'bg-slate-100 text-slate-500'}`}>
                      {invitation.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[11px] font-bold text-slate-500">{formatDate(invitation.expiresAt)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {invitation.status === 'Pending' && canInvite && (
                      <button
                        onClick={() => void handleCancelInvite(invitation)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-black transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {invitations.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center">
                    <p className="text-xs font-bold text-slate-400">No invitations have been sent yet.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showInvite && (
        <InviteMemberModal
          roles={roles}
          onClose={() => setShowInvite(false)}
          onInvited={() => void load()}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-5 animate-fadeIn">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">Delete user?</h4>
                <p className="text-[11px] text-slate-500 font-semibold mt-1 leading-relaxed">
                  {deleteTarget.name} (<span className="text-slate-700">{deleteTarget.email}</span>) will be
                  soft-deleted. Their account will be removed from the user list and they will no longer be able
                  to sign in.
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDeleteUser()}
                disabled={deleting}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3 h-3 animate-spin" />}
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
