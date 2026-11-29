import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AuthUser, Employee } from '../../types';
import type { UnreadChannelSummary } from '../../services/chat';
import {
  Activity,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarCheck2,
  CalendarCog,
  CalendarDays,
  CalendarOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ContactRound,
  FolderKanban,
  Hash,
  Layers,
  LayoutDashboard,
  Loader2,
  LockKeyhole,
  LogOut,
  Megaphone,
  MessageSquareText,
  Package,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  StickyNote,
  UserMinus,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import BusinessBar from '../../features/production/BusinessBar';
import BusinessDialog from '../../features/production/BusinessDialog';
import { confirmBusinessDialog } from '../../features/production/businessActions';
import { useProductionContext } from '../../features/production/ProductionContext';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/src/components/ui/popover';
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/src/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { cn } from '@/src/lib/utils';

interface SidebarProps {
  onNavigate: (tabId: string) => void;
  onNavigateChatGroup?: (groupId: string) => void;
  onOpenNotificationPrefs?: () => void;
  activeTab: string;
  activeChatGroupId?: string;
  permissions: string[];
  user: AuthUser;
  employees: Employee[];
  chatChannels?: UnreadChannelSummary[];
  chatTotalUnread?: number;
  badgesByTab?: Record<string, number>;
  onLogout: () => void;
  onChangePassword: () => void;
  onToast: (message: string) => void;
}

interface SearchItem {
  name: string;
  type: string;
  tab: string;
  groupId?: string;
  unreadCount?: number;
}

const QUEUE_BOARD_ROLES = ['Super Admin'];
const SECTION_STORAGE_KEY = 'taskmandu_sidebar_sections_v1';

const NAV_GROUPS: {
  id: string;
  section: string;
  items: { id: string; label: string; icon: React.ReactNode; permissions: string[]; roles?: string[] }[];
}[] = [
  {
    id: 'workspace',
    section: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard />, permissions: ['dashboard:view'] },
      { id: 'projects', label: 'Projects', icon: <FolderKanban />, permissions: ['projects:view'] },
      { id: 'production', label: 'Production', icon: <Layers />, permissions: ['production:view'] },
      { id: 'inventory', label: 'Inventory', icon: <Package />, permissions: ['inventory:view'] },
      { id: 'notes', label: 'Notes', icon: <StickyNote />, permissions: ['notes:view'] },
      { id: 'chat', label: 'Group Chat', icon: <MessageSquareText />, permissions: ['chat:manage'] },
    ],
  },
  {
    id: 'hr',
    section: 'HR & People',
    items: [
      { id: 'attendance', label: 'Attendance Check-In', icon: <CalendarCheck2 />, permissions: ['attendance:view'] },
      { id: 'leave', label: 'Leave Management', icon: <CalendarOff />, permissions: ['leaves:view'] },
      { id: 'calendar', label: 'Company Calendar', icon: <CalendarDays />, permissions: [] },
      { id: 'roster', label: 'Employee Roster', icon: <ContactRound />, permissions: ['rosters:view'] },
      { id: 'departments', label: 'Departments', icon: <Building2 />, permissions: ['departments:view'] },
      { id: 'onboarding', label: 'Employee Onboarding', icon: <UserPlus />, permissions: ['onboarding:manage'] },
      { id: 'offboarding', label: 'Exit / Offboarding', icon: <UserMinus />, permissions: ['offboarding:view'] },
      { id: 'recruitment', label: 'Recruitment & Job Apps', icon: <BriefcaseBusiness />, permissions: ['recruitment:view'] },
    ],
  },
  {
    id: 'admin',
    section: 'Administration',
    items: [
      { id: 'team', label: 'User Management', icon: <Users />, permissions: ['users:view'] },
      { id: 'roles', label: 'Roles & Permissions', icon: <ShieldCheck />, permissions: ['roles:view'] },
      { id: 'permissions', label: 'Permission Catalog', icon: <LockKeyhole />, permissions: ['roles:view'] },
      { id: 'calendar-admin', label: 'Calendar Administration', icon: <CalendarCog />, permissions: ['leaves:approve'] },
      { id: 'mcp', label: 'MCP Integrations', icon: <Plug />, permissions: ['mcp:manage'] },
      { id: 'broadcast', label: 'Send Notification', icon: <Megaphone />, permissions: ['notifications:manage'] },
      { id: 'queues', label: 'Queue Dashboard', icon: <Activity />, permissions: [], roles: QUEUE_BOARD_ROLES },
    ],
  },
];

