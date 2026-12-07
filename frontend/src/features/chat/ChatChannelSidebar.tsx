import React, { useMemo, useState } from 'react';
import { Hash, Lock, MessageSquare, Plus, Search, Wifi, WifiOff, X } from 'lucide-react';
import type { ChatGroupDoc, ChatMessageDoc } from '../../services/chat';
import type { Role } from '../../types';
import { stripChatHtml } from './emojiCatalog';

interface ChatChannelSidebarProps {
  groups: ChatGroupDoc[];
  activeGroupId: string;
  unread: Record<string, number>;
  lastMsgByGroup: Record<string, ChatMessageDoc>;
  currentUserId: string;
  currentUserName: string;
  currentRole: Role;
  isSocketConnected: boolean;
  isAdminRole: boolean;
  onSelectGroup: (groupId: string) => void;
  onOpenCreateModal: () => void;
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getCategoryStyle(category: string): string {
  switch (category) {
    case 'Notice':
      return 'bg-rose-50 text-rose-700 border-rose-200/80';
    case 'EOD':
      return 'bg-teal-50 text-teal-800 border-teal-200/80';
    case 'Project':
      return 'bg-violet-50 text-violet-700 border-violet-200/80';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200/80';
  }
}

export default function ChatChannelSidebar({
  groups,
  activeGroupId,
  unread,
  lastMsgByGroup,
  currentUserId,
  currentUserName,
  currentRole,
  isSocketConnected,
  isAdminRole,
  onSelectGroup,
  onOpenCreateModal,
}: ChatChannelSidebarProps) {
  const [channelSearch, setChannelSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q),
    );
  }, [groups, channelSearch]);

  const userInitial = currentUserName?.trim()[0]?.toUpperCase() || 'U';

  return (
    <aside
      className={`${
        activeGroupId ? 'hidden lg:flex' : 'flex'
      } h-full w-full shrink-0 flex-col border-r border-slate-200/80 bg-[#F8FAFC] lg:w-80`}
    >
      {/* Top Header */}
      <div className="border-b border-slate-200/70 bg-white px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-800 ring-1 ring-teal-200/60">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-900">Group Channels</h2>
              <p className="text-[11px] font-medium text-slate-400">
                {groups.length} {groups.length === 1 ? 'channel' : 'channels'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${
                isSocketConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
              title={isSocketConnected ? 'Live WebSocket connected' : 'Reconnecting...'}
            >
              {isSocketConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span>{isSocketConnected ? 'Live' : 'Offline'}</span>
            </span>

            {isAdminRole && (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-teal-800 text-white shadow-xs transition hover:bg-teal-700"
                title="Create New Group Channel"
                aria-label="Create New Group Channel"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Channel Search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={channelSearch}
            onChange={(event) => setChannelSearch(event.target.value)}
            placeholder="Search channels..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-8 pr-7 text-xs font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:bg-white"
          />
          {channelSearch && (
            <button
              type="button"
              onClick={() => setChannelSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              aria-label="Clear channel search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Channels List */}
      <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
        {filteredGroups.length > 0 ? (
          filteredGroups.map((group) => {
            const isSelected = activeGroupId === group.id;
            const lastMsg = lastMsgByGroup[group.id];
            const unreadCount = unread[group.id] ?? 0;
            const previewText = lastMsg ? stripChatHtml(lastMsg.text) || 'Message' : '';

            return (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className={`group flex w-full cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                  isSelected
                    ? 'border-teal-200/80 bg-[#E8F6F3] shadow-2xs'
                    : 'border-transparent bg-transparent hover:bg-white hover:border-slate-200/70'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition ${
                    isSelected
                      ? 'border-teal-200 bg-white text-teal-800'
                      : 'border-slate-200/80 bg-white text-slate-500 group-hover:text-teal-700'
                  }`}
                >
                  {group.isLocked ? <Lock className="h-3.5 w-3.5" /> : <Hash className="h-4 w-4" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-[13px] font-semibold ${
                        isSelected
                          ? 'text-teal-950'
                          : unreadCount > 0
                          ? 'font-bold text-slate-950'
                          : 'text-slate-800'
                      }`}
                    >
                      {group.name}
                    </span>
                    {lastMsg && (
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
                        {formatRelativeTime(lastMsg.createdAt)}
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-[11.5px] ${
                        unreadCount > 0 ? 'font-semibold text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {lastMsg ? (
                        <>
                          <span className="font-medium text-slate-600">
                            {lastMsg.senderId === currentUserId
                              ? 'You'
                              : lastMsg.senderName.split(' ')[0]}
                            :{' '}
                          </span>
                          {previewText}
                        </>
                      ) : (
                        <span className="text-slate-400">
                          {group.description || 'No messages yet'}
                        </span>
                      )}
                    </p>

                    {unreadCount > 0 ? (
                      <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] font-bold text-white tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.2 text-[9px] font-semibold uppercase ${getCategoryStyle(
                          group.category,
                        )}`}
                      >
                        {group.category}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="px-4 py-10 text-center text-xs text-slate-400">
            No channels match &ldquo;{channelSearch.trim()}&rdquo;
          </div>
        )}
      </div>

      {/* Footer Profile */}
      <div className="flex items-center justify-between border-t border-slate-200/70 bg-white px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-800 text-xs font-bold text-white">
            {userInitial}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-900">{currentUserName}</p>
            <p className="truncate text-[10px] font-medium text-slate-400">{currentRole}</p>
          </div>
        </div>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            isSocketConnected ? 'bg-emerald-500' : 'bg-slate-300'
          }`}
          title={isSocketConnected ? 'Connected' : 'Offline'}
        />
      </div>
    </aside>
  );
}
