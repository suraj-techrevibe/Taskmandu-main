import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarOff,
  CheckCircle2,
  Clock,
  MailOpen,
  Settings,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { SystemNotification } from '../../types';
import { Button } from '@/src/components/ui/button';
import { PopoverContent } from '@/src/components/ui/popover';
import { cn } from '@/src/lib/utils';

interface NotificationCenterProps {
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenPreferences?: () => void;
  onClose?: () => void;
}

type NotificationFilter = 'all' | 'unread';

type TypeMeta = {
  icon: React.ReactNode;
  tone: string;
};

const TYPE_META: Record<SystemNotification['type'], TypeMeta> = {
  attendance: {
    icon: <Clock className="h-4 w-4" />,
    tone: 'bg-emerald-50 text-emerald-700',
  },
  shift: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    tone: 'bg-sky-50 text-sky-700',
  },
  task: {
    icon: <ShieldAlert className="h-4 w-4" />,
    tone: 'bg-amber-50 text-amber-700',
  },
  hr: {
    icon: <UserPlus className="h-4 w-4" />,
    tone: 'bg-violet-50 text-violet-700',
  },
  leave: {
    icon: <CalendarOff className="h-4 w-4" />,
    tone: 'bg-rose-50 text-rose-700',
  },
};

const FALLBACK_META: TypeMeta = {
  icon: <Bell className="h-4 w-4" />,
  tone: 'bg-slate-100 text-slate-500',
};

const GROUPS = ['Today', 'Yesterday', 'Earlier'] as const;
type GroupLabel = (typeof GROUPS)[number];

/** Hard cap for the dropdown — keeps the panel short; totals still show in the tabs. */
const MAX_VISIBLE = 6;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayLabel(iso: string): GroupLabel {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Earlier';
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return 'Earlier';
}

