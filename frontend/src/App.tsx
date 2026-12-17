import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Role, AuthUser } from './types';
import { APP_ROUTES, resolveRouteTitle, routeByTab } from './constants/routes';
import { todayStr } from './utils/date';
import { useWorkspaceData } from './hooks/useWorkspaceData';
import { useDocumentTitle } from './hooks/useDocumentTitle';
import { useNotificationSocket } from './hooks/useNotificationSocket';

import AuthModule from './features/auth/AuthModule';
import ResetPasswordModule from './features/auth/ResetPasswordModule';
import TeamModule from './features/team/TeamModule';
import RolesModule from './features/roles/RolesModule';
import PermissionsCatalog from './features/roles/PermissionsCatalog';
import InviteAcceptModule from './features/invite/InviteAcceptModule';
import RosterModule from './features/roster/RosterModule';
import AttendanceModule from './features/attendance/AttendanceModule';
import DepartmentModule from './features/departments/DepartmentModule';
import OnboardingModule from './features/onboarding/OnboardingModule';
import OnboardingDecisionModule from './features/onboarding/OnboardingDecisionModule';
import OffboardingModule from './features/offboarding/OffboardingModule';
import ProjectListPage from './features/project/ProjectListPage';
import ProductionModule from './features/production/ProductionModule';
import { ProductionProvider } from './features/production/ProductionContext';
import ProjectBoardPage from './features/project/ProjectBoardPage';
import ProjectsModule from './features/project/ProjectsModule';
import TaskDetailPage from './features/project/TaskDetailPage';
import DashboardModule from './features/dashboard/DashboardModule';
import RecruitmentModule from './features/recruitment/RecruitmentModule';
import ReportsModule from './features/report/ReportsModule';
import LeaveModule from './features/leave/LeaveModule';
import InventoryModule from './features/inventory/InventoryModule';
import CalendarModule from './features/leave/CalendarModule';
import CalendarAdminModule from './features/leave/CalendarAdminModule';
import NotesModule from './features/notes/NotesModule';
import ChatModule from './features/chat/ChatModule';
import ToastHost from './components/ToastHost';
import ConfirmHost from './components/ConfirmHost';
import ChangePasswordModal from './components/ChangePasswordModal';
import InviteModalWithRoles from './components/InviteModalWithRoles';
import PermissionGate from './components/PermissionGate';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import { SidebarProvider } from '@/src/components/ui/sidebar';

import { clearSession, getStoredUser, logout as apiLogout, me, updateStoredUser } from './services/auth';
import { getNotificationPreferences } from './services/notification';
import { AUTH_EXPIRED_EVENT, getAccessToken } from './services/http';
import { toast } from './services/toast';
import { openQueueBoard } from './services/queueBoard';
import { Shield, Sparkles } from 'lucide-react';
import ProfileModule from './features/profile/ProfileModule';
import NotificationPreferences from './features/notification/NotificationPreferences';
import NotificationComposer from './features/notification/NotificationComposer';
import McpIntegrationsModule from './features/mcp/McpIntegrationsModule';
import { getStoredChatUnreadCount } from './services/chatUnread';

