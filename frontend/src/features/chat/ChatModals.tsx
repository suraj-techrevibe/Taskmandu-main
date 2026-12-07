import React, { useEffect } from 'react';
import { Check, Lock, MessageSquare, UserPlus, X } from 'lucide-react';
import type { ChatGroupDoc } from '../../services/chat';
import type { Employee } from '../../types';

interface CreateGroupModalProps {
  open: boolean;
  employees: Employee[];
  name: string;
  description: string;
  category: ChatGroupDoc['category'];
  selectedMemberIds: string[];
  isLocked: boolean;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
  onChangeCategory: (v: ChatGroupDoc['category']) => void;
  onToggleLocked: () => void;
  onToggleMember: (id: string) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export function CreateGroupModal({
  open,
  employees,
  name,
  description,
  category,
  selectedMemberIds,
  isLocked,
  onChangeName,
  onChangeDescription,
  onChangeCategory,
  onToggleLocked,
  onToggleMember,
  onClose,
  onSubmit,
}: CreateGroupModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xl animate-fadeIn">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MessageSquare className="h-4 w-4 text-teal-800" />
            <span>Create Group Channel</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Channel Name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. daily-eod-reporting"
              value={name}
              onChange={(event) => onChangeName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Description
            </label>
            <input
              type="text"
              placeholder="What is this discussion about?"
              value={description}
              onChange={(event) => onChangeDescription(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Category
              </label>
              <select
                value={category}
                onChange={(event) => onChangeCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
              >
                <option value="General">General</option>
                <option value="EOD">Daily EOD</option>
                <option value="Notice">Notice Panel</option>
                <option value="Project">Project Scoped</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Posting Access
              </label>
              <button
                type="button"
                onClick={onToggleLocked}
                className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isLocked
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{isLocked ? 'Admins Only' : 'Everyone'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Invite Staff Members
            </label>
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2">
              {employees.map((emp) => {
                const selected = selectedMemberIds.includes(emp.id);
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => onToggleMember(emp.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                      selected
                        ? 'bg-teal-50 text-teal-900'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <span>
                      {emp.firstName} {emp.lastName} ({emp.designation})
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-teal-800" />}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400">
              Leave empty to create a public channel accessible to everyone.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
            >
              Create Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface InviteMembersModalProps {
  open: boolean;
  group: ChatGroupDoc | undefined;
  employees: Employee[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export function InviteMembersModal({
  open,
  group,
  employees,
  selectedIds,
  onToggleSelect,
  onClose,
  onSubmit,
}: InviteMembersModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !group) return null;

  const availableEmployees = employees.filter((emp) => !group.memberIds.includes(emp.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xl animate-fadeIn">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserPlus className="h-4 w-4 text-teal-800" />
            <span>Invite to #{group.name}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Select Colleagues
            </label>
            <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2">
              {availableEmployees.length > 0 ? (
                availableEmployees.map((emp) => {
                  const selected = selectedIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => onToggleSelect(emp.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                        selected
                          ? 'bg-teal-50 text-teal-900'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <span>
                        {emp.firstName} {emp.lastName} ({emp.department})
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 text-teal-800" />}
                    </button>
                  );
                })
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  All employees are already members of this channel.
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedIds.length === 0}
              className="cursor-pointer rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send Invitation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