export function relativeTime(iso: string): string {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff) || diff < 0) return 'Just now';

  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function NotificationCenter({
  notifications,
  onMarkAllRead,
  onClearAll,
  onMarkRead,
  onDelete,
  onOpenPreferences,
  onClose,
}: NotificationCenterProps) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<NotificationFilter>('all');

  const sorted = useMemo(
    () =>
      [...notifications].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [notifications],
  );

  const unreadCount = sorted.filter((n) => !n.read).length;
  const filtered = filter === 'unread' ? sorted.filter((n) => !n.read) : sorted;
  const visible = filtered.slice(0, MAX_VISIBLE);
  const hiddenCount = filtered.length - visible.length;

  const groups = useMemo(() => {
    const buckets = new Map<GroupLabel, SystemNotification[]>();
    visible.forEach((notification) => {
      const label = dayLabel(notification.createdAt);
      const bucket = buckets.get(label) ?? [];
      bucket.push(notification);
      buckets.set(label, bucket);
    });
    return GROUPS.filter((label) => buckets.has(label)).map((label) => ({
      label,
      items: buckets.get(label) ?? [],
    }));
  }, [visible]);

  const handleOpen = (notification: SystemNotification) => {
    if (!notification.read) onMarkRead?.(notification.id);
    if (notification.link) {
      onClose?.();
      // Backend notifications may contain FRONTEND_URL + a route. React Router
      // expects an in-app location, so discard the origin before routing.
      let path = notification.link;
      try {
        const url = new URL(notification.link, window.location.origin);
        path = `${url.pathname}${url.search}${url.hash}`;
      } catch {
        // Keep malformed links as-is so existing router behavior is preserved.
      }
      navigate(path);
    }
  };

  const handlePreferences = () => {
    onClose?.();
    onOpenPreferences?.();
  };

  return (
    <PopoverContent
      aria-label="Notifications"
      align="end"
      sideOffset={8}
      collisionPadding={12}
      className="flex max-h-[calc(100vh-4.5rem)] w-[380px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden p-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <h3 className="text-[13px] font-semibold tracking-tight text-slate-900">Notifications</h3>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="h-7 rounded-[6px] px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
          >
            Mark all read
          </Button>
          {onOpenPreferences && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handlePreferences}
              aria-label="Notification preferences"
              title="Notification preferences"
              className="h-7 w-7 rounded-[6px] text-slate-400 hover:bg-slate-100 hover:text-teal-800"
            >
              <Settings className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="border-b border-slate-100 px-3 py-2">
        <div
          className="flex items-center gap-0.5 rounded-[8px] bg-slate-100/80 p-0.5"
          role="tablist"
          aria-label="Filter notifications"
        >
          {(
            [
              { id: 'all' as const, label: 'All', count: sorted.length },
              { id: 'unread' as const, label: 'Unread', count: unreadCount },
            ]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'flex h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] text-[11px] font-semibold transition-colors',
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {tab.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-[9px] font-bold tabular-nums',
                  filter === tab.id
                    ? 'bg-teal-50 text-teal-800'
                    : 'bg-slate-200/70 text-slate-500',
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="max-h-[min(70vh,520px)] overflow-y-auto overscroll-contain px-2 py-1.5">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 px-6 py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Bell className="h-5 w-5" />
            </span>
            <p className="text-[12px] font-semibold text-slate-800">
              {filter === 'unread' ? "You're all caught up" : 'No notifications'}
            </p>
            <p className="text-[11px] text-slate-400">
              {filter === 'unread'
                ? 'No unread notifications right now.'
                : 'New alerts will appear here.'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="pb-1 last:pb-0">
              <div className="sticky top-0 z-10 bg-white px-2 pb-1 pt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((notification) => {
                  const meta = TYPE_META[notification.type] ?? FALLBACK_META;
                  return (
                    <li key={notification.id} className="group/notification relative">
                      <div className="flex items-start rounded-[8px] px-2 py-2.5 transition-colors hover:bg-slate-50">
                        <button
                          type="button"
                          onClick={() => handleOpen(notification)}
                          aria-label={`Open notification: ${notification.title}`}
                          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-[6px] text-left outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30"
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]',
                              meta.tone,
                            )}
                            aria-hidden="true"
                          >
                            {meta.icon}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 pr-12">
                              {!notification.read && (
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="sr-only">
                                {notification.read ? 'Read: ' : 'Unread: '}
                              </span>
                              <span
                                className={cn(
                                  'truncate text-[12px] leading-tight',
                                  notification.read
                                    ? 'font-medium text-slate-700'
                                    : 'font-semibold text-slate-900',
                                )}
                              >
                                {notification.title}
                              </span>
                            </span>
                            <span
                              className={cn(
                                'mt-1 line-clamp-2 text-[11px] leading-relaxed',
                                notification.read ? 'text-slate-400' : 'text-slate-500',
                              )}
                            >
                              {notification.message}
                            </span>
                            <span className="mt-1 block text-[10px] font-medium text-slate-400">
                              {relativeTime(notification.createdAt)}
                            </span>
                          </span>
                        </button>

                        {(onMarkRead || onDelete) && (
                          <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5 opacity-0 pointer-events-none transition-opacity group-hover/notification:pointer-events-auto group-hover/notification:opacity-100 group-focus-within/notification:pointer-events-auto group-focus-within/notification:opacity-100 max-lg:pointer-events-auto max-lg:opacity-100">
                            {onMarkRead && !notification.read && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onMarkRead(notification.id);
                                }}
                                aria-label={`Mark "${notification.title}" as read`}
                                title="Mark as read"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[5px] bg-white text-slate-400 shadow-xs ring-1 ring-slate-200 transition-colors hover:text-teal-700 hover:ring-teal-200"
                              >
                                <MailOpen className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {onDelete && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onDelete(notification.id);
                                }}
                                aria-label={`Delete notification: ${notification.title}`}
                                title="Delete"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[5px] bg-white text-slate-400 shadow-xs ring-1 ring-slate-200 transition-colors hover:text-rose-600 hover:ring-rose-200"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      {hiddenCount > 0 && (
        <p className="border-t border-slate-100 px-3 py-1.5 text-center text-[10px] font-medium text-slate-400">
          Showing the latest {MAX_VISIBLE} of {filtered.length}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
        {onOpenPreferences ? (
          <Button
            type="button"
            variant="ghost"
            onClick={handlePreferences}
            className="h-7 gap-1.5 rounded-[6px] px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-teal-800"
          >
            <Settings className="h-3.5 w-3.5" />
            Notification preferences
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="ghost"
          onClick={onClearAll}
          disabled={notifications.length === 0}
          className="h-7 rounded-[6px] px-2 text-[11px] font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
        >
          Clear all
        </Button>
      </div>
    </PopoverContent>
  );
}
