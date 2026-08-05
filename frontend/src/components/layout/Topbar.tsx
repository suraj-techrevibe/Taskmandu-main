import React, { useState } from 'react';
import type { Role, SystemNotification } from '../../types';
import NotificationCenter from '../../features/notification/NotificationCenter';
import { Bell, Menu, MessageSquare, MoreHorizontal, Share2, Sparkles, UserRoundPlus } from 'lucide-react';

interface TopbarProps {
  title: string;
  onToggleSidebar: () => void;
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  currentRole: Role;
  onSwitchRole: (role: Role) => void;
  onNavigateChat: () => void;
  canInvite: boolean;
  onInvite: () => void;
  onSimulateEvent: () => Promise<void>;
  onToast: (message: string, duration?: number) => void;
}

const ROLE_PLAY_OPTIONS: Role[] = ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'];

export default function Topbar({
  title,
  onToggleSidebar,
  notifications,
  onMarkAllRead,
  onClearAll,
  currentRole,
  onSwitchRole,
  onNavigateChat,
  canInvite,
  onInvite,
  onSimulateEvent,
  onToast,
}: TopbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      onToast('Workspace link copied to clipboard!', 3000);
    } catch {
      onToast('Link copied: ' + window.location.host, 3000);
    }
  };

  const handleSimulate = async () => {
    await onSimulateEvent();
    setShowMoreDropdown(false);
    onToast('System simulation event triggered!');
  };

  const handleResetData = () => {
    if (
      confirm(
        'Are you sure you want to reset all data back to original presets? This will clear all custom check-ins, tasks, and invites.',
      )
    ) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-none lg:rounded-2xl px-5 lg:px-6 py-4 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 -ml-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
          title="Toggle Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="text-sm font-black text-slate-900 uppercase tracking-tight">{title}</span>
        <span className="text-[9px] font-bold text-slate-400 px-2 py-0.5 bg-slate-100 rounded-md uppercase">
          Active
        </span>
      </div>

      {/* Overlapping team avatars and interaction buttons */}
      <div className="flex items-center gap-4">
        {/* Teammate avatar circles */}
        <div className="hidden md:flex items-center">
          {canInvite && (
            <button
              onClick={onInvite}
              className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-teal-800 hover:bg-teal-50 hover:text-teal-900 transition cursor-pointer"
              title="Invite Team Member"
            >
              <UserRoundPlus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              onNavigateChat();
              onToast('Opened Group Chat workspace');
            }}
            className="hidden md:flex p-2 text-slate-400 hover:text-teal-800 hover:bg-teal-50 hover:border-teal-150 rounded-xl border border-slate-100 transition cursor-pointer"
            title="Workspace Group Chat"
          >
            <MessageSquare className="w-4 h-4" />
          </button>

          {/* Notification icon & panel popup */}
          <div className="relative">
            <button
              id="not-toggle-btn"
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl border border-slate-100 transition cursor-pointer relative"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
              )}
            </button>

            {showNotifications && (
              <NotificationCenter
                notifications={notifications}
                onMarkAllRead={onMarkAllRead}
                onClearAll={onClearAll}
              />
            )}
          </div>

          {/* Share Button with clipboard capability */}
          <button
            onClick={handleShare}
            className="hidden md:flex px-3.5 py-2 text-xs font-black text-slate-700 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 shadow-xs flex items-center gap-1.5 transition cursor-pointer"
            title="Copy Application Link"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Share</span>
          </button>

          {/* More Actions Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowMoreDropdown(!showMoreDropdown)}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                showMoreDropdown
                  ? 'text-teal-800 bg-teal-50 border-teal-200'
                  : 'text-slate-400 hover:text-slate-650 hover:bg-slate-50 border-slate-100'
              }`}
              title="Workspace Settings & Simulator"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMoreDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-150 rounded-2xl shadow-xl z-50 p-3.5 space-y-3.5 animate-fadeIn text-left">
                <div>
                  <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Workspace Simulator
                  </span>
                  <div className="space-y-1.5">
                    <button
                      onClick={handleSimulate}
                      className="w-full text-left text-xs font-bold text-slate-700 hover:bg-slate-50 p-2 rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
                      <span>Simulate Event Alert</span>
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Role Play Mode (Dev)
                  </span>
                  <div className="grid grid-cols-1 gap-1">
                    {ROLE_PLAY_OPTIONS.map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          void onSwitchRole(r);
                          setShowMoreDropdown(false);
                          onToast(`Switched perspective to ${r}!`, 3500);
                        }}
                        className={`w-full text-left text-[11px] font-bold p-2 rounded-lg transition flex items-center justify-between cursor-pointer ${
                          currentRole === r
                            ? 'bg-teal-50 text-teal-800 font-extrabold'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{r}</span>
                        {currentRole === r && <span className="h-1.5 w-1.5 rounded-full bg-teal-600"></span>}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2 flex items-center justify-between">
                  <button
                    onClick={handleResetData}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-700 transition cursor-pointer"
                  >
                    Reset Workspace Data
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}