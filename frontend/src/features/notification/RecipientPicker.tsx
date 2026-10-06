import React from 'react';
import { Search, X } from 'lucide-react';
import { Checkbox } from '@/src/components/ui/checkbox';
import { Input } from '@/src/components/ui/input';
import { Badge } from '@/src/components/ui/badge';
import { cn } from '@/src/lib/utils';
import type { ManagedUser } from '../../types';

interface RecipientPickerProps {
  users: ManagedUser[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  query: string;
  onQuery: (q: string) => void;
}

export default function RecipientPicker({
  users,
  selectedIds,
  onChange,
  query,
  onQuery,
}: RecipientPickerProps) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q),
      )
    : users;

  const toggle = (id: string) => {
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };

  const selectedUsers = users.filter((u) => selectedIds.includes(u.id));

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search by name, email or role…"
          className="pl-9"
        />
      </div>

      <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">No users found.</p>
        ) : (
          filtered.map((u) => {
            const checked = selectedIds.includes(u.id);
            return (
              <div
                key={u.id}
                role="checkbox"
                aria-checked={checked}
                tabIndex={0}
                onClick={() => toggle(u.id)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    toggle(u.id);
                  }
                }}
                className={cn(
                  'flex cursor-pointer select-none items-center gap-3 px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                  checked ? 'bg-indigo-100/60' : 'hover:bg-slate-50',
                )}
              >
                <Checkbox checked={checked} tabIndex={-1} className="pointer-events-none" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{u.name}</span>
                  <span className="block truncate text-xs text-slate-500">{u.email}</span>
                </span>
                <Badge variant="secondary">{u.role}</Badge>
              </div>
            );
          })
        )}
      </div>

      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedUsers.map((u) => (
            <Badge key={u.id} variant="outline" className="pr-1">
              {u.name}
              <button
                type="button"
                onClick={() => toggle(u.id)}
                aria-label={`Remove ${u.name}`}
                className="ml-0.5 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
