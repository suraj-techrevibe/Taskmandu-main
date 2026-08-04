import React, { useState, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Role, AuthUser, Employee, Roster, Attendance, OnboardingProfile, OffboardingProfile, Task, SystemNotification, LeaveRequest, JobApplication, UpcomingInterview } from './types';
import {
  DEFAULT_EMPLOYEES,
  DEFAULT_ROSTERS,
  DEFAULT_ATTENDANCE,
  DEFAULT_ONBOARDINGS,
  DEFAULT_OFFBOARDINGS,
  DEFAULT_TASKS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_LEAVE_REQUESTS,
  DEFAULT_JOB_APPLICATIONS,
  DEFAULT_UPCOMING_INTERVIEWS
} from './constants/data';

import AuthModule from './features/auth/AuthModule';
import LandingPage from './features/auth/LandingPage';
import TeamModule from './features/team/TeamModule';
import RolesModule from './features/roles/RolesModule';
import PermissionsCatalog from './features/roles/PermissionsCatalog';
import InviteAcceptModule from './features/invite/InviteAcceptModule';
import RosterModule from './features/roster/RosterModule';
import AttendanceModule from './features/attendance/AttendanceModule';
import OnboardingModule from './features/onboarding/OnboardingModule';
import OffboardingModule from './features/offboarding/OffboardingModule';
import ProjectsModule from './features/project/ProjectsModule';
import DashboardModule from './features/dashboard/DashboardModule';
import RecruitmentModule from './features/recruitment/RecruitmentModule';
import ReportsModule from './features/report/ReportsModule';
import LeaveModule from './features/leave/LeaveModule';
import NotesModule from './features/notes/NotesModule';
import ChatModule from './features/chat/ChatModule';
import NotificationCenter from './features/notification/NotificationCenter';
import ToastHost from './components/ToastHost';
import ChangePasswordModal from './components/ChangePasswordModal';
import InviteMemberModal from './components/InviteMemberModal';
import { clearSession, getStoredUser, logout as apiLogout, me } from './services/auth';
import { AUTH_EXPIRED_EVENT, getAccessToken } from './services/http';
import { listRoles } from './services/access';
import { listEmployees } from './services/employee';
import * as attendanceApi from './services/attendance';
import * as leaveApi from './services/leave';
import * as rosterApi from './services/roster';
import * as notificationApi from './services/notification';
import * as onboardingApi from './services/onboarding';
import * as offboardingApi from './services/offboarding';
import * as recruitmentApi from './services/recruitment';
import * as taskApi from './services/task';
import type { RoleDef } from './types';
import { toast } from './services/toast';

const todayStr = (): string => new Date().toISOString().slice(0, 10);
const addDaysStr = (days: number): string => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

import {
  Users,
  Calendar,
  Clock,
  Briefcase,
  Layers,
  FileText,
  BarChart3,
  Bell,
  LogOut,
  Settings,
  HelpCircle,
  Umbrella,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  MessageSquare,
  Share2,
  PlusCircle,
  Sparkles,
  Bookmark,
  Mail,
  MoreHorizontal,
  Key,
  Shield,
  ShieldCheck,
  UserCog,
  UserRoundPlus
} from 'lucide-react';

interface AppRouteInfo {
  id: string;
  path: string;
  label: string;
  permissions: string[];
}

const APP_ROUTES: AppRouteInfo[] = [
  { id: 'dashboard', path: '/dashboard', label: 'Dashboard', permissions: ['dashboard:view'] },
  { id: 'projects', path: '/projects', label: 'Projects', permissions: ['tasks:view'] },
  { id: 'notes', path: '/notes', label: 'Notes', permissions: ['notes:view'] },
  { id: 'chat', path: '/chat', label: 'Group Chat', permissions: ['chat:manage'] },
  { id: 'reports', path: '/reports', label: 'Reports', permissions: ['reports:view'] },
  { id: 'roster', path: '/roster', label: 'Employee Roster', permissions: ['rosters:view'] },
  { id: 'attendance', path: '/attendance', label: 'Attendance Check-In', permissions: ['attendance:view'] },
  { id: 'leave', path: '/leave', label: 'Leave Management', permissions: ['leaves:view'] },
  { id: 'onboarding', path: '/onboarding', label: 'Employee Onboarding', permissions: ['onboarding:manage'] },
  { id: 'offboarding', path: '/offboarding', label: 'Exit / Offboarding', permissions: ['offboarding:view'] },
  { id: 'recruitment', path: '/recruitment', label: 'Recruitment & Job Apps', permissions: ['recruitment:view'] },
  { id: 'team', path: '/users', label: 'User Management', permissions: ['users:view'] },
  { id: 'roles', path: '/roles', label: 'Roles & Permissions', permissions: ['roles:view'] },
  { id: 'permissions', path: '/permissions', label: 'Permission Catalog', permissions: ['roles:view'] },
];

const routeByTab: Record<string, AppRouteInfo> = Object.fromEntries(APP_ROUTES.map((r) => [r.id, r]));

