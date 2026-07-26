import React, { useState, useEffect } from 'react';
import { Role, Employee, Roster, Attendance, OnboardingProfile, OffboardingProfile, Task, SystemNotification, LeaveRequest, JobApplication, UpcomingInterview } from './types';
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

import AuthModule from './modules/auth/AuthModule';
import RosterModule from './modules/roster/RosterModule';
import AttendanceModule from './modules/attendance/AttendanceModule';
import OnboardingModule from './modules/onboarding/OnboardingModule';
import OffboardingModule from './modules/offboarding/OffboardingModule';
import ProjectsModule from './modules/project/ProjectsModule';
import DashboardModule from './modules/dashboard/DashboardModule';
import RecruitmentModule from './modules/recruitment/RecruitmentModule';
import ReportsModule from './modules/report/ReportsModule';
import LeaveModule from './modules/leave/LeaveModule';
import NotesModule from './modules/notes/NotesModule';
import ChatModule from './modules/chat/ChatModule';
import NotificationCenter from './modules/notification/NotificationCenter';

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
  MoreHorizontal
} from 'lucide-react';

export default function App() {
  // Session / Authentication state variables
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('wms_authenticated') === 'true';
  });
  const [currentUser, setCurrentUser] = useState<{ name: string; role: Role }>(() => {
    const stored = localStorage.getItem('wms_active_user');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {}
    }
    return { name: 'Alex Rivera', role: 'Super Admin' };
  });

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
  
  const [currentRole, setCurrentRole] = useState<Role>(() => {
    const storedUser = localStorage.getItem('wms_active_user');
    if (storedUser) {
      try {
        return JSON.parse(storedUser).role;
      } catch (e) {}
    }
    return 'Super Admin';
  });
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [showNotifications, setShowNotifications] = useState(false);

  // Navbar & Navigation interactions states
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Invite member form state
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDept, setInviteDept] = useState('Engineering');
  const [inviteRole, setInviteRole] = useState<Role>('Employee');
  const [inviteDesignation, setInviteDesignation] = useState('Software Engineer');

  // Authenticate Success Callback
  const handleLoginSuccess = (role: Role, name: string) => {
    setIsAuthenticated(true);
    setCurrentUser({ name, role });
    setCurrentRole(role);
    localStorage.setItem('wms_authenticated', 'true');
    localStorage.setItem('wms_active_user', JSON.stringify({ name, role }));
    localStorage.setItem('wms_current_role', role);
    
    if (role === 'Employee') {
      setActiveTab('attendance');
    } else if (role === 'Team Lead') {
      setActiveTab('projects');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Sign out / Log out trigger
  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('wms_authenticated');
    localStorage.removeItem('wms_active_user');
  };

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
    const localRole = localStorage.getItem('wms_current_role');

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

    if (localRole) setCurrentRole(localRole as Role);
  }, []);

  // Sync to local storage helper
  const syncStorage = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  // Switch role and update default views
  const handleChangeRole = (role: Role) => {
    setCurrentRole(role);
    localStorage.setItem('wms_current_role', role);
    
    // Auto shift views to fit permissions
    if (role === 'Employee') {
      setActiveTab('attendance');
    } else if (role === 'Team Lead') {
      setActiveTab('projects');
    } else {
      setActiveTab('dashboard');
    }
  };

  // 1. ROSTER HANDLERS
  const handleAddRoster = (newRoster: Omit<Roster, 'id'>) => {
    const rosterWithId: Roster = {
      ...newRoster,
      id: `rost-${Date.now()}`
    };
    const updated = [rosterWithId, ...rosters];
    setRosters(updated);
    syncStorage('wms_rosters', updated);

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
  };

  const handleCopyRoster = () => {
    // Clone shifts from July 8, 2026 to July 15, 2026 (7 days later)
    const cloned = rosters.map((r) => {
      const originalDate = new Date(r.date);
      originalDate.setDate(originalDate.getDate() + 7);
      const newDateStr = originalDate.toISOString().split('T')[0];
      return {
        ...r,
        id: `rost-cloned-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        date: newDateStr
      };
    });
    const updated = [...cloned, ...rosters];
    setRosters(updated);
    syncStorage('wms_rosters', updated);
    alert('Mass replication complete! Roster assignments cloned to the upcoming work cycle.');
  };

  // 2. ATTENDANCE HANDLERS (CHECK-IN / CHECK-OUT)
  const handleCheckIn = (notes: string, photo: string, gps: { lat: number; lng: number; address: string }) => {
    const inTime = new Date();
    // Simulate Late check if after 08:15 AM
    const isLate = inTime.getHours() > 8 || (inTime.getHours() === 8 && inTime.getMinutes() > 15);

    const newLog: Attendance = {
      id: `att-${Date.now()}`,
      employeeId: 'emp-101', // Alex Rivera
      checkInTime: inTime.toISOString(),
      checkInGps: gps,
      checkInPhoto: photo,
      checkInNotes: notes,
      date: '2026-07-08', // today date
      status: isLate ? 'Late' : 'Present'
    };

    const updated = [newLog, ...attendances];
    setAttendances(updated);
    syncStorage('wms_attendances', updated);

    // Push notification to HR/Manager about sign-in
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: isLate ? 'Late Arrival Alert' : 'Check-In Logged',
      message: `Alex Rivera checked in from ${gps.address} at ${inTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      type: 'attendance',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  const handleCheckOut = (notes: string, gps: { lat: number; lng: number; address: string }) => {
    const outTime = new Date();
    const updated = attendances.map((att) => {
      if (att.employeeId === 'emp-101' && att.date === '2026-07-08') {
        const inTime = new Date(att.checkInTime);
        const hours = Math.abs(outTime.getTime() - inTime.getTime()) / 36e5 || 8.5; // fallback to 8.5h if instant click
        return {
          ...att,
          checkOutTime: outTime.toISOString(),
          checkOutGps: gps,
          checkOutNotes: notes,
          workingHours: hours
        };
      }
      return att;
    });

    setAttendances(updated);
    syncStorage('wms_attendances', updated);

    // Push Notification
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'Check-Out Logged',
      message: `Alex Rivera checked out. Total session time recorded.`,
      type: 'attendance',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  // 3. ONBOARDING HANDLERS
  const handleUpdateOnboarding = (id: string, updated: Partial<OnboardingProfile>) => {
    const updatedProfiles = onboardings.map((p) => {
      if (p.id === id) {
        return { ...p, ...updated };
      }
      return p;
    });
    setOnboardings(updatedProfiles);
    syncStorage('wms_onboardings', updatedProfiles);
  };

  const handleAddOnboarding = (profile: Omit<OnboardingProfile, 'id' | 'currentStep' | 'isCompleted'>) => {
    const withId: OnboardingProfile = {
      ...profile,
      id: `onb-${Date.now()}`,
      currentStep: 0,
      isCompleted: false
    };
    const updated = [withId, ...onboardings];
    setOnboardings(updated);
    syncStorage('wms_onboardings', updated);

    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'New Candidate Selected',
      message: `${profile.personalDetails.firstName} ${profile.personalDetails.lastName} has been extended a joining contract.`,
      type: 'hr',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  const handleActivateEmployee = (id: string) => {
    const profile = onboardings.find((p) => p.id === id);
    if (!profile) return;

    // Create Active Employee profile in core list
    const newEmp: Employee = {
      id: `emp-${Date.now()}`,
      firstName: profile.personalDetails.firstName,
      lastName: profile.personalDetails.lastName,
      email: profile.personalDetails.email,
      phone: profile.personalDetails.phone,
      dob: profile.personalDetails.dob,
      gender: profile.personalDetails.gender,
      address: profile.personalDetails.address,
      emergencyContact: {
        name: profile.personalDetails.emergencyContact.split('(')[0].trim(),
        relationship: 'Emergency Contact',
        phone: profile.personalDetails.emergencyContact.split(')-')[1]?.trim() || ''
      },
      employeeId: profile.employmentInfo.employeeId,
      department: profile.employmentInfo.department,
      designation: profile.employmentInfo.designation,
      employmentType: profile.employmentInfo.employmentType as any,
      joiningDate: profile.employmentInfo.joiningDate,
      reportingManagerId: profile.employmentInfo.reportingManagerId,
      salary: profile.employmentInfo.salary,
      status: 'Active'
    };

    const updatedEmployees = [...employees, newEmp];
    setEmployees(updatedEmployees);
    syncStorage('wms_employees', updatedEmployees);

    // Remove from onboardings list
    const updatedOnboardings = onboardings.filter((p) => p.id !== id);
    setOnboardings(updatedOnboardings);
    syncStorage('wms_onboardings', updatedOnboardings);

    // Notify System
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'Employee Activated!',
      message: `${newEmp.firstName} ${newEmp.lastName} has successfully completed onboarding and is now Active.`,
      type: 'hr',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);

    alert(`${newEmp.firstName} successfully activated! They are now on the company rosters.`);
  };

  // 4. OFFBOARDING HANDLERS
  const handleUpdateOffboarding = (id: string, updated: Partial<OffboardingProfile>) => {
    const updatedProfiles = offboardings.map((p) => {
      if (p.id === id) {
        return { ...p, ...updated };
      }
      return p;
    });
    setOffboardings(updatedProfiles);
    syncStorage('wms_offboardings', updatedProfiles);
  };

  const handleAddOffboarding = (profile: Omit<OffboardingProfile, 'id' | 'currentStep' | 'isCompleted'>) => {
    const withId: OffboardingProfile = {
      ...profile,
      id: `off-${Date.now()}`,
      currentStep: 0,
      isCompleted: false
    };
    const updated = [withId, ...offboardings];
    setOffboardings(updated);
    syncStorage('wms_offboardings', updated);

    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'Resignation Submitted',
      message: `Alex Rivera submitted separation request with LWD: ${profile.lastWorkingDay}`,
      type: 'hr',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  const handleArchiveEmployee = (id: string) => {
    const profile = offboardings.find((p) => p.id === id);
    if (!profile) return;

    // Find and set status to Archived
    const updatedEmployees = employees.map((emp) => {
      if (emp.id === profile.employeeId) {
        return { ...emp, status: 'Archived' as const };
      }
      return emp;
    });
    setEmployees(updatedEmployees);
    syncStorage('wms_employees', updatedEmployees);

    // Remove from offboardings
    const updatedOffboardings = offboardings.filter((p) => p.id !== id);
    setOffboardings(updatedOffboardings);
    syncStorage('wms_offboardings', updatedOffboardings);

    // Push notify
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'Account Deactivated & Archived',
      message: 'Separation process finished. Corporate credentials revoked.',
      type: 'hr',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);

    alert('Employee safely archived and credentials deactivated.');
  };

  // 5. TASK HANDLERS
  const handleAddTask = (newTask: Omit<Task, 'id' | 'comments'>) => {
    const withId: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
      comments: []
    };
    const updated = [withId, ...tasks];
    setTasks(updated);
    syncStorage('wms_tasks', updated);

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
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  const handleUpdateTask = (id: string, updated: Partial<Task>) => {
    const updatedTasks = tasks.map((t) => {
      if (t.id === id) {
        // Trigger notification on comments or status change
        if (updated.status && updated.status !== t.status) {
          const newNot: SystemNotification = {
            id: `not-${Date.now()}`,
            title: 'Task Status Updated',
            message: `Task: "${t.title}" is now "${updated.status}"`,
            type: 'task',
            createdAt: new Date().toISOString(),
            read: false
          };
          const updatedNots = [newNot, ...notifications];
          setNotifications(updatedNots);
          syncStorage('wms_notifications', updatedNots);
        }
        return { ...t, ...updated };
      }
      return t;
    });
    setTasks(updatedTasks);
    syncStorage('wms_tasks', updatedTasks);
  };

  // 5.5 LEAVE MANAGEMENT HANDLERS
  const handleAddLeaveRequest = (newRequest: Omit<LeaveRequest, 'id' | 'createdAt' | 'status' | 'employeeName'>) => {
    const requester = employees.find((e) => e.id === newRequest.employeeId);
    const withDetails: LeaveRequest = {
      ...newRequest,
      id: `leave-${Date.now()}`,
      employeeName: requester ? `${requester.firstName} ${requester.lastName}` : 'Alex Rivera',
      status: 'Pending',
      createdAt: new Date().toISOString()
    };
    const updated = [withDetails, ...leaveRequests];
    setLeaveRequests(updated);
    syncStorage('wms_leave_requests', updated);

    // Notify Manager/Admin
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'New Leave Request Filed',
      message: `${withDetails.employeeName} submitted a ${newRequest.leaveType} request.`,
      type: 'leave',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);
  };

  const handleActionLeaveRequest = (id: string, status: 'Approved' | 'Rejected', notes: string) => {
    let affectedEmployeeId = '';
    const updatedLeaveRequests = leaveRequests.map((req) => {
      if (req.id === id) {
        affectedEmployeeId = req.employeeId;
        return {
          ...req,
          status,
          managerNotes: notes,
          actionedAt: new Date().toISOString()
        };
      }
      return req;
    });

    setLeaveRequests(updatedLeaveRequests);
    syncStorage('wms_leave_requests', updatedLeaveRequests);

    const req = leaveRequests.find((r) => r.id === id);
    if (!req) return;

    // Notify requester
    const newNot: SystemNotification = {
      id: `not-${Date.now()}`,
      title: `Leave Request ${status}`,
      message: `Your ${req.leaveType} request (${req.startDate} to ${req.endDate}) has been ${status}.`,
      type: 'leave',
      createdAt: new Date().toISOString(),
      read: false
    };
    const updatedNots = [newNot, ...notifications];
    setNotifications(updatedNots);
    syncStorage('wms_notifications', updatedNots);

    // If approved, automatically update attendance records and schedules
    if (status === 'Approved') {
      const start = new Date(req.startDate);
      const end = new Date(req.endDate);
      const dateRange: string[] = [];
      const current = new Date(start);
      while (current <= end) {
        dateRange.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      // 1. Update/Add Attendance Records
      const updatedAttendances = [...attendances];
      dateRange.forEach((dStr) => {
        const existingIdx = updatedAttendances.findIndex(
          (a) => a.employeeId === affectedEmployeeId && a.date === dStr
        );
        if (existingIdx !== -1) {
          updatedAttendances[existingIdx] = {
            ...updatedAttendances[existingIdx],
            status: 'Leave'
          };
        } else {
          updatedAttendances.push({
            id: `att-leave-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            employeeId: affectedEmployeeId,
            date: dStr,
            status: 'Leave',
            checkInTime: new Date(dStr + 'T09:00:00').toISOString()
          });
        }
      });
      setAttendances(updatedAttendances);
      syncStorage('wms_attendances', updatedAttendances);

      // 2. Update Rosters (remove from active shifts during those dates)
      const updatedRosters = rosters.map((r) => {
        if (dateRange.includes(r.date) && r.employeeIds.includes(affectedEmployeeId)) {
          return {
            ...r,
            employeeIds: r.employeeIds.filter((empId) => empId !== affectedEmployeeId)
          };
        }
        return r;
      });
      setRosters(updatedRosters);
      syncStorage('wms_rosters', updatedRosters);
    }
  };

  // 6. GENERAL NOTIFICATIONS HANDLERS
  const handleMarkAllNotsRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    syncStorage('wms_notifications', updated);
  };

  const handleClearAllNots = () => {
    setNotifications([]);
    syncStorage('wms_notifications', []);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <AuthModule onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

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
                            setActiveTab(item.tab);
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
                { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead'] },
                { id: 'projects', label: 'Projects', icon: <Layers className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'notes', label: 'Notes', icon: <Bookmark className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'chat', label: 'Group Chat', icon: <MessageSquare className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
              ].map((tab) => {
                if (!tab.roles.includes(currentRole)) return null;

                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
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
                { id: 'roster', label: 'Employee Roster', icon: <Calendar className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'attendance', label: 'Attendance Check-In', icon: <Clock className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'leave', label: 'Leave Management', icon: <Umbrella className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
                { id: 'onboarding', label: 'Employee Onboarding', icon: <Users className="w-4 h-4" />, roles: ['Super Admin', 'HR'] },
                { id: 'offboarding', label: 'Exit / Offboarding', icon: <LogOut className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Employee'] },
                { id: 'recruitment', label: 'Recruitment & Job Apps', icon: <Briefcase className="w-4 h-4" />, roles: ['Super Admin', 'HR', 'Manager', 'Team Lead', 'Employee'] },
              ].map((tab) => {
                if (!tab.roles.includes(currentRole)) return null;

                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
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
                {currentUser.name.split(' ').map(n => n[0]).join('')}
              </div>
              {isSidebarExpanded && (
                <div className="truncate animate-fadeIn text-left leading-tight">
                  <p className="font-extrabold text-xs text-slate-900">{currentUser.name}</p>
                  <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider">{currentUser.role}</p>
                </div>
              )}
            </div>
            
            <button
              onClick={handleLogout}
              className="p-1.5 text-slate-450 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Panel Area - Pristine Light Theme Style */}
        <div className="flex-1 bg-[#F9F9FB] p-5 lg:p-8 space-y-6 overflow-y-auto">
          
          {/* High Fidelity Content Top Bar matching mockup screenshot */}
          <div className="bg-white border border-slate-100 rounded-2xl px-6 py-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-slate-900 uppercase tracking-tight">
                {activeTab.replace('_placeholder', '').replace('-', ' ')}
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
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-teal-800 hover:bg-teal-50 hover:text-teal-900 transition cursor-pointer"
                  title="Invite Team Member"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Notification bubble, message bubble, and share buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveTab('chat');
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
                            onClick={() => {
                              const nots = [
                                { title: 'Emergency Drill Scheduled', message: 'The annual building safety & health drill has been scheduled for Friday.', type: 'hr' },
                                { title: 'Project Milestone Achieved', message: 'Figma Design System was approved by QA lead.', type: 'task' },
                                { title: 'High-Priority Roster Change', message: 'Evening shift rosters updated to support server deployment cycles.', type: 'shift' }
                              ];
                              const selectedNot = nots[Math.floor(Math.random() * nots.length)];
                              const newNot: SystemNotification = {
                                id: `not-${Date.now()}`,
                                title: selectedNot.title,
                                message: selectedNot.message,
                                type: selectedNot.type as any,
                                createdAt: new Date().toISOString(),
                                read: false
                              };
                              const updatedNots = [newNot, ...notifications];
                              setNotifications(updatedNots);
                              syncStorage('wms_notifications', updatedNots);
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
            {activeTab === 'dashboard' && (
              <DashboardModule
                employees={employees}
                rosters={rosters}
                attendances={attendances}
                tasks={tasks}
                currentRole={currentRole}
                jobApplications={jobApplications}
                upcomingInterviews={upcomingInterviews}
                leaveRequests={leaveRequests}
                currentUserName={currentUser.name}
                onNavigateTab={(tabId) => setActiveTab(tabId)}
                onViewRecruitment={() => setActiveTab('recruitment')}
                onCheckIn={handleCheckIn}
                onCheckOut={handleCheckOut}
              />
            )}

            {activeTab === 'recruitment' && (
              <RecruitmentModule
                jobApplications={jobApplications}
                upcomingInterviews={upcomingInterviews}
                currentRole={currentRole}
                onUpdateJobApplications={(updated) => {
                  setJobApplications(updated);
                  syncStorage('wms_job_applications', updated);
                }}
                onUpdateUpcomingInterviews={(updated) => {
                  setUpcomingInterviews(updated);
                  syncStorage('wms_upcoming_interviews', updated);
                }}
              />
            )}

            {activeTab === 'roster' && (
              <RosterModule
                rosters={rosters}
                employees={employees}
                currentRole={currentRole}
                onAddRoster={handleAddRoster}
                onCopyRoster={handleCopyRoster}
              />
            )}

            {activeTab === 'attendance' && (
              <AttendanceModule
                attendances={attendances}
                employees={employees}
                currentRole={currentRole}
                onCheckIn={handleCheckIn}
                onCheckOut={handleCheckOut}
              />
            )}

            {activeTab === 'leave' && (
              <LeaveModule
                leaveRequests={leaveRequests}
                employees={employees}
                currentRole={currentRole}
                onAddLeaveRequest={handleAddLeaveRequest}
                onActionLeaveRequest={handleActionLeaveRequest}
                rosters={rosters}
                attendances={attendances}
              />
            )}

            {activeTab === 'projects' && (
              <ProjectsModule
                employees={employees}
                currentRole={currentRole}
                currentUserId={currentRole === 'Employee' ? 'emp-101' : 'admin'}
                currentUserName={currentUser.name}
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
            )}

            {activeTab === 'onboarding' && (
              <OnboardingModule
                onboardings={onboardings}
                employees={employees}
                currentRole={currentRole}
                onUpdateOnboarding={handleUpdateOnboarding}
                onAddOnboarding={handleAddOnboarding}
                onActivateEmployee={handleActivateEmployee}
              />
            )}

            {activeTab === 'offboarding' && (
              <OffboardingModule
                offboardings={offboardings}
                employees={employees}
                currentRole={currentRole}
                onUpdateOffboarding={handleUpdateOffboarding}
                onAddOffboarding={handleAddOffboarding}
                onArchiveEmployee={handleArchiveEmployee}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsModule
                employees={employees}
                rosters={rosters}
                attendances={attendances}
                tasks={tasks}
                currentRole={currentRole}
              />
            )}

            {activeTab === 'notes' && (
              <NotesModule currentRole={currentRole} />
            )}

            {activeTab === 'chat' && (
              <ChatModule
                employees={employees}
                currentRole={currentRole}
                currentUserId={currentRole === 'Employee' ? 'emp-101' : 'admin'}
                currentUserName={currentUser.name}
              />
            )}
          </div>
        </div>
      </div>

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-100 shadow-2xl p-6 relative overflow-hidden animate-fadeIn">
            <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-teal-800" />
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-tight">Invite Workspace Member</h3>
              </div>
              <button
                onClick={() => setShowInviteModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Liam Sterling"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. liam@techmandu.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 font-semibold text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Department</label>
                  <select
                    value={inviteDept}
                    onChange={(e) => setInviteDept(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 font-semibold text-slate-700"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Product">Product</option>
                    <option value="Design">Design</option>
                    <option value="HR & Operations">HR & Operations</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Sales">Sales</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Role Type</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as Role)}
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 font-semibold text-slate-700"
                  >
                    <option value="Employee">Employee</option>
                    <option value="Team Lead">Team Lead</option>
                    <option value="Manager">Manager</option>
                    <option value="HR">HR</option>
                    <option value="Super Admin">Super Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Designation Title</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Frontend Engineer"
                  value={inviteDesignation}
                  onChange={(e) => setInviteDesignation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 font-semibold text-slate-800"
                />
              </div>
            </div>

            <div className="flex gap-2.5 mt-6 border-t border-slate-100 pt-4 justify-end">
              <button
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!inviteName || !inviteEmail) {
                    alert('Please provide a name and email address!');
                    return;
                  }
                  
                  const profileToInvite = {
                    personalDetails: {
                      firstName: inviteName.split(' ')[0] || 'New',
                      lastName: inviteName.split(' ').slice(1).join(' ') || 'Member',
                      dob: '1995-01-01',
                      gender: 'Male' as const,
                      phone: '+1 (555) 019-2834',
                      email: inviteEmail,
                      address: 'San Francisco, CA',
                      emergencyContact: 'Jane Doe (Sister) - +1 (555) 019-2839'
                    },
                    employmentInfo: {
                      employeeId: `EMP-${Math.floor(100 + Math.random() * 900)}`,
                      department: inviteDept,
                      designation: inviteDesignation,
                      employmentType: 'Full-Time',
                      joiningDate: new Date().toISOString().split('T')[0],
                      reportingManagerId: 'emp-101',
                      salary: 85000
                    },
                    documents: {
                      citizenshipVerified: false,
                      passportVerified: false,
                      contractSigned: false,
                      bankDetailsSubmitted: false
                    },
                    assetsAllocated: {
                      laptop: false,
                      idCard: false,
                      simCard: false,
                      accessCard: false
                    },
                    checklist: {
                      emailCreated: false,
                      payrollAdded: false,
                      systemAccessGranted: false,
                      trainingCompleted: false
                    }
                  };

                  handleAddOnboarding(profileToInvite);
                  setShowInviteModal(false);
                  
                  // Reset form fields
                  setInviteName('');
                  setInviteEmail('');
                  setInviteDept('Engineering');
                  setInviteRole('Employee');
                  setInviteDesignation('Software Engineer');

                  // Show success toast
                  setToastMessage(`Workspace invite sent to ${inviteEmail}!`);
                  setTimeout(() => setToastMessage(null), 4000);
                }}
                className="px-4 py-2 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-md shadow-teal-950/10 transition cursor-pointer"
              >
                Send Invitation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Toast Notifications */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-fadeIn bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 border border-slate-850 text-xs font-bold">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