const MENU_ITEM_CLASS = cn(
  'relative h-[38px] gap-2.5 rounded-[8px] px-2.5 text-[13.5px] font-medium tracking-[-0.01em] text-[#334155] transition-colors duration-150',
  'group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-[38px]! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:overflow-visible',
  'hover:bg-[#F5F7FA] hover:text-[#1E293B]',
  'data-[active=true]:bg-[#E8F6F3] data-[active=true]:text-[#087E78] data-[active=true]:font-medium',
  'data-[active=true]:hover:bg-[#E8F6F3] data-[active=true]:hover:text-[#087E78]',
  'group-data-[collapsible=icon]:data-[active=true]:ring-1 group-data-[collapsible=icon]:data-[active=true]:ring-[#087E78]/20',
  'data-[active=true]:before:absolute data-[active=true]:before:left-0 data-[active=true]:before:top-2 data-[active=true]:before:bottom-2 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-r-full data-[active=true]:before:bg-[#087E78] data-[active=true]:before:content-[""]',
  'group-data-[collapsible=icon]:before:hidden',
  '[&>svg]:size-[17px] [&>svg]:stroke-[1.6] [&>svg]:text-[#64748B] [&>svg]:transition-colors',
  'hover:[&>svg]:text-[#334155]',
  'data-[active=true]:[&>svg]:text-[#087E78]',
);