function PermissionGate({
  permissions,
  effectivePermissions,
  children,
}: {
  permissions: string[];
  effectivePermissions: string[];
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const allowed = permissions.some((p) => effectivePermissions.includes(p));

  if (!allowed) {
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-12 flex flex-col items-center justify-center text-center gap-4 shadow-xs">
        <div className="h-14 w-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
          <Shield className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-black text-slate-900">Access Denied</p>
          <p className="text-xs text-slate-500 font-semibold">
            Your role does not include the permission required to view this page.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-2 bg-teal-800 text-white text-xs font-black rounded-xl hover:bg-teal-900 transition cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  // Session / Authentication state variables
  const [sessionStatus, setSessionStatus] = useState<'restoring' | 'authenticated' | 'unauthenticated'>(
    'restoring',
  );
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getStoredUser());
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [authView, setAuthView] = useState<'landing' | 'login'>('landing');
  const navigate = useNavigate();
  const location = useLocation();

  // Core application states loaded from localStorage or seeded
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [onboardings, setOnboardings] = useState<OnboardingProfile[]>([]);
  const [offboardings, setOffboardings] = useState<OffboardingProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [jobApplications, setJobApplications] = useState<JobApplication[]>([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState<UpcomingInterview[]>([]);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const [currentRole, setCurrentRole] = useState<Role>(() => getStoredUser()?.role ?? 'Super Admin');
  const [showNotifications, setShowNotifications] = useState(false);
  const [overridePermissions, setOverridePermissions] = useState<string[] | null>(null);

  // Navbar & Navigation interactions states
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Authenticate Success Callback
  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
    setOverridePermissions(null);
    setSessionStatus('authenticated');
    setAuthView('landing');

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
      setAuthView('login');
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
    setAuthView('landing');
    navigate('/');
    toast.info('You have been signed out.');
  };

  // Server-backed data refresh (employees / attendance / leave requests)
  const refreshEmployees = async () => {
    try {
      const serverEmployees = await listEmployees(100);
      setEmployees((prev) => {
        const serverIds = new Set(serverEmployees.map((emp) => emp.id));
        const localOnly = prev.filter((emp) => !serverIds.has(emp.id));
        return [...localOnly, ...serverEmployees];
      });
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshAttendance = async () => {
    try {
      const records = await attendanceApi.listAttendances({ limit: 100 });
      setAttendances(records);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshLeaves = async () => {
    try {
      const requests = await leaveApi.listLeaves({ limit: 100 });
      setLeaveRequests(requests);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshRosters = async () => {
    try {
      const records = await rosterApi.listRosters({ limit: 100 });
      setRosters((prev) => {
        const serverIds = new Set(records.map((r) => r.id));
        const localOnly = prev.filter((r) => !serverIds.has(r.id));
        return [...localOnly, ...records];
      });
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  useEffect(() => {
    if (sessionStatus !== 'authenticated') return;
    void refreshEmployees();
    void refreshAttendance();
    void refreshLeaves();
    void refreshRosters();
    void refreshNotifications();
    void refreshOnboardings();
    void refreshOffboardings();
    void refreshRecruitment();
    void refreshTasks();
  }, [sessionStatus]);

  // Load and seed initial states
  useEffect(() => {
    const localEmployees = localStorage.getItem('wms_employees');
    const localRosters = localStorage.getItem('wms_rosters');
    const localAttendances = localStorage.getItem('wms_attendances');
    const localOnboardings = localStorage.getItem('wms_onboardings');
    const localOffboardings = localStorage.getItem('wms_offboardings');
    const localTasks = localStorage.getItem('wms_tasks');
    const localNotifications = localStorage.getItem('wms_notifications');
    const localLeaveRequests = localStorage.getItem('wms_leave_requests');
    const localJobApplications = localStorage.getItem('wms_job_applications');
    const localUpcomingInterviews = localStorage.getItem('wms_upcoming_interviews');

    if (localEmployees) setEmployees(JSON.parse(localEmployees));
    else {
      localStorage.setItem('wms_employees', JSON.stringify(DEFAULT_EMPLOYEES));
      setEmployees(DEFAULT_EMPLOYEES);
    }

    if (localRosters) setRosters(JSON.parse(localRosters));
    else {
      localStorage.setItem('wms_rosters', JSON.stringify(DEFAULT_ROSTERS));
      setRosters(DEFAULT_ROSTERS);
    }

    if (localAttendances) setAttendances(JSON.parse(localAttendances));
    else {
      localStorage.setItem('wms_attendances', JSON.stringify(DEFAULT_ATTENDANCE));
      setAttendances(DEFAULT_ATTENDANCE);
    }

    if (localOnboardings) setOnboardings(JSON.parse(localOnboardings));
    else {
      localStorage.setItem('wms_onboardings', JSON.stringify(DEFAULT_ONBOARDINGS));
      setOnboardings(DEFAULT_ONBOARDINGS);
    }

    if (localOffboardings) setOffboardings(JSON.parse(localOffboardings));
    else {
      localStorage.setItem('wms_offboardings', JSON.stringify(DEFAULT_OFFBOARDINGS));
      setOffboardings(DEFAULT_OFFBOARDINGS);
    }

    if (localTasks) setTasks(JSON.parse(localTasks));
    else {
      localStorage.setItem('wms_tasks', JSON.stringify(DEFAULT_TASKS));
      setTasks(DEFAULT_TASKS);
    }

    if (localNotifications) setNotifications(JSON.parse(localNotifications));
    else {
      localStorage.setItem('wms_notifications', JSON.stringify(DEFAULT_NOTIFICATIONS));
      setNotifications(DEFAULT_NOTIFICATIONS);
    }

    if (localLeaveRequests) setLeaveRequests(JSON.parse(localLeaveRequests));
    else {
      localStorage.setItem('wms_leave_requests', JSON.stringify(DEFAULT_LEAVE_REQUESTS));
      setLeaveRequests(DEFAULT_LEAVE_REQUESTS);
    }

    if (localJobApplications) {
      setJobApplications(JSON.parse(localJobApplications));
    } else {
      localStorage.setItem('wms_job_applications', JSON.stringify(DEFAULT_JOB_APPLICATIONS));
      setJobApplications(DEFAULT_JOB_APPLICATIONS);
    }

    if (localUpcomingInterviews) {
      setUpcomingInterviews(JSON.parse(localUpcomingInterviews));
    } else {
      localStorage.setItem('wms_upcoming_interviews', JSON.stringify(DEFAULT_UPCOMING_INTERVIEWS));
      setUpcomingInterviews(DEFAULT_UPCOMING_INTERVIEWS);
    }
  }, []);

  // Sync to local storage helper
  const syncStorage = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  // Switch role and update default views (dev Role Play Mode)
  const handleChangeRole = async (role: Role) => {
    setCurrentRole(role);
    localStorage.setItem('wms_current_role', role);

    try {
      const roles = await listRoles();
      const matched = roles.find((r) => r.name === role);
      setOverridePermissions(matched?.permissions ?? []);
    } catch {
      setOverridePermissions([]);
    }

    // Auto shift views to fit permissions
    navigate(role === 'Employee' ? '/attendance' : '/dashboard');
  };

  // 1. ROSTER HANDLERS — backed by the real API
  const handleAddRoster = async (newRoster: Omit<Roster, 'id'>) => {
    try {
      const created = await rosterApi.createRoster(newRoster);
      setRosters((prev) => [created, ...prev]);

      // Create Notification
      const newNot: SystemNotification = {
        id: `not-${Date.now()}`,
        title: 'Shift Schedule Released',
        message: `A new ${newRoster.shiftType} roster for ${newRoster.department} has been scheduled.`,
        type: 'shift',
        createdAt: new Date().toISOString(),
        read: false
      };
      const updatedNots = [newNot, ...notifications];
      setNotifications(updatedNots);
      syncStorage('wms_notifications', updatedNots);
      toast.success('Shift assignment saved.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleCopyRoster = async () => {
    try {
      const sourceDate = todayStr();
      const targetDate = addDaysStr(7);
      const result = await rosterApi.copyRosters(sourceDate, targetDate);
      await refreshRosters();
      toast.success(`Cloned ${result.copied} shifts to next week (${targetDate}).`);
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 2. ATTENDANCE HANDLERS (CHECK-IN / CHECK-OUT) — backed by the real API
  const handleCheckIn = async (notes: string, photo: string, gps: { lat: number; lng: number; address: string }) => {
    try {
      const record = await attendanceApi.checkIn({ notes, photo, gps });
      setAttendances((prev) => [record, ...prev]);
      toast.success('Check-in recorded successfully.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleCheckOut = async (notes: string, gps: { lat: number; lng: number; address: string }) => {
    try {
      const record = await attendanceApi.checkOut({ notes, gps });
      setAttendances((prev) => {
        const exists = prev.some((att) => att.id === record.id);
        return exists ? prev.map((att) => (att.id === record.id ? record : att)) : [record, ...prev];
      });
      toast.success('Check-out recorded successfully.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 3. ONBOARDING HANDLERS — backed by the real API
  const refreshOnboardings = async () => {
    try {
      const profiles = await onboardingApi.listOnboardings(100);
      setOnboardings(profiles);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const handleUpdateOnboarding = async (id: string, updated: Partial<OnboardingProfile>) => {
    try {
      const profile = await onboardingApi.updateOnboarding(id, updated);
      setOnboardings((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleAddOnboarding = async (profile: Omit<OnboardingProfile, 'id' | 'currentStep' | 'isCompleted'>) => {
    try {
      const created = await onboardingApi.createOnboarding(profile);
      setOnboardings((prev) => [created, ...prev]);
      toast.success('Onboarding profile created.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleActivateEmployee = async (id: string) => {
    try {
      const { employee } = await onboardingApi.activateOnboarding(id);
      setOnboardings((prev) => prev.filter((p) => p.id !== id));
      await refreshEmployees();
      toast.success(`${employee.firstName} successfully activated! They are now on the company rosters.`);
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 4. OFFBOARDING HANDLERS — backed by the real API
  const refreshOffboardings = async () => {
    try {
      const profiles = await offboardingApi.listOffboardings(100);
      setOffboardings(profiles);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const handleUpdateOffboarding = async (id: string, updated: Partial<OffboardingProfile>) => {
    try {
      const profile = await offboardingApi.updateOffboarding(id, updated);
      setOffboardings((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleAddOffboarding = async (profile: Omit<OffboardingProfile, 'id' | 'currentStep' | 'isCompleted'>) => {
    try {
      const created = await offboardingApi.createOffboarding(profile);
      setOffboardings((prev) => [created, ...prev]);
      toast.success('Offboarding profile created.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleArchiveEmployee = async (id: string) => {
    try {
      await offboardingApi.archiveOffboarding(id);
      setOffboardings((prev) => prev.filter((p) => p.id !== id));
      await refreshEmployees();
      toast.success('Employee safely archived and credentials deactivated.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 4.5 RECRUITMENT HANDLERS — backed by the real API
  const refreshRecruitment = async () => {
    try {
      const [apps, interviews] = await Promise.all([
        recruitmentApi.listApplications(100),
        recruitmentApi.listInterviews(100),
      ]);
      setJobApplications(apps);
      setUpcomingInterviews(interviews);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const handleAddApplication = async (app: Omit<JobApplication, 'id'>) => {
    try {
      const created = await recruitmentApi.createApplication(app);
      setJobApplications((prev) => [created, ...prev]);
      toast.success('Job application added.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleUpdateApplication = async (app: JobApplication) => {
    try {
      const updated = await recruitmentApi.updateApplication(app.id, app);
      setJobApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleDeleteApplication = async (id: string) => {
    try {
      await recruitmentApi.deleteApplication(id);
      setJobApplications((prev) => prev.filter((a) => a.id !== id));
      toast.success('Job application removed.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleAddInterview = async (int: Omit<UpcomingInterview, 'id'>) => {
    try {
      const created = await recruitmentApi.createInterview(int);
      setUpcomingInterviews((prev) => [created, ...prev]);
      toast.success('Interview scheduled.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleUpdateInterview = async (int: UpcomingInterview) => {
    try {
      const updated = await recruitmentApi.updateInterview(int.id, int);
      setUpcomingInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleDeleteInterview = async (id: string) => {
    try {
      await recruitmentApi.deleteInterview(id);
      setUpcomingInterviews((prev) => prev.filter((i) => i.id !== id));
      toast.success('Interview removed.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 5. TASK HANDLERS — backed by the real API
  const refreshTasks = async () => {
    try {
      const records = await taskApi.listTasks();
      setTasks(records);
    } catch {
      // Backend unreachable — keep local tasks
    }
  };

  const handleAddTask = async (newTask: Omit<Task, 'id' | 'comments'>) => {
    const optimistic: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
      comments: []
    };
    setTasks((prev) => [optimistic, ...prev]);

    // Notify Assignee
    const assignee = employees.find((e) => e.id === newTask.assignedToId);
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'New Daily Work Assignment',
      message: `You have been assigned: "${newTask.title}". Due Date: ${newTask.dueDate}`,
      type: 'task',
      createdAt: new Date().toISOString(),
      read: false
    };
    setNotifications((prev) => [newNot, ...prev]);

    try {
      const created = await taskApi.createTask({
        title: newTask.title,
        description: newTask.description,
        assignedToId: newTask.assignedToId,
        assignedByName: assignee ? `${assignee.firstName} ${assignee.lastName}` : '',
        priority: newTask.priority,
        dueDate: newTask.dueDate,
        estimatedHours: newTask.estimatedHours,
        tags: newTask.tags,
      });
      setTasks((prev) => prev.map((t) => (t.id === optimistic.id ? created : t)));
    } catch {
      // Backend unreachable — keep the optimistic task locally
      syncStorage('wms_tasks', [optimistic, ...tasks]);
      syncStorage('wms_notifications', [newNot, ...notifications]);
    }
  };

  const handleUpdateTask = async (id: string, updated: Partial<Task>) => {
    const prev = tasks.find((t) => t.id === id);
    let statusNotification: SystemNotification | null = null;
    if (prev) {
      const next = { ...prev, ...updated };
      setTasks((cur) => cur.map((t) => (t.id === id ? next : t)));
      // Trigger notification on status change
      if (updated.status && updated.status !== prev.status) {
        statusNotification = {
          id: `not-${Date.now()}`,
          title: 'Task Status Updated',
          message: `Task: "${prev.title}" is now "${updated.status}"`,
          type: 'task',
          createdAt: new Date().toISOString(),
          read: false
        };
        setNotifications((cur) => [statusNotification!, ...cur]);
      }
    }

    try {
      const patch: Partial<Task> = {};
      if (updated.status) patch.status = updated.status;
      if (updated.title) patch.title = updated.title;
      if (updated.description !== undefined) patch.description = updated.description;
      if (updated.priority) patch.priority = updated.priority;
      if (updated.dueDate) patch.dueDate = updated.dueDate;
      if (updated.estimatedHours !== undefined) patch.estimatedHours = updated.estimatedHours;
      if (updated.tags) patch.tags = updated.tags;
      const saved = await taskApi.updateTask(id, patch);
      setTasks((cur) => cur.map((t) => (t.id === id ? saved : t)));
      if (statusNotification) {
        notificationApi.createNotification({
          title: statusNotification.title,
          message: statusNotification.message,
          type: 'task',
        }).catch(() => {});
      }
    } catch {
      // Error toast is already surfaced by the HTTP layer — local optimistic state stands in
      syncStorage('wms_tasks', tasks.map((t) => (t.id === id ? { ...t, ...updated } : t)));
      if (statusNotification) {
        syncStorage('wms_notifications', [statusNotification, ...notifications]);
      }
    }
  };

  // 5.5 LEAVE MANAGEMENT HANDLERS — backed by the real API
  const handleAddLeaveRequest = async (newRequest: Omit<LeaveRequest, 'id' | 'createdAt' | 'status' | 'employeeName'>) => {
    try {
      const created = await leaveApi.createLeave({
        employeeId: newRequest.employeeId,
        startDate: newRequest.startDate,
        endDate: newRequest.endDate,
        leaveType: newRequest.leaveType,
        reason: newRequest.reason,
      });
      setLeaveRequests((prev) => [created, ...prev]);
      toast.success('Leave request submitted successfully for approval!');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleActionLeaveRequest = async (id: string, status: 'Approved' | 'Rejected', notes: string) => {
    try {
      const updated = await leaveApi.actionLeave(id, status, notes);
      setLeaveRequests((prev) => prev.map((req) => (req.id === updated.id ? updated : req)));
      // Approving a leave cascades into attendance records + rosters server-side
      void refreshAttendance();
      toast.success(`Leave request ${status.toLowerCase()}.`);
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  // 6. GENERAL NOTIFICATIONS HANDLERS — backed by the real API
  const refreshNotifications = async () => {
    try {
      const records = await notificationApi.listNotifications(50);
      setNotifications(records);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const handleMarkAllNotsRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleClearAllNots = async () => {
    try {
      await notificationApi.clearAll();
      setNotifications([]);
      toast.success('Notifications cleared.');
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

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
        setAuthView('login');
      }
    };
    return (
      <>
        <InviteAcceptModule token={inviteMatch[1]} onProceedToLogin={proceedToLogin} />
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
          <p className="text-sm font-black text-slate-900 uppercase tracking-tight">Techmandu</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Restoring your session…</p>
        </div>
        <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (sessionStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-white">
        {authView === 'landing' ? (
          <LandingPage onSignIn={() => setAuthView('login')} />
        ) : (
          <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
            <div className="w-full max-w-md">
              <AuthModule
                onLoginSuccess={handleLoginSuccess}
                onBack={() => setAuthView('landing')}
              />
            </div>
          </div>
        )}
        <ToastHost />
      </div>
    );
  }

  const currentUserNonNull = currentUser!;

  // Permission set driving sidebar visibility (dev Role Play Mode can override)
  const effectivePermissions: string[] = overridePermissions ?? currentUserNonNull.permissions ?? [];

  // Current route (tab) derived from the URL path
  const activeTab = APP_ROUTES.find((r) => r.path === location.pathname)?.id ?? 'dashboard';
  const activeTabLabel = routeByTab[activeTab]?.label ?? 'Dashboard';

  // Dynamic search data matching pages, employees, and projects
  const searchItems = [
    { name: 'Dashboard', type: 'Page', tab: 'dashboard' },
    { name: 'Employee Roster', type: 'Page', tab: 'roster' },
    { name: 'Attendance Check-In', type: 'Page', tab: 'attendance' },
    { name: 'Leave Management', type: 'Page', tab: 'leave' },
    { name: 'Employee Onboarding', type: 'Page', tab: 'onboarding' },
    { name: 'Exit / Offboarding', type: 'Page', tab: 'offboarding' },
    { name: 'Recruitment & Job Apps', type: 'Page', tab: 'recruitment' },
    { name: 'Projects', type: 'Page', tab: 'projects' },
    { name: 'Notes', type: 'Page', tab: 'notes' },
    { name: 'Group Chat', type: 'Page', tab: 'chat' },
    { name: 'Reports', type: 'Page', tab: 'reports' },
    { name: 'User Management', type: 'Page', tab: 'team' },
    { name: 'Roles & Permissions', type: 'Page', tab: 'roles' },
    { name: 'Permission Catalog', type: 'Page', tab: 'permissions' },
    ...employees.map(e => ({
      name: `${e.firstName} ${e.lastName} (${e.designation})`,
      type: 'Employee',
      tab: 'roster'
    })),
    { name: 'Figma Design System', type: 'Project', tab: 'projects' },
    { name: 'Keep React', type: 'Project', tab: 'projects' },
    { name: 'Static Mania', type: 'Project', tab: 'projects' },
  ];

  const filteredSearch = searchItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // List of team avatars for the top-bar header
  const TEAM_AVATARS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=60',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=60',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=60'
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col font-sans">
      {/* Primary Navigation Shell */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        
        {/* Docked Sidebar - Bright, Clean White/Light Styling */}
        <div
          id="docked-navigation-sidebar"
          className={`shrink-0 bg-white text-slate-850 border-r border-slate-100/90 transition-all duration-300 ease-in-out flex flex-col relative z-20 ${
            isSidebarExpanded ? 'w-full lg:w-64' : 'w-full lg:w-20'
          }`}
        >
          {/* Sidebar Header & Toggle */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="h-8 w-8 shrink-0 bg-teal-800 text-white font-black rounded-xl flex items-center justify-center shadow-md shadow-teal-900/30">
                TM
              </div>
              {isSidebarExpanded && (
                <div className="animate-fadeIn truncate">
                  <p className="font-black text-sm tracking-tight text-slate-900 uppercase">Techmandu</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Workspace</p>
                </div>
              )}
            </div>

            <button
              id="sidebar-toggle-btn"
              onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
              title={isSidebarExpanded ? 'Collapse Menu' : 'Expand Menu'}
            >
              {isSidebarExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Links and Sections */}
          <div className="flex-1 p-4 space-y-6 overflow-y-auto">
            
            {/* Search Input Box */}
            {isSidebarExpanded && (
              <div className="relative animate-fadeIn">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search workspace..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  onFocus={() => setShowSearchDropdown(true)}
                  className="w-full bg-slate-50 border border-slate-100 pl-9 pr-10 py-2 rounded-xl text-[11px] font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-teal-500 transition"
                />
                {searchQuery ? (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setShowSearchDropdown(false);
                    }}
                    className="absolute right-2.5 top-2 hover:bg-slate-200 text-slate-500 p-0.5 rounded transition text-[10px] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                ) : (
                  <span className="absolute right-2.5 top-2.5 bg-slate-200/60 text-slate-500 px-1 py-0.5 rounded text-[8px] font-black">⌘K</span>
                )}

                {/* Floating Search Dropdown */}
                {showSearchDropdown && searchQuery && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-150 rounded-2xl shadow-xl z-50 max-h-60 overflow-y-auto p-1.5 space-y-1">
                    <div className="px-2 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Results for "{searchQuery}"
                    </div>
                    {filteredSearch.length > 0 ? (
                      filteredSearch.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            navigate(routeByTab[item.tab]?.path ?? '/dashboard');
                            setSearchQuery('');
                            setShowSearchDropdown(false);
                            setToastMessage(`Navigated to ${item.name}`);
                            setTimeout(() => setToastMessage(null), 2500);
                          }}
                          className="w-full text-left text-[11px] font-bold text-slate-700 hover:bg-teal-50 hover:text-teal-900 p-2 rounded-lg transition flex items-center justify-between cursor-pointer"
                        >
                          <span className="truncate">{item.name}</span>
                          <span className="text-[8px] font-black text-slate-400 uppercase bg-slate-100 px-1.5 py-0.5 rounded shrink-0 ml-1.5">
                            {item.type}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="text-center py-3 text-slate-400 text-[10px] font-semibold">
                        No matches found
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Main Menu Links */}
            <div className="space-y-1.5">
              {isSidebarExpanded && (
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-3 mb-2">Main Menu</p>
              )}
              {[
                { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" />, permissions: ['dashboard:view'] },
                { id: 'projects', label: 'Projects', icon: <Layers className="w-4 h-4" />, permissions: ['tasks:view'] },
                { id: 'notes', label: 'Notes', icon: <Bookmark className="w-4 h-4" />, permissions: ['notes:view'] },
                { id: 'chat', label: 'Group Chat', icon: <MessageSquare className="w-4 h-4" />, permissions: ['chat:manage'] },
                { id: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4" />, permissions: ['reports:view'] },
              ].map((tab) => {
                if (!tab.permissions.some((p) => effectivePermissions.includes(p))) return null;

                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      navigate(routeByTab[tab.id]?.path ?? '/dashboard');
                    }}
                    className={`w-full flex items-center transition-all duration-150 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isSidebarExpanded ? 'px-3.5 gap-3 text-left' : 'justify-center px-1'
                    } ${
                      isActive
                        ? 'bg-teal-800 text-white shadow-md shadow-teal-900/10'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                    title={!isSidebarExpanded ? tab.label : undefined}
                  >
                    <span className={`${isActive ? 'text-white' : 'text-slate-450 shrink-0'}`}>
                      {tab.icon}
                    </span>
                    {isSidebarExpanded && (
                      <span className="truncate">{tab.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Core Operations Sections */}
            <div className="space-y-1.5 pt-1">
              {isSidebarExpanded && (
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-3 mb-2">Workforce Modules</p>
              )}
              {[
                { id: 'roster', label: 'Employee Roster', icon: <Calendar className="w-4 h-4" />, permissions: ['rosters:view'] },
                { id: 'attendance', label: 'Attendance Check-In', icon: <Clock className="w-4 h-4" />, permissions: ['attendance:view'] },
                { id: 'leave', label: 'Leave Management', icon: <Umbrella className="w-4 h-4" />, permissions: ['leaves:view'] },
                { id: 'onboarding', label: 'Employee Onboarding', icon: <Users className="w-4 h-4" />, permissions: ['onboarding:manage'] },
                { id: 'offboarding', label: 'Exit / Offboarding', icon: <LogOut className="w-4 h-4" />, permissions: ['offboarding:view'] },
                { id: 'recruitment', label: 'Recruitment & Job Apps', icon: <Briefcase className="w-4 h-4" />, permissions: ['recruitment:view'] },
              ].map((tab) => {
                if (!tab.permissions.some((p) => effectivePermissions.includes(p))) return null;

                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => navigate(routeByTab[tab.id]?.path ?? '/dashboard')}
                    className={`w-full flex items-center transition-all duration-150 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isSidebarExpanded ? 'px-3.5 gap-3 text-left' : 'justify-center px-1'
                    } ${
                      isActive
                        ? 'bg-teal-800 text-white shadow-md shadow-teal-900/10'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                    title={!isSidebarExpanded ? tab.label : undefined}
                  >
                    <span className={`${isActive ? 'text-white' : 'text-slate-450 shrink-0'}`}>
                      {tab.icon}
                    </span>
                    {isSidebarExpanded && (
                      <span className="truncate">{tab.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Access Control Sections (permission-based) */}
            <div className="space-y-1.5 pt-1">
              {isSidebarExpanded && (
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-3 mb-2">Access Control</p>
              )}
              {[
                { id: 'team', label: 'User Management', icon: <UserCog className="w-4 h-4" />, permissions: ['users:view'] },
                { id: 'roles', label: 'Roles & Permissions', icon: <ShieldCheck className="w-4 h-4" />, permissions: ['roles:view'] },
                { id: 'permissions', label: 'Permissions', icon: <Shield className="w-4 h-4" />, permissions: ['roles:view'] },
              ].map((tab) => {
                if (!tab.permissions.some((p) => effectivePermissions.includes(p))) return null;

                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => navigate(routeByTab[tab.id]?.path ?? '/dashboard')}
                    className={`w-full flex items-center transition-all duration-150 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isSidebarExpanded ? 'px-3.5 gap-3 text-left' : 'justify-center px-1'
                    } ${
                      isActive
                        ? 'bg-teal-800 text-white shadow-md shadow-teal-900/10'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                    title={!isSidebarExpanded ? tab.label : undefined}
                  >
                    <span className={`${isActive ? 'text-white' : 'text-slate-450 shrink-0'}`}>
                      {tab.icon}
                    </span>
                    {isSidebarExpanded && (
                      <span className="truncate">{tab.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Projects list replicating high fidelity design */}
            {isSidebarExpanded && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100 animate-fadeIn">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-3">Projects</p>
                <div className="space-y-1 pl-1">
                  <div className="flex items-center gap-3 px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 transition">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span className="font-semibold truncate">Figma Design System</span>
                  </div>
                  <div className="flex items-center gap-3 px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 transition">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0"></span>
                    <span className="font-semibold truncate">Keep React</span>
                  </div>
                  <div className="flex items-center gap-3 px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 transition">
                    <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0"></span>
                    <span className="font-semibold truncate">Static Mania</span>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Sidebar Footer detailing Active User info & sign-out button */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="h-8 w-8 shrink-0 rounded-xl bg-teal-50 text-teal-800 font-extrabold flex items-center justify-center text-xs ring-1 ring-teal-100">
                {currentUserNonNull.name.split(' ').map(n => n[0]).join('')}
              </div>
              {isSidebarExpanded && (
                <div className="truncate animate-fadeIn text-left leading-tight">
                  <p className="font-extrabold text-xs text-slate-900">{currentUserNonNull.name}</p>
                  <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider">{currentUserNonNull.role}</p>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowChangePassword(true)}
                className="p-1.5 text-slate-450 hover:text-teal-700 rounded-lg hover:bg-teal-50 transition cursor-pointer"
                title="Change Password"
              >
                <Key className="w-4 h-4" />
              </button>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-450 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Panel Area - Pristine Light Theme Style */}
        <div className="flex-1 bg-[#F9F9FB] p-5 lg:p-8 space-y-6 overflow-y-auto">
          
          {/* High Fidelity Content Top Bar matching mockup screenshot */}
          <div className="bg-white border border-slate-100 rounded-2xl px-6 py-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-slate-900 uppercase tracking-tight">
                {activeTabLabel}
              </span>
              <span className="text-[9px] font-bold text-slate-400 px-2 py-0.5 bg-slate-100 rounded-md uppercase">
                Active
              </span>
            </div>

            {/* Overlapping team avatars and interaction buttons */}
            <div className="flex items-center gap-4">
              
              {/* Teammate avatar circles */}
              <div className="hidden md:flex items-center">
                <div className="flex -space-x-1.5 overflow-hidden mr-2">
                  {TEAM_AVATARS.map((avUrl, index) => (
                    <img
                      key={index}
                      className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                      src={avUrl}
                      alt="Team member"
                      referrerPolicy="no-referrer"
                    />
                  ))}
                </div>
                {effectivePermissions.includes('users:invite') && (
                  <button
                    onClick={() => setShowInviteModal(true)}
                    className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-teal-800 hover:bg-teal-50 hover:text-teal-900 transition cursor-pointer"
                    title="Invite Team Member"
                  >
                    <UserRoundPlus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Notification bubble, message bubble, and share buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    navigate('/chat');
                    setToastMessage('Opened Group Chat workspace');
                    setTimeout(() => setToastMessage(null), 2500);
                  }}
                  className="p-2 text-slate-400 hover:text-teal-800 hover:bg-teal-50 hover:border-teal-150 rounded-xl border border-slate-100 transition cursor-pointer"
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
                    {notifications.filter((n) => !n.read).length > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                    )}
                  </button>

                  {showNotifications && (
                    <NotificationCenter
                      notifications={notifications}
                      onMarkAllRead={handleMarkAllNotsRead}
                      onClearAll={handleClearAllNots}
                    />
                  )}
                </div>

                {/* Share Button with clipboard capability */}
                <button
                  onClick={() => {
                    try {
                      navigator.clipboard.writeText(window.location.href);
                      setToastMessage('Workspace link copied to clipboard!');
                      setTimeout(() => setToastMessage(null), 3000);
                    } catch (err) {
                      setToastMessage('Link copied: ' + window.location.host);
                      setTimeout(() => setToastMessage(null), 3000);
                    }
                  }}
                  className="px-3.5 py-2 text-xs font-black text-slate-700 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 shadow-xs flex items-center gap-1.5 transition cursor-pointer"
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
                        <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Workspace Simulator</span>
                        <div className="space-y-1.5">
                          <button
                            onClick={async () => {
                              const nots = [
                                { title: 'Emergency Drill Scheduled', message: 'The annual building safety & health drill has been scheduled for Friday.', type: 'hr' },
                                { title: 'Project Milestone Achieved', message: 'Figma Design System was approved by QA lead.', type: 'task' },
                                { title: 'High-Priority Roster Change', message: 'Evening shift rosters updated to support server deployment cycles.', type: 'shift' }
                              ];
                              const selectedNot = nots[Math.floor(Math.random() * nots.length)];
                              try {
                                await notificationApi.createNotification({
                                  title: selectedNot.title,
                                  message: selectedNot.message,
                                  type: selectedNot.type as SystemNotification['type'],
                                });
                                await refreshNotifications();
                              } catch {
                                // Fall back to local state if the backend is unavailable
                                const newNot: SystemNotification = {
                                  id: `not-${Date.now()}`,
                                  title: selectedNot.title,
                                  message: selectedNot.message,
                                  type: selectedNot.type as SystemNotification['type'],
                                  createdAt: new Date().toISOString(),
                                  read: false
                                };
                                setNotifications((prev) => [newNot, ...prev]);
                                syncStorage('wms_notifications', [newNot, ...notifications]);
                              }
                              setShowMoreDropdown(false);
                              setToastMessage('System simulation event triggered!');
                              setTimeout(() => setToastMessage(null), 3000);
                            }}
                            className="w-full text-left text-xs font-bold text-slate-700 hover:bg-slate-50 p-2 rounded-xl transition flex items-center gap-2 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
                            <span>Simulate Event Alert</span>
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-3">
                        <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Role Play Mode (Dev)</span>
                        <div className="grid grid-cols-1 gap-1">
                          {(['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] as Role[]).map((r) => (
                            <button
                              key={r}
                              onClick={() => {
                                handleChangeRole(r);
                                setShowMoreDropdown(false);
                                setToastMessage(`Switched perspective to ${r}!`);
                                setTimeout(() => setToastMessage(null), 3500);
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
                          onClick={() => {
                            if (confirm('Are you sure you want to reset all data back to original presets? This will clear all custom check-ins, tasks, and invites.')) {
                              localStorage.clear();
                              window.location.reload();
                            }
                          }}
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

          {/* Module Router View */}
          <div className="animate-fadeIn">
            <Routes>
              <Route path="/dashboard" element={
                <PermissionGate permissions={['dashboard:view']} effectivePermissions={effectivePermissions}>
                  <DashboardModule
                    employees={employees}
                    rosters={rosters}
                    attendances={attendances}
                    tasks={tasks}
                    currentRole={currentRole}
                    jobApplications={jobApplications}
                    upcomingInterviews={upcomingInterviews}
                    leaveRequests={leaveRequests}
                    currentUserName={currentUserNonNull.name}
                    onNavigateTab={(tabId) => navigate(routeByTab[tabId]?.path ?? '/dashboard')}
                    onViewRecruitment={() => navigate('/recruitment')}
                    onCheckIn={handleCheckIn}
                    onCheckOut={handleCheckOut}
                  />
                </PermissionGate>
              } />

              <Route path="/recruitment" element={
                <PermissionGate permissions={['recruitment:view']} effectivePermissions={effectivePermissions}>
                  <RecruitmentModule
                    jobApplications={jobApplications}
                    upcomingInterviews={upcomingInterviews}
                    currentRole={currentRole}
                    onAddApplication={handleAddApplication}
                    onUpdateApplication={handleUpdateApplication}
                    onDeleteApplication={handleDeleteApplication}
                    onAddInterview={handleAddInterview}
                    onUpdateInterview={handleUpdateInterview}
                    onDeleteInterview={handleDeleteInterview}
                  />
                </PermissionGate>
              } />

              <Route path="/roster" element={
                <PermissionGate permissions={['rosters:view']} effectivePermissions={effectivePermissions}>
                  <RosterModule
                    rosters={rosters}
                    employees={employees}
                    currentRole={currentRole}
                    currentEmployeeId={currentUserNonNull.employeeId}
                    onAddRoster={handleAddRoster}
                    onCopyRoster={handleCopyRoster}
                  />
                </PermissionGate>
              } />

              <Route path="/attendance" element={
                <PermissionGate permissions={['attendance:view']} effectivePermissions={effectivePermissions}>
                  <AttendanceModule
                    attendances={attendances}
                    employees={employees}
                    currentRole={currentRole}
                    currentEmployeeId={currentUserNonNull.employeeId}
                    todayDate={todayStr()}
                    onCheckIn={handleCheckIn}
                    onCheckOut={handleCheckOut}
                  />
                </PermissionGate>
              } />

              <Route path="/leave" element={
                <PermissionGate permissions={['leaves:view']} effectivePermissions={effectivePermissions}>
                  <LeaveModule
                    leaveRequests={leaveRequests}
                    employees={employees}
                    currentRole={currentRole}
                    currentEmployeeId={currentUserNonNull.employeeId}
                    onAddLeaveRequest={handleAddLeaveRequest}
                    onActionLeaveRequest={handleActionLeaveRequest}
                    rosters={rosters}
                    attendances={attendances}
                  />
                </PermissionGate>
              } />

              <Route path="/projects" element={
                <PermissionGate permissions={['tasks:view']} effectivePermissions={effectivePermissions}>
                  <ProjectsModule
                    employees={employees}
                    currentRole={currentRole}
                    currentUserId={currentRole === 'Employee' ? 'emp-101' : 'admin'}
                    currentUserName={currentUserNonNull.name}
                    onAddNotification={(title, message, type) => {
                      const newNot: SystemNotification = {
                        id: `not-${Date.now()}`,
                        title,
                        message,
                        type,
                        createdAt: new Date().toISOString(),
                        read: false
                      };
                      const updatedNots = [newNot, ...notifications];
                      setNotifications(updatedNots);
                      syncStorage('wms_notifications', updatedNots);
                    }}
                  />
                </PermissionGate>
              } />

              <Route path="/onboarding" element={
                <PermissionGate permissions={['onboarding:manage']} effectivePermissions={effectivePermissions}>
                  <OnboardingModule
                    onboardings={onboardings}
                    employees={employees}
                    currentRole={currentRole}
                    onUpdateOnboarding={handleUpdateOnboarding}
                    onAddOnboarding={handleAddOnboarding}
                    onActivateEmployee={handleActivateEmployee}
                  />
                </PermissionGate>
              } />

              <Route path="/offboarding" element={
                <PermissionGate permissions={['offboarding:view']} effectivePermissions={effectivePermissions}>
                  <OffboardingModule
                    offboardings={offboardings}
                    employees={employees}
                    currentRole={currentRole}
                    onUpdateOffboarding={handleUpdateOffboarding}
                    onAddOffboarding={handleAddOffboarding}
                    onArchiveEmployee={handleArchiveEmployee}
                  />
                </PermissionGate>
              } />

              <Route path="/reports" element={
                <PermissionGate permissions={['reports:view']} effectivePermissions={effectivePermissions}>
                  <ReportsModule
                    employees={employees}
                    rosters={rosters}
                    attendances={attendances}
                    tasks={tasks}
                    currentRole={currentRole}
                  />
                </PermissionGate>
              } />

              <Route path="/notes" element={
                <PermissionGate permissions={['notes:view']} effectivePermissions={effectivePermissions}>
                  <NotesModule currentRole={currentRole} currentUserName={currentUserNonNull.name} />
                </PermissionGate>
              } />

              <Route path="/chat" element={
                <PermissionGate permissions={['chat:manage']} effectivePermissions={effectivePermissions}>
                  <ChatModule
                    employees={employees}
                    currentRole={currentRole}
                    currentUserId={currentRole === 'Employee' ? 'emp-101' : 'admin'}
                    currentUserName={currentUserNonNull.name}
                  />
                </PermissionGate>
              } />

              <Route path="/users" element={
                <PermissionGate permissions={['users:view']} effectivePermissions={effectivePermissions}>
                  <TeamModule
                    canInvite={effectivePermissions.includes('users:invite')}
                    canUpdateUser={effectivePermissions.includes('users:update')}
                  />
                </PermissionGate>
              } />

              <Route path="/roles" element={
                <PermissionGate permissions={['roles:view']} effectivePermissions={effectivePermissions}>
                  <RolesModule
                    canCreate={effectivePermissions.includes('roles:create')}
                    canUpdate={effectivePermissions.includes('roles:update')}
                    canDelete={effectivePermissions.includes('roles:delete')}
                  />
                </PermissionGate>
              } />

              <Route path="/permissions" element={
                <PermissionGate permissions={['roles:view']} effectivePermissions={effectivePermissions}>
                  <PermissionsCatalog />
                </PermissionGate>
              } />

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </div>
      </div>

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

      {/* Change Password Modal */}
      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  );
}

function InviteModalWithRoles({ onClose, onInvited }: { onClose: () => void; onInvited: () => void }) {
  const [roles, setRoles] = useState<RoleDef[] | null>(null);

  useEffect(() => {
    void listRoles()
      .then(setRoles)
      .catch(() => setRoles([]));
  }, []);

  if (!roles) return null;

  return <InviteMemberModal roles={roles} onClose={onClose} onInvited={onInvited} />;
}
