import React, { useState } from 'react';
import type { SystemNotification } from '../../types';
import NotificationCenter from '../../features/notification/NotificationCenter';
import { Bell, ChevronRight, Menu, MessageSquare, Share2, UserRoundPlus } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Popover, PopoverTrigger } from '@/src/components/ui/popover';
import { useSidebar } from '@/src/components/ui/sidebar';

interface TopbarProps {
  title: string;
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onMarkNotRead?: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onOpenNotificationPrefs?: () => void;
  onNavigateChat: () => void;
  chatUnreadCount?: number;
  canInvite: boolean;
  onInvite: () => void;
  onToast: (message: string, duration?: number) => void;
}

const ACTION_BUTTON_CLASS =
  'h-9 w-9 rounded-[10px] border-slate-200 bg-white text-slate-500 shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:text-teal-800 focus-visible:ring-teal-700 focus-visible:ring-offset-2';

export default function Topbar({
  title,
  notifications,
  onMarkAllRead,
  onClearAll,
  onMarkNotRead,
  onDeleteNotification,
  onOpenNotificationPrefs,
  onNavigateChat,
  chatUnreadCount = 0,
  canInvite,
  onInvite,
  onToast,
}: TopbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { toggleSidebar } = useSidebar();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      onToast('Workspace link copied to clipboard!', 3000);
    } catch {
      onToast('Link copied: ' + window.location.host, 3000);
    }
  };

  return (
    <div className="flex h-14 items-center justify-between gap-4 border-b border-slate-200/70 px-4 lg:px-5">
      {/* Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="-ml-1 h-9 w-9 shrink-0 rounded-[10px] text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          title="Toggle Menu"
          aria-label="Toggle menu"
        >
          <Menu />
        </Button>
        <span className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:inline">
          Workspace
        </span>
        <ChevronRight className="hidden h-3 w-3 shrink-0 text-slate-300 sm:block" aria-hidden="true" />
        <span
          className="truncate text-[13px] font-semibold tracking-tight text-slate-900"
          title={title}
          aria-current="page"
        >
          {title}
        </span>
      </div>

      {/* Workspace actions */}
      <div className="flex shrink-0 items-center gap-2">
        {canInvite && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onInvite}
            className={`hidden md:inline-flex ${ACTION_BUTTON_CLASS}`}
            title="Invite Team Member"
            aria-label="Invite team member"
          >
            <UserRoundPlus className="h-4 w-4" />
          </Button>
        )}

        {canInvite && <span className="hidden h-5 w-px bg-slate-200 md:block" aria-hidden="true" />}

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => {
            onNavigateChat();
            onToast('Opened Group Chat workspace');
          }}
          className={`hidden md:inline-flex ${ACTION_BUTTON_CLASS} relative`}
          title={
            chatUnreadCount > 0
              ? `Workspace Group Chat (${chatUnreadCount} unread)`
              : 'Workspace Group Chat'
          }
          aria-label={
            chatUnreadCount > 0
              ? `Open workspace group chat, ${chatUnreadCount} unread`
              : 'Open workspace group chat'
          }
        >
          <MessageSquare className="h-4 w-4" />
          {chatUnreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white tabular-nums">
              {chatUnreadCount > 99 ? '99+' : chatUnreadCount}
            </span>
          )}
        </Button>

        {/* Notification icon & panel popup */}
        <Popover open={showNotifications} onOpenChange={setShowNotifications}>
          <PopoverTrigger asChild>
            <Button
              id="not-toggle-btn"
              type="button"
              variant="outline"
              size="icon"
              className={`${ACTION_BUTTON_CLASS} relative`}
              title="Notifications"
              aria-label={
                unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
              }
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>

          <NotificationCenter
            notifications={notifications}
            onMarkAllRead={onMarkAllRead}
            onClearAll={onClearAll}
            onMarkRead={onMarkNotRead}
            onDelete={onDeleteNotification}
            onOpenPreferences={onOpenNotificationPrefs}
            onClose={() => setShowNotifications(false)}
          />
        </Popover>

        {/* Share Button with clipboard capability */}
        <Button
          type="button"
          variant="outline"
          onClick={handleShare}
          className="hidden h-9 gap-1.5 rounded-[10px] border-slate-200 px-3.5 text-[12px] font-semibold text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-teal-700 focus-visible:ring-offset-2 md:inline-flex"
          title="Copy Application Link"
        >
          <Share2 className="h-3.5 w-3.5 text-slate-500" />
          <span>Share</span>
        </Button>
      </div>
    </div>
  );
}
