import { useEffect, useState } from 'react';
import type {
  Attendance,
  Employee,
  JobApplication,
  LeaveRequest,
  OffboardingProfile,
  OnboardingProfile,
  Roster,
  SystemNotification,
  Task,
  UpcomingInterview,
} from '../types';
import {
  DEFAULT_ATTENDANCE,
  DEFAULT_EMPLOYEES,
  DEFAULT_JOB_APPLICATIONS,
  DEFAULT_LEAVE_REQUESTS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_OFFBOARDINGS,
  DEFAULT_ONBOARDINGS,
  DEFAULT_ROSTERS,
  DEFAULT_TASKS,
  DEFAULT_UPCOMING_INTERVIEWS,
} from '../constants/data';
import { listEmployees } from '../services/employee';
import * as attendanceApi from '../services/attendance';
import * as leaveApi from '../services/leave';
import * as rosterApi from '../services/roster';
import * as notificationApi from '../services/notification';
import * as onboardingApi from '../services/onboarding';
import * as offboardingApi from '../services/offboarding';
import * as recruitmentApi from '../services/recruitment';
import * as taskApi from '../services/task';
import { toast } from '../services/toast';
import { addDaysStr, todayStr } from '../utils/date';

const syncStorage = (key: string, data: unknown) => {
  localStorage.setItem(key, JSON.stringify(data));
};

/**
 * Owns every piece of workspace data (employees, rosters, attendance, onboarding,
 * offboarding, tasks, notifications, leaves, recruitment) plus all CRUD handlers
 * backed by the real API. Falls back to localStorage presets when the backend is down.
 */
export function useWorkspaceData(enabled: boolean) {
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

  // Seed initial states from localStorage presets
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

  // Server-backed refreshes (replace local state on success, keep presets on error)
  const refreshEmployees = async () => {
    try {
      const serverEmployees = await listEmployees(100);
      setEmployees(serverEmployees);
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
      setRosters(records);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshNotifications = async () => {
    try {
      const records = await notificationApi.listNotifications(50);
      setNotifications(records);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshOnboardings = async () => {
    try {
      const profiles = await onboardingApi.listOnboardings(100);
      setOnboardings(profiles);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

  const refreshOffboardings = async () => {
    try {
      const profiles = await offboardingApi.listOffboardings(100);
      setOffboardings(profiles);
    } catch {
      // Backend unreachable — keep local presets so the workspace still works
    }
  };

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

  const refreshTasks = async () => {
    try {
      const records = await taskApi.listTasks();
      setTasks(records);
    } catch {
      // Backend unreachable — keep local tasks
    }
  };

  useEffect(() => {
    if (!enabled) return;
    void refreshEmployees();
    void refreshAttendance();
    void refreshLeaves();
    void refreshRosters();
    void refreshNotifications();
    void refreshOnboardings();
    void refreshOffboardings();
    void refreshRecruitment();
    void refreshTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  // ─── ROSTERS ────────────────────────────────────────────────────────────────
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
        read: false,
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

  // ─── ATTENDANCE ─────────────────────────────────────────────────────────────
  const handleCheckIn = async (
    notes: string,
    photo: string,
    gps: { lat: number; lng: number; address: string },
  ) => {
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

  // ─── ONBOARDING ─────────────────────────────────────────────────────────────
  const handleUpdateOnboarding = async (id: string, updated: Partial<OnboardingProfile>) => {
    try {
      const profile = await onboardingApi.updateOnboarding(id, updated);
      setOnboardings((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleAddOnboarding = async (
    profile: Omit<OnboardingProfile, 'id' | 'currentStep' | 'isCompleted'>,
  ) => {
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

  // ─── OFFBOARDING ────────────────────────────────────────────────────────────
  const handleUpdateOffboarding = async (id: string, updated: Partial<OffboardingProfile>) => {
    try {
      const profile = await offboardingApi.updateOffboarding(id, updated);
      setOffboardings((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
    } catch {
      // Error toast is already surfaced by the HTTP layer
    }
  };

  const handleAddOffboarding = async (
    profile: Omit<OffboardingProfile, 'id' | 'currentStep' | 'isCompleted'>,
  ) => {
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

  // ─── RECRUITMENT ────────────────────────────────────────────────────────────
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

  // ─── TASKS ──────────────────────────────────────────────────────────────────
  const handleAddTask = async (newTask: Omit<Task, 'id' | 'comments'>) => {
    const optimistic: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
      comments: [],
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
      read: false,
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
          read: false,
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
        notificationApi
          .createNotification({
            title: statusNotification.title,
            message: statusNotification.message,
            type: 'task',
          })
          .catch(() => {});
      }
    } catch {
      // Error toast is already surfaced by the HTTP layer — local optimistic state stands in
      syncStorage('wms_tasks', tasks.map((t) => (t.id === id ? { ...t, ...updated } : t)));
      if (statusNotification) {
        syncStorage('wms_notifications', [statusNotification, ...notifications]);
      }
    }
  };

  // ─── LEAVE MANAGEMENT ───────────────────────────────────────────────────────
  const handleAddLeaveRequest = async (
    newRequest: Omit<LeaveRequest, 'id' | 'createdAt' | 'status' | 'employeeName'>,
  ) => {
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

  const handleActionLeaveRequest = async (
    id: string,
    status: 'Approved' | 'Rejected',
    notes: string,
  ) => {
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

  // ─── NOTIFICATIONS ──────────────────────────────────────────────────────────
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

  const addNotification = (title: string, message: string, type: SystemNotification['type']) => {
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title,
      message,
      type,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  // Dev "Simulate Event Alert" — push a random system notification
  const simulateEvent = async () => {
    const nots = [
      { title: 'Emergency Drill Scheduled', message: 'The annual building safety & health drill has been scheduled for Friday.', type: 'hr' },
      { title: 'Project Milestone Achieved', message: 'Figma Design System was approved by QA lead.', type: 'task' },
      { title: 'High-Priority Roster Change', message: 'Evening shift rosters updated to support server deployment cycles.', type: 'shift' },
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
      addNotification(
        selectedNot.title,
        selectedNot.message,
        selectedNot.type as SystemNotification['type'],
      );
    }
  };

  return {
    employees,
    rosters,
    attendances,
    onboardings,
    offboardings,
    tasks,
    notifications,
    leaveRequests,
    jobApplications,
    upcomingInterviews,
    handleAddRoster,
    handleCopyRoster,
    handleCheckIn,
    handleCheckOut,
    handleUpdateOnboarding,
    handleAddOnboarding,
    handleActivateEmployee,
    handleUpdateOffboarding,
    handleAddOffboarding,
    handleArchiveEmployee,
    handleAddApplication,
    handleUpdateApplication,
    handleDeleteApplication,
    handleAddInterview,
    handleUpdateInterview,
    handleDeleteInterview,
    handleAddTask,
    handleUpdateTask,
    handleAddLeaveRequest,
    handleActionLeaveRequest,
    handleMarkAllNotsRead,
    handleClearAllNots,
    addNotification,
    simulateEvent,
  };
}