function formatUnreadBadge(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export default function Sidebar({
  onNavigate,
  onNavigateChatGroup,
  onOpenNotificationPrefs,
  activeTab,
  activeChatGroupId,
  permissions,
  user,
  employees,
  chatChannels = [],
  chatTotalUnread = 0,
  badgesByTab,
  onLogout,
  onChangePassword,
  onToast,
}: SidebarProps) {
  const { open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const isExpanded = isMobile ? openMobile : open;

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [productionOpen, setProductionOpen] = useState(activeTab === 'production');
  const [chatChannelsOpen, setChatChannelsOpen] = useState(
    activeTab === 'chat' || chatTotalUnread > 0,
  );
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(SECTION_STORAGE_KEY) ?? '{}') as Record<
        string,
        boolean
      >;
    } catch {
      return {};
    }
  });

  const production = useProductionContext();

  useEffect(() => {
    if (activeTab === 'production') setProductionOpen(true);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'chat' || chatTotalUnread > 0) {
      setChatChannelsOpen(true);
    }
  }, [activeTab, chatTotalUnread]);

  useEffect(() => {
    try {
      localStorage.setItem(SECTION_STORAGE_KEY, JSON.stringify(collapsedSections));
    } catch {
      // Ignore storage errors
    }
  }, [collapsedSections]);

  const toggleSection = (sectionId: string) => {
    setCollapsedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const resultRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusRef = useRef(false);

  // Close the search dropdown when clicking outside of it
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Global shortcut: Ctrl/Cmd + K focuses the sidebar search (expanding it if needed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchDropdown(true);
        if (isMobile) {
          setOpenMobile(true);
          pendingFocusRef.current = true;
        } else if (!open) {
          setOpen(true);
          pendingFocusRef.current = true;
        } else {
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobile, open, setOpen, setOpenMobile]);

  // Deferred focus after the sidebar expands via Cmd/Ctrl + K
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (isMobile ? openMobile : open) {
      pendingFocusRef.current = false;
      searchInputRef.current?.focus();
    }
  }, [isMobile, open, openMobile]);

  // Keep the highlighted result visible while navigating with arrow keys
  useEffect(() => {
    if (highlightedIndex === null) return;
    resultRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex]);

  const getTabBadge = (tabId: string) =>
    badgesByTab?.[tabId] ?? (tabId === 'chat' ? chatTotalUnread : 0);

  // Dynamic search data matching pages, channels, and employees
  const searchItems: SearchItem[] = useMemo(
    () => [
      { name: 'My Profile', type: 'Page', tab: 'profile' },
      { name: 'Dashboard', type: 'Page', tab: 'dashboard' },
      { name: 'Employee Roster', type: 'Page', tab: 'roster', unreadCount: badgesByTab?.roster },
      { name: 'Attendance Check-In', type: 'Page', tab: 'attendance', unreadCount: badgesByTab?.attendance },
      { name: 'Leave Management', type: 'Page', tab: 'leave', unreadCount: badgesByTab?.leave },
      { name: 'Company Calendar', type: 'Page', tab: 'calendar' },
      { name: 'Calendar Administration', type: 'Page', tab: 'calendar-admin' },
      { name: 'Employee Onboarding', type: 'Page', tab: 'onboarding', unreadCount: badgesByTab?.onboarding },
      { name: 'Exit / Offboarding', type: 'Page', tab: 'offboarding', unreadCount: badgesByTab?.offboarding },
      { name: 'Recruitment & Job Apps', type: 'Page', tab: 'recruitment', unreadCount: badgesByTab?.recruitment },
      { name: 'Projects', type: 'Page', tab: 'projects', unreadCount: badgesByTab?.projects },
      { name: 'Production', type: 'Page', tab: 'production' },
      { name: 'Inventory Management', type: 'Page', tab: 'inventory' },
      { name: 'Notes', type: 'Page', tab: 'notes', unreadCount: badgesByTab?.notes },
      { name: 'Group Chat', type: 'Page', tab: 'chat', unreadCount: badgesByTab?.chat ?? chatTotalUnread },
      { name: 'User Management', type: 'Page', tab: 'team', unreadCount: badgesByTab?.team },
      { name: 'Roles & Permissions', type: 'Page', tab: 'roles' },
      { name: 'Permission Catalog', type: 'Page', tab: 'permissions' },
      { name: 'MCP Integrations', type: 'Page', tab: 'mcp' },
      { name: 'Send Notification', type: 'Page', tab: 'broadcast' },
      ...(QUEUE_BOARD_ROLES.includes(user.role)
        ? [{ name: 'Queue Dashboard', type: 'Page', tab: 'queues' }]
        : []),
      ...chatChannels.map((ch) => ({
        name: `# ${ch.name}`,
        type: 'Channel',
        tab: 'chat',
        groupId: ch.id,
        unreadCount: ch.unreadCount,
      })),
      ...employees.map((e) => ({
        name: `${e.firstName} ${e.lastName} (${e.designation})`,
        type: 'Employee',
        tab: 'roster',
      })),
    ],
    [badgesByTab, chatTotalUnread, user.role, chatChannels, employees],
  );

  const filteredSearch = searchItems.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.type.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const navigateTo = (tab: string) => {
    onNavigate(tab);
    if (isMobile) setOpenMobile(false);
  };

  const handleSelectChannel = (groupId: string) => {
    if (onNavigateChatGroup) {
      onNavigateChatGroup(groupId);
    } else {
      onNavigate('chat');
    }
    if (isMobile) setOpenMobile(false);
  };

  const handleSelectItem = (item: SearchItem) => {
    if (item.groupId) {
      handleSelectChannel(item.groupId);
    } else {
      navigateTo(item.tab);
    }
    setSearchQuery('');
    setShowSearchDropdown(false);
    setHighlightedIndex(null);
    onToast(`Navigated to ${item.name}`);
  };

  const sortedSidebarChannels = useMemo(
    () =>
      [...chatChannels].sort((a, b) => {
        if ((b.unreadCount > 0 ? 1 : 0) !== (a.unreadCount > 0 ? 1 : 0)) {
          return (b.unreadCount > 0 ? 1 : 0) - (a.unreadCount > 0 ? 1 : 0);
        }
        return b.unreadCount - a.unreadCount;
      }),
    [chatChannels],
  );

  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <>
      <SidebarPrimitive
        id="docked-navigation-sidebar"
        collapsible="icon"
        className="border-r border-[#E8EDF2] bg-white text-[#253247]"
      >
        {/* Desktop Floating Border Toggle */}
        {!isMobile && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                id="sidebar-toggle-btn"
                type="button"
                onClick={toggleSidebar}
                aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
                className="absolute -right-3 top-[18px] z-30 hidden h-6 w-6 items-center justify-center rounded-full border border-[#E8EDF2] bg-white text-[#64748B] shadow-xs transition-all duration-150 hover:scale-105 hover:border-[#087E78]/40 hover:bg-[#E8F6F3] hover:text-[#087E78] lg:flex"
              >
                {isExpanded ? (
                  <ChevronLeft className="h-3.5 w-3.5 stroke-[2]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 stroke-[2]" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {isExpanded ? 'Collapse sidebar (⌘B)' : 'Expand sidebar (⌘B)'}
            </TooltipContent>
          </Tooltip>
        )}

        {/* Section A: Brand Header + Command Search */}
        <SidebarHeader className="gap-0 bg-white px-3 pb-2 pt-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:pb-2 group-data-[collapsible=icon]:pt-3">
          <div className="flex w-full items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
            {/* Brand */}
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left transition-colors hover:bg-[#F5F7FA] group-data-[collapsible=icon]:h-[38px] group-data-[collapsible=icon]:w-[38px] group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
              title="Taskmandu Dashboard"
              aria-label="Go to Taskmandu Dashboard"
            >
              <img
                src="/Taskmandu-logo.png"
                alt="Taskmandu logo"
                className="h-7 w-7 shrink-0 rounded-[7px] object-cover ring-1 ring-[#E8EDF2]"
              />
              <span className="truncate text-[14px] font-semibold tracking-[-0.015em] text-[#1E293B] group-data-[collapsible=icon]:hidden">
                Taskmandu
              </span>
            </button>

            {/* Mobile Drawer Close */}
            {isMobile && (
              <Button
                id="sidebar-toggle-btn"
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                className="h-7 w-7 shrink-0 rounded-[7px] text-[#94A3B8] hover:bg-[#F5F7FA] hover:text-[#253247]"
                aria-label="Close sidebar"
              >
                <X className="h-[17px] w-[17px] stroke-[1.6]" />
              </Button>
            )}
          </div>

          {/* Collapsed Search Trigger */}
          <div className="mt-2 hidden group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    pendingFocusRef.current = true;
                    setShowSearchDropdown(true);
                    setOpen(true);
                  }}
                  aria-label="Search workspace (⌘K)"
                  className="h-[38px] w-[38px] rounded-[8px] bg-[#F4F6F9] text-[#64748B] transition-colors hover:bg-[#E8F6F3] hover:text-[#087E78]"
                >
                  <Search className="h-[17px] w-[17px] stroke-[1.6]" />
                </Button>
              </TooltipTrigger>
              {!isMobile && <TooltipContent side="right">Search workspace (⌘K)</TooltipContent>}
            </Tooltip>
          </div>

          {/* Search / Quick Navigation Command Field */}
          <div className="relative mt-2 group-data-[collapsible=icon]:hidden" ref={searchBoxRef}>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 stroke-[1.75] text-[#94A3B8]" />
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search or jump to…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setHighlightedIndex(null);
                setShowSearchDropdown(true);
              }}
              onFocus={() => setShowSearchDropdown(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  if (!searchQuery || filteredSearch.length === 0) return;
                  e.preventDefault();
                  const max = filteredSearch.length - 1;
                  setHighlightedIndex((prev) => {
                    if (prev === null) return e.key === 'ArrowDown' ? 0 : max;
                    return e.key === 'ArrowDown' ? Math.min(prev + 1, max) : Math.max(prev - 1, 0);
                  });
                } else if (e.key === 'Enter') {
                  if (!searchQuery || filteredSearch.length === 0) return;
                  e.preventDefault();
                  handleSelectItem(filteredSearch[highlightedIndex ?? 0]);
                } else if (e.key === 'Escape') {
                  if (searchQuery) {
                    setSearchQuery('');
                    setHighlightedIndex(null);
                    setShowSearchDropdown(false);
                  } else {
                    searchInputRef.current?.blur();
                    setShowSearchDropdown(false);
                  }
                }
              }}
              aria-label="Search workspace"
              className="h-[34px] rounded-[8px] border border-transparent bg-[#F4F6F9] pl-8 pr-11 text-[13px] font-normal tracking-[-0.005em] text-[#253247] placeholder:text-[#94A3B8] transition-colors hover:bg-[#EDF1F5] focus-visible:border-[#087E78]/40 focus-visible:bg-white focus-visible:ring-0"
            />
            {searchQuery ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSearchQuery('');
                  setShowSearchDropdown(false);
                }}
                className="absolute right-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-[5px] text-[#94A3B8] hover:bg-[#E8EDF2] hover:text-[#253247]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-[5px] border border-[#E8EDF2] bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium leading-none text-[#94A3B8] shadow-2xs">
                ⌘K
              </kbd>
            )}

            {/* Floating search dropdown */}
            {showSearchDropdown && searchQuery && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-64 overflow-y-auto rounded-[8px] border border-[#E8EDF2] bg-white p-1.5 shadow-md">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                  Results for “{searchQuery}”
                </div>
                {filteredSearch.length > 0 ? (
                  filteredSearch.map((item, idx) => (
                    <Button
                      key={`${item.name}-${idx}`}
                      ref={(el) => {
                        resultRefs.current[idx] = el;
                      }}
                      type="button"
                      variant="ghost"
                      onClick={() => handleSelectItem(item)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={cn(
                        'h-8 w-full justify-between gap-2 rounded-[6px] px-2 text-[13px] font-medium text-[#253247]',
                        idx === highlightedIndex
                          ? 'bg-[#E8F6F3] text-[#087E78] hover:bg-[#E8F6F3] hover:text-[#087E78]'
                          : 'hover:bg-[#F5F7FA]',
                      )}
                    >
                      <span className="truncate">{item.name}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.unreadCount && item.unreadCount > 0 ? (
                          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white tabular-nums">
                            {formatUnreadBadge(item.unreadCount)}
                          </span>
                        ) : null}
                        <Badge
                          variant="secondary"
                          className="shrink-0 rounded-[4px] border-0 bg-[#F4F6F9] px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-[#64748B]"
                        >
                          {item.type}
                        </Badge>
                      </div>
                    </Button>
                  ))
                ) : (
                  <div className="py-3 text-center text-[12px] text-[#94A3B8]">
                    No matches found
                  </div>
                )}
              </div>
            )}
          </div>
        </SidebarHeader>

        {/* Section B: Main Navigation */}
        <SidebarContent className="gap-2.5 px-2.5 py-2 group-data-[collapsible=icon]:gap-1.5 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-2">
          {NAV_GROUPS.map((group, groupIdx) => {
            const visibleItems = group.items.filter(
              (tab) =>
                (!tab.roles || tab.roles.includes(user.role)) &&
                (tab.permissions.length === 0 ||
                  user.role === 'Super Admin' ||
                  (tab.id === 'inventory' && ['Super Admin', 'HR', 'Manager'].includes(user.role)) ||
                  tab.permissions.some((p) => permissions.includes(p))),
            );

            if (visibleItems.length === 0) return null;

            // Keep parent group expanded automatically whenever one of its routes is active
            const containsActiveRoute = visibleItems.some((tab) => tab.id === activeTab);
            const isSectionCollapsed = !containsActiveRoute && Boolean(collapsedSections[group.id]);
            const sectionBadgeTotal = visibleItems.reduce(
              (sum, tab) => sum + getTabBadge(tab.id),
              0,
            );

            return (
              <React.Fragment key={group.id}>
                {groupIdx > 0 && (
                  <div
                    aria-hidden="true"
                    className="mx-auto my-1.5 hidden h-px w-6 shrink-0 rounded-full bg-[#E8EDF2] group-data-[collapsible=icon]:block"
                  />
                )}
                <SidebarGroup className="p-0">
                  <button
                    type="button"
                    onClick={() => toggleSection(group.id)}
                    aria-expanded={!isSectionCollapsed}
                    className="mb-1 flex h-6 w-full items-center justify-between rounded-[6px] px-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#94A3B8] transition-colors hover:text-[#64748B] group-data-[collapsible=icon]:hidden"
                  >
                    <span>{group.section}</span>
                    <span className="flex items-center gap-1.5">
                      {isSectionCollapsed && sectionBadgeTotal > 0 && (
                        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
                          {formatUnreadBadge(sectionBadgeTotal)}
                        </span>
                      )}
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-200',
                          isSectionCollapsed && '-rotate-90',
                        )}
                      />
                    </span>
                  </button>

                  <div
                    className={cn(
                      'grid transition-[grid-template-rows,opacity] duration-200 ease-out group-data-[collapsible=icon]:grid-rows-[1fr]! group-data-[collapsible=icon]:opacity-100! group-data-[collapsible=icon]:pointer-events-auto!',
                      !isSectionCollapsed || !isExpanded
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'pointer-events-none grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <SidebarGroupContent className="overflow-hidden group-data-[collapsible=icon]:overflow-visible">
                      <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:gap-1 group-data-[collapsible=icon]:pt-1">
                        {visibleItems.map((tab) => {
                          const isActive = activeTab === tab.id;
                          const isChatItem = tab.id === 'chat';
                          const isProdItem = tab.id === 'production';
                          const hasSubToggle =
                            isProdItem || (isChatItem && sortedSidebarChannels.length > 0);
                          const tabBadge = getTabBadge(tab.id);
                          const hasUnread = tabBadge > 0;

                          return (
                            <React.Fragment key={tab.id}>
                              <SidebarMenuItem>
                                <SidebarMenuButton
                                  isActive={isActive}
                                  tooltip={
                                    hasUnread
                                      ? `${tab.label} (${formatUnreadBadge(tabBadge)})`
                                      : tab.label
                                  }
                                  onClick={() => {
                                    if (isProdItem) setProductionOpen(true);
                                    if (isChatItem && sortedSidebarChannels.length > 0) {
                                      setChatChannelsOpen(true);
                                    }
                                    navigateTo(tab.id);
                                  }}
                                  aria-current={isActive ? 'page' : undefined}
                                  className={cn(
                                    MENU_ITEM_CLASS,
                                    hasSubToggle && 'pr-8 group-data-[collapsible=icon]:pr-0!',
                                    hasUnread && !isActive && 'text-[#1E293B]',
                                  )}
                                >
                                  <span className="relative flex shrink-0 items-center justify-center [&>svg]:size-[17px] [&>svg]:stroke-[1.6]">
                                    {tab.icon}
                                    {hasUnread && (
                                      <span
                                        aria-label={`${tabBadge} notifications`}
                                        className="absolute -right-1.5 -top-1.5 hidden h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9.5px] font-semibold leading-none text-white ring-2 ring-white tabular-nums group-data-[collapsible=icon]:flex"
                                      >
                                        {formatUnreadBadge(tabBadge)}
                                      </span>
                                    )}
                                  </span>

                                  <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">
                                    {tab.label}
                                  </span>

                                  {hasUnread && (
                                    <span
                                      aria-label={`${tabBadge} notifications`}
                                      className="ml-auto inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums group-data-[collapsible=icon]:hidden"
                                    >
                                      {formatUnreadBadge(tabBadge)}
                                    </span>
                                  )}
                                </SidebarMenuButton>

                                {isProdItem && (
                                  <SidebarMenuAction
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setProductionOpen((value) => !value);
                                    }}
                                    aria-label={`${
                                      productionOpen ? 'Collapse' : 'Expand'
                                    } Production businesses`}
                                    aria-expanded={productionOpen}
                                    aria-controls="production-business-list"
                                    className="right-1.5 top-[7px] h-6 w-6 rounded-[6px] text-[#94A3B8] hover:bg-[#E8EDF2]/60 hover:text-[#253247]"
                                  >
                                    <ChevronDown
                                      className={cn(
                                        'h-3.5 w-3.5 transition-transform duration-200',
                                        productionOpen ? '' : '-rotate-90',
                                      )}
                                    />
                                  </SidebarMenuAction>
                                )}

                                {isChatItem && sortedSidebarChannels.length > 0 && (
                                  <SidebarMenuAction
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setChatChannelsOpen((value) => !value);
                                    }}
                                    aria-label={`${
                                      chatChannelsOpen ? 'Collapse' : 'Expand'
                                    } Chat channels`}
                                    aria-expanded={chatChannelsOpen}
                                    aria-controls="sidebar-chat-channel-list"
                                    className="right-1.5 top-[7px] h-6 w-6 rounded-[6px] text-[#94A3B8] hover:bg-[#E8EDF2]/60 hover:text-[#253247]"
                                  >
                                    <ChevronDown
                                      className={cn(
                                        'h-3.5 w-3.5 transition-transform duration-200',
                                        chatChannelsOpen ? '' : '-rotate-90',
                                      )}
                                    />
                                  </SidebarMenuAction>
                                )}

                                {isProdItem && (
                                  <div
                                    id="production-business-list"
                                    className={cn(
                                      'grid transition-[grid-template-rows,opacity] duration-200 ease-out group-data-[collapsible=icon]:hidden',
                                      productionOpen
                                        ? 'grid-rows-[1fr] opacity-100'
                                        : 'pointer-events-none grid-rows-[0fr] opacity-0',
                                    )}
                                  >
                                    <div className="overflow-hidden">
                                      <div className="ml-[19px] mt-1 border-l border-[#E8EDF2] pb-1 pl-2.5">
                                        {production.loadingBusinesses ? (
                                          <div className="flex items-center gap-2 px-2 py-1.5 text-[12px] text-[#94A3B8]">
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Loading businesses…
                                          </div>
                                        ) : (
                                          <BusinessBar
                                            businesses={production.businesses}
                                            selected={production.f.business}
                                            onSelect={(name) => {
                                              production.selectBusiness(name);
                                              if (isMobile) setOpenMobile(false);
                                            }}
                                            canManage={permissions.includes('production:manage')}
                                            isBoss={production.isBoss}
                                            onAdd={() => production.setDialog({ mode: 'add' })}
                                            onRename={(business) =>
                                              production.setDialog({ mode: 'rename', business })
                                            }
                                            onDelete={(business) =>
                                              production.setPendingDelete({
                                                kind: 'business',
                                                business,
                                              })
                                            }
                                          />
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {isChatItem && sortedSidebarChannels.length > 0 && (
                                  <div
                                    id="sidebar-chat-channel-list"
                                    className={cn(
                                      'grid transition-[grid-template-rows,opacity] duration-200 ease-out group-data-[collapsible=icon]:hidden',
                                      chatChannelsOpen
                                        ? 'grid-rows-[1fr] opacity-100'
                                        : 'pointer-events-none grid-rows-[0fr] opacity-0',
                                    )}
                                  >
                                    <div className="overflow-hidden">
                                      <div className="ml-[19px] mt-1 space-y-0.5 border-l border-[#E8EDF2] pb-1 pl-2.5">
                                        {sortedSidebarChannels.map((ch) => {
                                          const isChannelActive =
                                            activeTab === 'chat' && activeChatGroupId === ch.id;
                                          return (
                                            <button
                                              key={ch.id}
                                              type="button"
                                              onClick={() => handleSelectChannel(ch.id)}
                                              className={cn(
                                                'flex h-8 w-full items-center justify-between gap-2 rounded-[7px] px-2 text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-150',
                                                isChannelActive
                                                  ? 'bg-[#E8F6F3] text-[#087E78]'
                                                  : ch.unreadCount > 0
                                                  ? 'text-[#1E293B] hover:bg-[#F5F7FA]'
                                                  : 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#253247]',
                                              )}
                                            >
                                              <span className="flex min-w-0 items-center gap-2">
                                                <Hash
                                                  className={cn(
                                                    'h-3.5 w-3.5 shrink-0 stroke-[1.75]',
                                                    isChannelActive ? 'text-[#087E78]' : 'text-[#94A3B8]',
                                                  )}
                                                />
                                                <span className="truncate">{ch.name}</span>
                                              </span>
                                              {ch.unreadCount > 0 && (
                                                <span className="inline-flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
                                                  {formatUnreadBadge(ch.unreadCount)}
                                                </span>
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </SidebarMenuItem>
                            </React.Fragment>
                          );
                        })}
                      </SidebarMenu>
                    </SidebarGroupContent>
                  </div>
                </SidebarGroup>
              </React.Fragment>
            );
          })}
        </SidebarContent>

        {/* Section C: Fixed Bottom Account Section */}
        <SidebarFooter className="border-t border-[#E8EDF2]/80 bg-white px-2.5 py-2 group-data-[collapsible=icon]:px-1.5">
          <div className="group/footer flex items-center gap-1 group-data-[collapsible=icon]:justify-center">
            {/* Account Profile + Dropdown Menu */}
            <Popover open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[8px] px-1.5 py-1.5 text-left transition-colors hover:bg-[#F5F7FA] group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1"
                  title={`${user.name} (${user.role})`}
                  aria-label="Account menu"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="h-8 w-8 shrink-0 rounded-[8px] object-cover ring-1 ring-[#E8EDF2]"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#E8F6F3] text-[12px] font-semibold text-[#087E78]">
                        {userInitials}
                      </span>
                    )}
                    <span className="min-w-0 truncate leading-tight group-data-[collapsible=icon]:hidden">
                      <span className="block truncate text-[13px] font-semibold tracking-[-0.01em] text-[#1E293B]">
                        {user.name}
                      </span>
                      <span className="block truncate text-[11px] font-medium text-[#64748B]">
                        {user.role}
                      </span>
                    </span>
                  </span>
                  <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] group-data-[collapsible=icon]:hidden" />
                </button>
              </PopoverTrigger>

              <PopoverContent
                side={isExpanded ? 'top' : 'right'}
                align="start"
                sideOffset={8}
                className="w-60 p-1.5"
              >
                <div className="border-b border-[#E8EDF2] px-2.5 py-2">
                  <p className="truncate text-[13px] font-semibold text-[#1E293B]">{user.name}</p>
                  <p className="truncate text-[11px] text-[#64748B]">{user.email}</p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      navigateTo('profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[#253247] transition-colors hover:bg-[#F5F7FA]"
                  >
                    <UserRound className="h-4 w-4 stroke-[1.6] text-[#64748B]" />
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onChangePassword();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[#253247] transition-colors hover:bg-[#F5F7FA]"
                  >
                    <Settings className="h-4 w-4 stroke-[1.6] text-[#64748B]" />
                    <span>Account Settings</span>
                  </button>

                  {onOpenNotificationPrefs && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenNotificationPrefs();
                        if (isMobile) setOpenMobile(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[#253247] transition-colors hover:bg-[#F5F7FA]"
                    >
                      <Bell className="h-4 w-4 stroke-[1.6] text-[#64748B]" />
                      <span>Notification Preferences</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-[#E8EDF2] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4 stroke-[1.6]" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Quick Account Settings & Logout Icon Actions (expanded only; collapsed uses Popover) */}
            <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity group-hover/footer:opacity-100 group-data-[collapsible=icon]:hidden">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onChangePassword}
                    className="h-7 w-7 rounded-[6px] text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#087E78]"
                    aria-label="Account settings"
                  >
                    <Settings className="h-4 w-4 stroke-[1.6]" />
                  </Button>
                </TooltipTrigger>
                {!isMobile && <TooltipContent side="top">Account settings</TooltipContent>}
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onLogout}
                    className="h-7 w-7 rounded-[6px] text-[#64748B] hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4 stroke-[1.6]" />
                  </Button>
                </TooltipTrigger>
                {!isMobile && <TooltipContent side="top">Sign out</TooltipContent>}
              </Tooltip>
            </div>
          </div>
        </SidebarFooter>

        <SidebarRail />
      </SidebarPrimitive>

      {production.dialog &&
        createPortal(
          <BusinessDialog
            title={
              production.dialog.mode === 'add'
                ? 'Add business'
                : `Rename "${production.dialog.business.name}"`
            }
            initial={production.dialog.mode === 'add' ? '' : production.dialog.business.name}
            confirmLabel={production.dialog.mode === 'add' ? 'Add business' : 'Rename'}
            onClose={() => production.setDialog(null)}
            onConfirm={(name) => confirmBusinessDialog(production, name)}
          />,
          document.body,
        )}
    </>
  );
}