export default function App() {
  // Session / Authentication state variables
  const [sessionStatus, setSessionStatus] = useState<'restoring' | 'authenticated' | 'unauthenticated'>(
    'restoring',
  );
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getStoredUser());
  const [currentRole, setCurrentRole] = useState<Role>(() => getStoredUser()?.role ?? 'Super Admin');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('taskmandu_sidebar_expanded_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const handleSidebarExpandedChange = useCallback((nextOpen: boolean) => {
    setIsSidebarExpanded(nextOpen);
    try {
      localStorage.setItem('taskmandu_sidebar_expanded_v1', String(nextOpen));
    } catch {
      // Ignore storage errors
    }
  }, []);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Per-route document title (must run before early returns)
  const pageTitle = resolveRouteTitle(location.pathname);
  const matchedRoute = APP_ROUTES.find(
    (r) => location.pathname === r.path || location.pathname.startsWith(`${r.path}/`),
  );
  useDocumentTitle(pageTitle ?? matchedRoute?.label ?? null);

  // All workspace data + CRUD handlers live in this hook
  const workspace = useWorkspaceData(
    sessionStatus === 'authenticated',
    currentUser?.permissions ?? [],
  );
  const [chatUnreadCount, setChatUnreadCount] = useState(() => getStoredChatUnreadCount(currentUser?.id ?? ''));

  useEffect(() => {
    if (!currentUser?.id) return;
    setChatUnreadCount(getStoredChatUnreadCount(currentUser.id));
    const handleChatUnread = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      setChatUnreadCount(Math.max(0, Number(detail?.count) || 0));
    };
    window.addEventListener('taskmandu:chat-unread', handleChatUnread);
    return () => window.removeEventListener('taskmandu:chat-unread', handleChatUnread);
  }, [currentUser?.id]);

  const unreadByTab = useMemo(() => {
    const counts: Record<string, number> = {};
    const add = (tab: string, amount = 1) => { counts[tab] = (counts[tab] ?? 0) + amount; };
    workspace.notifications.filter((notification) => !notification.read).forEach((notification) => {
      const link = notification.link ?? '';
      if (link.startsWith('/chat')) add('chat');
      else if (link.startsWith('/leave')) add('leave');
      else if (link.startsWith('/attendance')) add('attendance');
      else if (link.startsWith('/roster')) add('roster');
      else if (link.startsWith('/projects')) add('projects');
      else if (link.startsWith('/onboarding')) add('onboarding');
      else if (link.startsWith('/offboarding')) add('offboarding');
      else if (link.startsWith('/recruitment')) add('recruitment');
      else if (notification.type === 'leave') add('leave');
      else if (notification.type === 'attendance') add('attendance');
      else if (notification.type === 'shift') add('roster');
      else if (notification.type === 'task') add('projects');
      else if (notification.type === 'hr') add('team');
    });
    if (chatUnreadCount > 0) counts.chat = Math.max(counts.chat ?? 0, chatUnreadCount);
    return counts;
  }, [chatUnreadCount, workspace.notifications]);

  // Live in-app notifications over websocket + notification sound preference
  const [notifSoundEnabled, setNotifSoundEnabled] = useState(true);

  useEffect(() => {
    if (sessionStatus !== 'authenticated') return;
    let cancelled = false;
    void getNotificationPreferences()
      .then((prefs) => {
        if (!cancelled) setNotifSoundEnabled(prefs.soundEnabled !== false);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);

  useNotificationSocket({
    onNotification: workspace.addNotificationFromWs,
    onNotificationRead: workspace.markNotificationReadFromWs,
    onNotificationCleared: workspace.clearNotificationsFromWs,
    enabled: sessionStatus === 'authenticated',
    soundEnabled: notifSoundEnabled,
  });

  const handleSidebarNav = (tabId: string) => {
    if (window.innerWidth < 1024) setIsSidebarExpanded(false);
    void workspace.handleMarkNotificationsReadForTab(tabId);
    if (tabId === 'queues') {
      void openQueueBoard();
      return;
    }
    navigate(routeByTab[tabId]?.path ?? '/dashboard');
  };

  const showToast = (message: string, duration = 2500) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(null), duration);
  };

  // Authenticate Success Callback
  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
    setSessionStatus('authenticated');

    if (!user.permissions?.includes('dashboard:view')) {
      navigate('/attendance');
    } else {
      navigate('/dashboard');
    }
  };

  // Restore persisted session on boot (validates access token, refreshes if needed)
  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      if (!getAccessToken()) {
        if (!cancelled) setSessionStatus('unauthenticated');
        return;
      }
      try {
        const user = await me();
        if (cancelled) return;
        setCurrentUser(user);
        setCurrentRole(user.role);
        setSessionStatus('authenticated');
      } catch {
        clearSession();
        if (!cancelled) {
          setCurrentUser(null);
          setSessionStatus('unauthenticated');
        }
      }
    };

    void restoreSession();

    const onAuthExpired = () => {
      clearSession();
      setCurrentUser(null);
      setCurrentRole('Super Admin');
      setSessionStatus('unauthenticated');
      toast.error('Your session has expired. Please sign in again.');
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);

    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);
    };
  }, []);

  // Sign out / Log out trigger
  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('wms_refresh_token');
    await apiLogout(refreshToken);
    clearSession();
    setCurrentUser(null);
    setCurrentRole('Super Admin');
    setSessionStatus('unauthenticated');
    navigate('/');
    toast.info('You have been signed out.');
  };

  const resetMatch = location.pathname.match(/^\/reset-password\/([a-f0-9]{64})$/);
  if (resetMatch) {
    const proceedToLogin = () => {
      setSessionStatus('unauthenticated');
      navigate('/', { replace: true });
    };
    return (
      <>
        <ResetPasswordModule token={resetMatch[1]} onProceedToLogin={proceedToLogin} />
        <ToastHost />
      </>
    );
  }

  // Public invitation accept/reject screen (e.g. /invite/<token>)
  const inviteMatch = location.pathname.match(/^\/invite\/([a-f0-9]{64})$/);
  if (inviteMatch) {
    const proceedToLogin = () => {
      window.history.replaceState({}, '', '/');
      if (getAccessToken()) {
        setSessionStatus('authenticated');
        navigate('/dashboard');
      } else {
        setSessionStatus('unauthenticated');
      }
    };
    return (
      <>
        <InviteAcceptModule token={inviteMatch[1]} onProceedToLogin={proceedToLogin} />
        <ToastHost />
      </>
    );
  }

  // Public onboarding decision screen (accept) e.g. /onboarding/decision/<token>
  const onboardingDecisionMatch = location.pathname.match(/^\/onboarding\/decision\/([a-f0-9]{64})$/);
  if (onboardingDecisionMatch) {
    const proceedToLogin = () => {
      window.history.replaceState({}, '', '/');
      if (getAccessToken()) {
        setSessionStatus('authenticated');
        navigate('/dashboard');
      } else {
        setSessionStatus('unauthenticated');
      }
    };
    return (
      <>
        <OnboardingDecisionModule
          token={onboardingDecisionMatch[1]}
          onProceedToLogin={proceedToLogin}
        />
        <ToastHost />
      </>
    );
  }

  if (sessionStatus === 'restoring') {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center gap-4 p-4">
        <div className="h-14 w-14 bg-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-600/20 animate-pulse">
          <Shield className="w-7 h-7 text-white" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-black text-slate-900 uppercase tracking-tight">Taskmandu</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            Restoring your session…
          </p>
        </div>
        <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (sessionStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <AuthModule onLoginSuccess={handleLoginSuccess} />
        </div>
        <ToastHost />
      </div>
    );
  }

  const currentUserNonNull = currentUser!;

  // Permission set driving sidebar visibility
  const effectivePermissions: string[] = [
    ...(currentUserNonNull.permissions ?? []),
    ...(currentUserNonNull.role === 'Super Admin'
      ? ['inventory:view', 'inventory:create', 'inventory:update', 'inventory:delete']
      : ['HR', 'Manager'].includes(currentUserNonNull.role)
      ? ['inventory:view', 'inventory:create', 'inventory:update']
      : []),
  ];

  // Current route (tab) derived from the URL path
  const activeTab = APP_ROUTES.find(
    (r) => location.pathname === r.path || location.pathname.startsWith(`${r.path}/`),
  )?.id ?? 'dashboard';
  const activeTabLabel = routeByTab[activeTab]?.label ?? 'Dashboard';
  const isFullBleedChat = activeTab === 'chat';
  return (
    <ProductionProvider user={currentUserNonNull} canManage={effectivePermissions.includes('production:manage')} enabled={effectivePermissions.includes('production:view')} active={activeTab === 'production'}>
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col font-sans">
      {/* Primary Navigation Shell */}
      <SidebarProvider
        open={isSidebarExpanded}
        onOpenChange={handleSidebarExpandedChange}
        className="flex-1 flex flex-col lg:flex-row lg:items-stretch"
      >
        <Sidebar
          onNavigate={handleSidebarNav}
          onOpenNotificationPrefs={() => navigate('/notifications/preferences')}
          activeTab={activeTab}
          permissions={effectivePermissions}
          user={currentUserNonNull}
          employees={workspace.employees}
          onLogout={() => void handleLogout()}
          onChangePassword={() => setShowChangePassword(true)}
          onToast={showToast}
          unreadByTab={unreadByTab}
        />

        {/* Content Panel Area - Pristine Light Theme Style */}
        <div
          className={
            isFullBleedChat
              ? 'flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-white'
              : 'min-w-0 flex-1 bg-[#F9F9FB] overflow-y-auto'
          }
        >
          <Topbar
            title={activeTabLabel}
            notifications={workspace.notifications}
            onMarkAllRead={workspace.handleMarkAllNotsRead}
            onClearAll={workspace.handleClearAllNots}
            onMarkNotRead={workspace.handleMarkNotAsRead}
            onDeleteNotification={workspace.handleDeleteNotification}
            onOpenNotificationPrefs={() => navigate('/notifications/preferences')}
            onNavigateChat={() => navigate('/chat')}
            canInvite={effectivePermissions.includes('users:invite')}
            onInvite={() => setShowInviteModal(true)}
            onToast={showToast}
          />

          {/* Module Router View */}
          <div className={isFullBleedChat ? 'min-h-0 flex-1 overflow-hidden p-0 m-0' : 'px-4 py-4 lg:px-5 lg:py-5'}>
            <Routes>
              <Route
                path="/notifications/preferences"
                element={<NotificationPreferences />}
              />

              <Route
                path="/notifications/send"
                element={
                  <PermissionGate permissions={['notifications:manage']} effectivePermissions={effectivePermissions}>
                    <NotificationComposer />
                  </PermissionGate>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProfileModule
                    user={currentUserNonNull}
                    employees={workspace.employees}
                    onUserUpdated={(user) => {
                      setCurrentUser(user);
                      setCurrentRole(user.role);
                      updateStoredUser(user);
                    }}
                  />
                }
              />

              <Route
                path="/dashboard"
                element={
                  <PermissionGate permissions={['dashboard:view']} effectivePermissions={effectivePermissions}>
                    <DashboardModule
                      employees={workspace.employees}
                      rosters={workspace.rosters}
                      attendances={workspace.attendances}
                      tasks={workspace.tasks}
                      currentRole={currentRole}
                      jobApplications={workspace.jobApplications}
                      upcomingInterviews={workspace.upcomingInterviews}
                      leaveRequests={workspace.leaveRequests}
                      currentUserName={currentUserNonNull.name}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      onNavigateTab={(tabId) => navigate(routeByTab[tabId]?.path ?? '/dashboard')}
                      onViewRecruitment={() => navigate('/recruitment')}
                      onCheckIn={workspace.handleCheckIn}
                      onCheckOut={workspace.handleCheckOut}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/recruitment"
                element={
                  <PermissionGate permissions={['recruitment:view']} effectivePermissions={effectivePermissions}>
                    <RecruitmentModule
                      jobApplications={workspace.jobApplications}
                      upcomingInterviews={workspace.upcomingInterviews}
                      jobs={workspace.jobs}
                      currentRole={currentRole}
                      onAddApplication={workspace.handleAddApplication}
                      onUpdateApplication={workspace.handleUpdateApplication}
                      onDeleteApplication={workspace.handleDeleteApplication}
                      onAddInterview={workspace.handleAddInterview}
                      onUpdateInterview={workspace.handleUpdateInterview}
                      onDeleteInterview={workspace.handleDeleteInterview}
                      onAddJob={workspace.handleAddJob}
                      onUpdateJob={workspace.handleUpdateJob}
                      onDeleteJob={workspace.handleDeleteJob}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/roster"
                element={
                  <PermissionGate permissions={['rosters:view']} effectivePermissions={effectivePermissions}>
                    <RosterModule
                      rosters={workspace.rosters}
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      departments={workspace.departments}
                      onAddRoster={workspace.handleAddRoster}
                      onCopyRoster={workspace.handleCopyRoster}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/attendance"
                element={
                  <PermissionGate permissions={['attendance:view']} effectivePermissions={effectivePermissions}>
                    <AttendanceModule
                      attendances={workspace.attendances}
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      todayDate={todayStr()}
                      effectivePermissions={effectivePermissions}
                      onCheckIn={workspace.handleCheckIn}
                      onCheckOut={workspace.handleCheckOut}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/departments"
                element={
                  <PermissionGate permissions={['departments:view']} effectivePermissions={effectivePermissions}>
                    <DepartmentModule
                      canManage={effectivePermissions.includes('departments:manage')}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/inventory"
                element={
                  <PermissionGate permissions={['inventory:view']} effectivePermissions={effectivePermissions}>
                    <InventoryModule effectivePermissions={effectivePermissions} />
                  </PermissionGate>
                }
              />

              <Route
                path="/leave"
                element={
                  <PermissionGate permissions={['leaves:view']} effectivePermissions={effectivePermissions}>
                    <LeaveModule
                      leaveRequests={workspace.leaveRequests}
                      employees={workspace.employees}
                      canApprove={effectivePermissions.includes('leaves:approve')}
                      canManageHolidayStatus={
                        effectivePermissions.includes('holiday:office-toggle') ||
                        effectivePermissions.includes('holiday:manage')
                      }
                      currentEmployeeId={currentUserNonNull.employeeId}
                      currentUserId={currentUserNonNull.id}
                      onAddLeaveRequest={workspace.handleAddLeaveRequest}
                      onActionLeaveRequest={workspace.handleActionLeaveRequest}
                      onRequestLeaveCorrection={workspace.handleRequestLeaveCorrection}
                      onActionLeaveCorrection={workspace.handleActionLeaveCorrection}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/calendar"
                element={
                  <CalendarModule
                    enableLeaveSelection={false}
                    employees={workspace.employees}
                    canFilterByStaff={
                      effectivePermissions.includes('leaves:approve') ||
                      effectivePermissions.includes('holiday:manage') ||
                      effectivePermissions.includes('holiday:office-toggle') ||
                      ['Super Admin', 'HR', 'Manager'].includes(currentUserNonNull.role)
                    }
                    canManageHolidayStatus={
                      effectivePermissions.includes('holiday:office-toggle') ||
                      effectivePermissions.includes('holiday:manage')
                    }
                  />
                }
              />

              <Route
                path="/admin/company-calendar"
                element={
                  <PermissionGate
                    permissions={['leaves:approve', 'holiday:manage', 'holiday:office-toggle']}
                    effectivePermissions={effectivePermissions}
                  >
                    <CalendarAdminModule employees={workspace.employees} />
                  </PermissionGate>
                }
              />

              <Route
                path="/projects"
                element={
                  <PermissionGate permissions={['projects:view']} effectivePermissions={effectivePermissions}>
                    <ProjectListPage
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentUserId={currentUserNonNull.id}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      currentUserName={currentUserNonNull.name}
                      onAddNotification={workspace.addNotification}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/production"
                element={
                  <PermissionGate permissions={['production:view']} effectivePermissions={effectivePermissions}>
                    <ProductionModule
                      canManage={effectivePermissions.includes('production:manage')}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/projects/:projectId"
                element={
                  <PermissionGate permissions={['projects:view']} effectivePermissions={effectivePermissions}>
                    <ProjectsModule
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentUserId={currentUserNonNull.id}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      currentUserName={currentUserNonNull.name}
                      onAddNotification={workspace.addNotification}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/projects/:projectId/board"
                element={
                  <PermissionGate permissions={['projects:view']} effectivePermissions={effectivePermissions}>
                    <ProjectBoardPage
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentUserId={currentUserNonNull.id}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      currentUserName={currentUserNonNull.name}
                      permissions={effectivePermissions}
                      onAddNotification={workspace.addNotification}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/projects/:projectId/tasks/:taskId"
                element={
                  <PermissionGate permissions={['projects:view']} effectivePermissions={effectivePermissions}>
                    <TaskDetailPage
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentUserId={currentUserNonNull.id}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      currentUserName={currentUserNonNull.name}
                      onAddNotification={workspace.addNotification}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/onboarding"
                element={
                  <PermissionGate permissions={['onboarding:manage']} effectivePermissions={effectivePermissions}>
                    <OnboardingModule
                      onboardings={workspace.onboardings}
                      employees={workspace.employees}
                      currentRole={currentRole}
                      departments={workspace.departments}
                      onUpdateOnboarding={workspace.handleUpdateOnboarding}
                      onAddOnboarding={workspace.handleAddOnboarding}
                      onActivateEmployee={workspace.handleActivateEmployee}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/offboarding"
                element={
                  <PermissionGate permissions={['offboarding:view']} effectivePermissions={effectivePermissions}>
                    <OffboardingModule
                      offboardings={workspace.offboardings}
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentEmployeeId={currentUserNonNull.employeeId}
                      onUpdateOffboarding={workspace.handleUpdateOffboarding}
                      onAddOffboarding={workspace.handleAddOffboarding}
                      onArchiveEmployee={workspace.handleArchiveEmployee}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/reports"
                element={
                  <PermissionGate permissions={['reports:view']} effectivePermissions={effectivePermissions}>
                    <ReportsModule
                      employees={workspace.employees}
                      rosters={workspace.rosters}
                      attendances={workspace.attendances}
                      tasks={workspace.tasks}
                      onboardings={workspace.onboardings}
                      offboardings={workspace.offboardings}
                      currentRole={currentRole}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/notes"
                element={
                  <PermissionGate permissions={['notes:view']} effectivePermissions={effectivePermissions}>
                    <NotesModule currentRole={currentRole} currentUserName={currentUserNonNull.name} currentUserId={currentUserNonNull.id} />
                  </PermissionGate>
                }
              />

              <Route
                path="/chat"
                element={
                  <PermissionGate permissions={['chat:manage']} effectivePermissions={effectivePermissions}>
                    <ChatModule
                      employees={workspace.employees}
                      currentRole={currentRole}
                      currentUserId={currentUserNonNull.id}
                      currentUserName={currentUserNonNull.name}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/users"
                element={
                  <PermissionGate permissions={['users:view']} effectivePermissions={effectivePermissions}>
                    <TeamModule
                      canInvite={effectivePermissions.includes('users:invite')}
                      canUpdateUser={effectivePermissions.includes('users:update')}
                      canDeleteUser={effectivePermissions.includes('users:delete')}
                      canViewEmployee={effectivePermissions.includes('employees:view')}
                      canUpdateEmployee={effectivePermissions.includes('employees:update')}
                      currentUserId={currentUserNonNull.id}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/roles"
                element={
                  <PermissionGate permissions={['roles:view']} effectivePermissions={effectivePermissions}>
                    <RolesModule
                      canCreate={effectivePermissions.includes('roles:create')}
                      canUpdate={effectivePermissions.includes('roles:update')}
                      canDelete={effectivePermissions.includes('roles:delete')}
                    />
                  </PermissionGate>
                }
              />

              <Route
                path="/permissions"
                element={
                  <PermissionGate permissions={['roles:view']} effectivePermissions={effectivePermissions}>
                    <PermissionsCatalog />
                  </PermissionGate>
                }
              />

              <Route
                path="/mcp"
                element={
                  <PermissionGate permissions={['mcp:manage']} effectivePermissions={effectivePermissions}>
                    <McpIntegrationsModule />
                  </PermissionGate>
                }
              />

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </div>
      </SidebarProvider>

      {/* Invite Member Modal (real API invitation with role assignment) */}
      {showInviteModal && (
        <InviteModalWithRoles onClose={() => setShowInviteModal(false)} onInvited={() => setShowInviteModal(false)} />
      )}

      {/* Dynamic Toast Notifications */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-fadeIn bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 border border-slate-850 text-xs font-bold">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Global toast host (API errors, auth events, success confirmations) */}
      <ToastHost />

      {/* Global confirmation dialog (replaces window.confirm for destructive actions) */}
      <ConfirmHost />

      {/* Change Password Modal */}
      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
    </div>
    </ProductionProvider>
  );
}
