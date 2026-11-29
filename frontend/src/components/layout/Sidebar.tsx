import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AuthUser, Employee } from '../../types';
import {
  BarChart3,
  Bookmark,
  Boxes,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  Clock,
  Key,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  ShieldCheck,
  Umbrella,
  UserCog,
  UserRound,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import BusinessBar from '../../features/production/BusinessBar';
import BusinessDialog from '../../features/production/BusinessDialog';
import { confirmBusinessDialog } from '../../features/production/businessActions';
import { useProductionContext } from '../../features/production/ProductionContext';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/src/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { cn } from '@/src/lib/utils';

interface SidebarProps {
  onNavigate: (tabId: string) => void;
  activeTab: string;
  permissions: string[];
  user: AuthUser;
  employees: Employee[];
  onLogout: () => void;
  onChangePassword: () => void;
  onToast: (message: string) => void;
  unreadByTab?: Record<string, number>;
}

interface SearchItem {
  name: string;
  type: string;
  tab: string;
}

const QUEUE_BOARD_ROLES = ['Super Admin'];

const NAV_GROUPS: {
  section: string;
  items: { id: string; label: string; icon: React.ReactNode; permissions: string[]; roles?: string[] }[];
}[] = [
  {
    section: 'Main Menu',
    items: [
      { id: 'profile', label: 'My Profile', icon: <UserRound />, permissions: [] },
      { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 />, permissions: ['dashboard:view'] },
      { id: 'projects', label: 'Projects', icon: <Layers />, permissions: ['projects:view'] },
      { id: 'production', label: 'Production', icon: <Layers />, permissions: ['production:view'] },
      { id: 'inventory', label: 'Inventory', icon: <Boxes />, permissions: ['inventory:view'] },
      { id: 'notes', label: 'Notes', icon: <Bookmark />, permissions: ['notes:view'] },
      { id: 'chat', label: 'Group Chat', icon: <MessageSquare />, permissions: ['chat:manage'] },
    ],
  },
  {
    section: 'Workforce Modules',
    items: [
      { id: 'roster', label: 'Employee Roster', icon: <Calendar />, permissions: ['rosters:view'] },
      { id: 'attendance', label: 'Attendance Check-In', icon: <Clock />, permissions: ['attendance:view'] },
      { id: 'departments', label: 'Departments', icon: <Building2 />, permissions: ['departments:view'] },
      { id: 'leave', label: 'Leave Management', icon: <Umbrella />, permissions: ['leaves:view'] },
      { id: 'calendar', label: 'Company Calendar', icon: <Calendar />, permissions: [] },
      { id: 'onboarding', label: 'Employee Onboarding', icon: <Users />, permissions: ['onboarding:manage'] },
      { id: 'offboarding', label: 'Exit / Offboarding', icon: <LogOut />, permissions: ['offboarding:view'] },
      { id: 'recruitment', label: 'Recruitment & Job Apps', icon: <Briefcase />, permissions: ['recruitment:view'] },
    ],
  },
  {
    section: 'Access Control',
    items: [
      { id: 'team', label: 'User Management', icon: <UserCog />, permissions: ['users:view'] },
      { id: 'roles', label: 'Roles & Permissions', icon: <ShieldCheck />, permissions: ['roles:view'] },
      { id: 'permissions', label: 'Permission Catalog', icon: <Shield />, permissions: ['roles:view'] },
      { id: 'calendar-admin', label: 'Calendar Administration', icon: <Calendar />, permissions: ['leaves:approve'] },
      { id: 'mcp', label: 'MCP Integrations', icon: <KeyRound />, permissions: ['mcp:manage'] },
      { id: 'broadcast', label: 'Send Notification', icon: <Megaphone />, permissions: ['notifications:manage'] },
      { id: 'queues', label: 'Queue Dashboard', icon: <Workflow />, permissions: [], roles: QUEUE_BOARD_ROLES },
    ],
  },
];

const MENU_ITEM_CLASS = cn(
  'relative h-9 rounded-[8px] px-2.5 text-[13px] font-medium text-slate-600',
  'group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:px-0',
  'hover:bg-slate-100/80 hover:text-slate-900',
  'data-[active=true]:bg-teal-50 data-[active=true]:text-teal-900 data-[active=true]:font-semibold',
  'data-[active=true]:hover:bg-teal-50 data-[active=true]:hover:text-teal-900',
  '[&>svg]:text-slate-400 [&>svg]:transition-colors',
  'data-[active=true]:[&>svg]:text-teal-700',
  'before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-[3px] before:rounded-full before:bg-teal-700 before:opacity-0 before:transition-opacity',
  'data-[active=true]:before:opacity-100',
  'group-data-[collapsible=icon]:before:hidden',
);

export default function Sidebar({
  onNavigate,
  activeTab,
  permissions,
  user,
  employees,
  onLogout,
  onChangePassword,
  onToast,
  unreadByTab = {},
}: SidebarProps) {
  const { open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const isExpanded = isMobile ? openMobile : open;

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [productionOpen, setProductionOpen] = useState(activeTab === 'production');
  const production = useProductionContext();

  useEffect(() => {
    if (activeTab === 'production') setProductionOpen(true);
  }, [activeTab]);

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

  // Dynamic search data matching pages, employees, and projects
  const searchItems: SearchItem[] = [
    { name: 'My Profile', type: 'Page', tab: 'profile' },
    { name: 'Dashboard', type: 'Page', tab: 'dashboard' },
    { name: 'Employee Roster', type: 'Page', tab: 'roster' },
    { name: 'Attendance Check-In', type: 'Page', tab: 'attendance' },
    { name: 'Leave Management', type: 'Page', tab: 'leave' },
    { name: 'Company Calendar', type: 'Page', tab: 'calendar' },
    { name: 'Calendar Administration', type: 'Page', tab: 'calendar-admin' },
    { name: 'Employee Onboarding', type: 'Page', tab: 'onboarding' },
    { name: 'Exit / Offboarding', type: 'Page', tab: 'offboarding' },
    { name: 'Recruitment & Job Apps', type: 'Page', tab: 'recruitment' },
    { name: 'Projects', type: 'Page', tab: 'projects' },
    { name: 'Production', type: 'Page', tab: 'production' },
    { name: 'Inventory Management', type: 'Page', tab: 'inventory' },
    { name: 'Notes', type: 'Page', tab: 'notes' },
    { name: 'Group Chat', type: 'Page', tab: 'chat' },
    { name: 'User Management', type: 'Page', tab: 'team' },
    { name: 'Roles & Permissions', type: 'Page', tab: 'roles' },
    { name: 'Permission Catalog', type: 'Page', tab: 'permissions' },
    { name: 'MCP Integrations', type: 'Page', tab: 'mcp' },
    { name: 'Send Notification', type: 'Page', tab: 'broadcast' },
    ...(QUEUE_BOARD_ROLES.includes(user.role)
      ? [{ name: 'Queue Dashboard', type: 'Page', tab: 'queues' }]
      : []),
    ...employees.map((e) => ({
      name: `${e.firstName} ${e.lastName} (${e.designation})`,
      type: 'Employee',
      tab: 'roster',
    })),
    { name: 'Figma Design System', type: 'Project', tab: 'projects' },
    { name: 'Keep React', type: 'Project', tab: 'projects' },
    { name: 'Static Mania', type: 'Project', tab: 'projects' },
  ];

  const filteredSearch = searchItems.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.type.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const navigateTo = (tab: string) => {
    onNavigate(tab);
    if (isMobile) setOpenMobile(false);
  };

  const handleSelectItem = (item: SearchItem) => {
    navigateTo(item.tab);
    setSearchQuery('');
    setShowSearchDropdown(false);
    setHighlightedIndex(null);
    onToast(`Navigated to ${item.name}`);
  };

  return (
    <>
      <SidebarPrimitive
        id="docked-navigation-sidebar"
        collapsible="icon"
        className="border-sidebar-border"
      >
        {/* Brand + search */}
        <SidebarHeader className="gap-0 border-b border-sidebar-border p-2">
          <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/Taskmandu-logo.png"
                alt="Taskmandu logo"
                className="h-8 w-8 shrink-0 rounded-[8px] object-cover shadow-sm"
              />
              <div className="truncate group-data-[collapsible=icon]:hidden">
                <p className="text-[13px] font-bold leading-tight tracking-tight text-slate-900">
                  Taskmandu
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Workspace
                </p>
              </div>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  id="sidebar-toggle-btn"
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={toggleSidebar}
                  className="h-7 w-7 shrink-0 rounded-[6px] text-slate-400 hover:bg-slate-100 hover:text-slate-700 group-data-[collapsible=icon]:mx-auto"
                  aria-label={isExpanded ? 'Collapse menu' : 'Expand menu'}
                >
                  {isExpanded ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeftOpen className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              {!isMobile && (
                <TooltipContent side="right">
                  {isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
                </TooltipContent>
              )}
            </Tooltip>
          </div>

          <div className="relative mt-2 group-data-[collapsible=icon]:hidden" ref={searchBoxRef}>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search workspace…"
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
              className="h-9 rounded-[8px] border-slate-200 bg-slate-50/70 pl-8 pr-14 text-[12px] font-medium text-slate-700 placeholder:text-slate-400 focus-visible:border-teal-700 focus-visible:ring-teal-700"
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
                className="absolute right-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-[5px] text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </Button>
            ) : (
              <Badge
                variant="secondary"
                className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 rounded-[4px] border-0 bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-slate-500"
              >
                ⌘K
              </Badge>
            )}

            {/* Floating search dropdown */}
            {showSearchDropdown && searchQuery && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-[10px] border border-slate-200 bg-white p-1.5 shadow-lg">
                <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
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
                        'h-8 w-full justify-between gap-2 rounded-[6px] px-2 text-[12px] font-medium text-slate-600',
                        idx === highlightedIndex &&
                          'bg-teal-50 text-teal-900 hover:bg-teal-50 hover:text-teal-900',
                      )}
                    >
                      <span className="truncate">{item.name}</span>
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-[4px] border-0 bg-slate-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-slate-500"
                      >
                        {item.type}
                      </Badge>
                    </Button>
                  ))
                ) : (
                  <div className="py-3 text-center text-[10px] font-medium text-slate-400">
                    No matches found
                  </div>
                )}
              </div>
            )}
          </div>
        </SidebarHeader>

        {/* Navigation */}
        <SidebarContent className="gap-0">
          {NAV_GROUPS.map((group, groupIdx) => (
            <React.Fragment key={group.section}>
              {groupIdx > 0 && (
                <SidebarSeparator className="mx-2 hidden group-data-[collapsible=icon]:block" />
              )}
              <SidebarGroup className="py-1">
                <SidebarGroupLabel className="h-7 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {group.section}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-0.5">
                    {group.items
                      .filter(
                        (tab) =>
                          (!tab.roles || tab.roles.includes(user.role)) &&
                          (tab.permissions.length === 0 ||
                            user.role === 'Super Admin' ||
                            (tab.id === 'inventory' && ['Super Admin', 'HR', 'Manager'].includes(user.role)) ||
                            tab.permissions.some((p) => permissions.includes(p))),
                      )
                      .map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                          <React.Fragment key={tab.id}>
                            <SidebarMenuItem>
                              <SidebarMenuButton
                                isActive={isActive}
                                tooltip={tab.label}
                                onClick={() => {
                                  if (tab.id === 'production') setProductionOpen(true);
                                  navigateTo(tab.id);
                                }}
                                aria-current={isActive ? 'page' : undefined}
                                className={MENU_ITEM_CLASS}
                              >
                                {tab.icon}
                                <span className="group-data-[collapsible=icon]:hidden">
                                  {tab.label}
                                </span>
                                {(unreadByTab[tab.id] ?? 0) > 0 && (
                                  <span
                                    className="absolute right-2 top-1/2 flex h-4 min-w-4 -translate-y-1/2 items-center justify-center rounded-full bg-teal-700 px-1 text-[9px] font-black leading-none text-white ring-2 ring-white group-data-[collapsible=icon]:right-1 group-data-[collapsible=icon]:top-1"
                                    aria-label={`${unreadByTab[tab.id]} unread`}
                                  >
                                    {(unreadByTab[tab.id] ?? 0) > 99 ? '99+' : unreadByTab[tab.id]}
                                  </span>
                                )}
                              </SidebarMenuButton>

                              {tab.id === 'production' && (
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
                                  className="right-1 top-1.5 h-6 w-6 rounded-[5px] text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                                >
                                  <ChevronDown
                                    className={cn(
                                      'transition-transform',
                                      productionOpen ? '' : '-rotate-90',
                                    )}
                                  />
                                </SidebarMenuAction>
                              )}
                              {tab.id === 'production' && productionOpen && (
                                <div
                                  id="production-business-list"
                                  className="group-data-[collapsible=icon]:hidden"
                                >
                                  <div className="ml-5 mt-1 border-l border-slate-200 pb-1 pl-2">
                                    {production.loadingBusinesses ? (
                                      <div className="flex items-center gap-2 px-2 py-2 text-[11px] text-slate-400">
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
                                          production.setPendingDelete({ kind: 'business', business })
                                        }
                                      />
                                    )}
                                  </div>
                                </div>
                              )}
                            </SidebarMenuItem>
                          </React.Fragment>
                        );
                      })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </React.Fragment>
          ))}
        </SidebarContent>

        {/* Active user + account actions */}
        <SidebarFooter className="border-t border-sidebar-border p-2">
          <div className="flex items-center gap-2 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1">
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] p-1 text-left transition-colors hover:bg-slate-50 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center"
              title="My Profile"
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-8 w-8 shrink-0 rounded-[8px] object-cover ring-1 ring-slate-200 transition group-hover:ring-teal-200"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-teal-50 text-[11px] font-bold text-teal-800 ring-1 ring-teal-100 transition group-hover:bg-teal-100">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
              )}
              <div className="truncate text-left leading-tight group-data-[collapsible=icon]:hidden">
                <p className="truncate text-[12px] font-semibold text-slate-900">{user.name}</p>
                <p className="truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {user.role}
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-0.5 group-data-[collapsible=icon]:flex-col">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onChangePassword}
                    className="h-7 w-7 rounded-[6px] text-slate-400 hover:bg-teal-50 hover:text-teal-800"
                    aria-label="Change password"
                  >
                    <Key className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                {!isMobile && <TooltipContent side="right">Change password</TooltipContent>}
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onLogout}
                    className="h-7 w-7 rounded-[6px] text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                {!isMobile && <TooltipContent side="right">Sign out</TooltipContent>}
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
