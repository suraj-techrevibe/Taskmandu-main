import React, { useState, useEffect, useRef } from 'react';
import { Employee, Roster, Attendance, Task, Role, JobApplication, UpcomingInterview, LeaveRequest } from '../../types';
import { getTodaySessions } from '../../services/attendance';
import { 
  Users, 
  UserCheck, 
  Calendar, 
  Clock, 
  ArrowRight, 
  TrendingUp, 
  MoreVertical, 
  ChevronLeft, 
  ChevronRight, 
  UserPlus, 
  Briefcase, 
  CalendarDays,
  Plus,
  ChevronDown,
  Mail,
  CalendarDays as CalendarIcon,
  FileText,
  AlertCircle,
  MapPin,
  X,
  Play,
  Power,
  CheckCircle2,
  Building,
  Home
} from 'lucide-react';

interface DashboardModuleProps {
  employees: Employee[];
  rosters: Roster[];
  attendances: Attendance[];
  tasks: Task[];
  currentRole: Role;
  jobApplications: JobApplication[];
  upcomingInterviews: UpcomingInterview[];
  leaveRequests?: LeaveRequest[];
  currentUserName?: string;
  currentEmployeeId?: string | null;
  onNavigateTab?: (tabId: string) => void;
  onViewRecruitment: () => void;
  onCheckIn?: (locationType: 'Onsite' | 'WFH') => void;
  onCheckOut?: () => void;
}

export default function DashboardModule({
  employees,
  rosters,
  attendances,
  tasks,
  currentRole,
  jobApplications = [],
  upcomingInterviews = [],
  leaveRequests = [],
  currentUserName = 'Wolf Pixel',
  currentEmployeeId,
  onNavigateTab,
  onViewRecruitment,
  onCheckIn,
  onCheckOut
}: DashboardModuleProps) {
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'1d' | '7d' | '1m' | '1y' | 'All'>('7d');
  const [isAddNewOpen, setIsAddNewOpen] = useState(false);
  const [activePerformerId, setActivePerformerId] = useState<string | null>(null);

  // Real "today" (UTC, matching the seeded demo dataset)
  const realToday = new Date();
  const today = realToday.toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);

  // Quick Attendance states and handlers
  const [quickNotes, setQuickNotes] = useState('');
  const [quickLocation, setQuickLocation] = useState<'onsite' | 'remote'>('onsite');

  // Find the current user's employee record from real data
  const myEmployee =
    employees.find((e) => e.id === currentEmployeeId) ??
    employees.find((e) => `${e.firstName} ${e.lastName}` === currentUserName);

  // Today's check-in status, fetched live from the attendance API
  const [myTodaySessions, setMyTodaySessions] = useState<Attendance[]>([]);
  const [myTodayTotalHours, setMyTodayTotalHours] = useState(0);
  const [myTodayActiveSession, setMyTodayActiveSession] = useState<Attendance | null>(null);
  const [myTodayLoading, setMyTodayLoading] = useState(true);
  const [myTodayError, setMyTodayError] = useState(false);
  const loadedOnceRef = useRef(false);

  const refreshMyToday = async () => {
    if (!loadedOnceRef.current) setMyTodayLoading(true);
    try {
      const result = await getTodaySessions();
      setMyTodaySessions(result.sessions);
      setMyTodayTotalHours(result.totalWorkingHours);
      setMyTodayActiveSession(result.activeSession);
      setMyTodayError(false);
    } catch {
      setMyTodayError(true);
    } finally {
      loadedOnceRef.current = true;
      setMyTodayLoading(false);
    }
  };

  useEffect(() => {
    void refreshMyToday();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myEmployee?.id]);

  const [quickBusy, setQuickBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<'checkin' | 'checkout' | null>(null);

  // Elapsed time since check-in
  const [elapsedMinutes, setElapsedMinutes] = useState(0);

  useEffect(() => {
    if (!myTodayActiveSession?.checkInTime) {
      setElapsedMinutes(0);
      return;
    }

    const calcElapsed = () => {
      const checkIn = new Date(myTodayActiveSession.checkInTime);
      const now = new Date();
      const diffMs = now.getTime() - checkIn.getTime();
      setElapsedMinutes(Math.floor(diffMs / 60000));
    };

    calcElapsed();
    const interval = setInterval(calcElapsed, 60000);
    return () => clearInterval(interval);
  }, [myTodayActiveSession?.checkInTime]);

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  const elapsedMins = elapsedMinutes % 60;
  const elapsedDisplay = elapsedHours > 0 ? `${elapsedHours}h ${elapsedMins}m` : `${elapsedMins}m`;

  // Total accumulated time today (completed sessions + current session elapsed)
  const totalAccumulatedMinutes = myTodayTotalHours * 60 + (myTodayActiveSession ? elapsedMinutes : 0);
  const totalAccumulatedHours = Math.floor(totalAccumulatedMinutes / 60);
  const totalAccumulatedMins = Math.round(totalAccumulatedMinutes % 60);
  const totalAccumulatedDisplay = totalAccumulatedHours > 0
    ? `${totalAccumulatedHours}h ${totalAccumulatedMins}m`
    : `${totalAccumulatedMins}m`;

  const handleQuickCheckIn = async () => {
    if (!onCheckIn) return;
    setQuickBusy(true);
    try {
      await onCheckIn(quickLocation === 'onsite' ? 'Onsite' : 'WFH');
      setQuickNotes('');
      void refreshMyToday();
    } finally {
      setQuickBusy(false);
    }
  };

  const handleQuickCheckOut = async () => {
    if (!onCheckOut) return;
    setQuickBusy(true);
    try {
      await onCheckOut();
      setQuickNotes('');
      void refreshMyToday();
    } finally {
      setQuickBusy(false);
    }
  };

  // Dynamic real counts from the platform
  const activeStaffCount = employees.filter(e => e.status === 'Active').length;
  
  // Calculate stats based on actual data
  const todayAttendances = attendances.filter(a => a.date === today);
  const presentCount = todayAttendances.filter(a => ['Present', 'Late', 'Half Day'].includes(a.status)).length;
  const onLeaveCount = todayAttendances.filter(a => a.status === 'Leave').length;
  
  // Roster stats for today
  const rosteredEmployeeIds = rosters
    .filter(r => r.date === today)
    .reduce((acc, r) => [...acc, ...r.employeeIds], [] as string[]);
  const uniqueRosteredCount = Array.from(new Set(rosteredEmployeeIds)).length;

  const displayAttendance = presentCount;
  const displayAbsent = Math.max(0, uniqueRosteredCount - presentCount);
  const displayLeaveApply = leaveRequests.filter(l => l.status === 'Pending').length;

  // We map performers dynamically from our actual employees state for high usability
  const performerEmployees = employees.slice(0, 6);
  const PERFORMERS = performerEmployees.map((emp, idx) => {
    const initials = `${emp.firstName[0]}${emp.lastName[0]}`;
    const assignedTasks = tasks.filter(t => (t.assignedToId || []).includes(emp.id));
    const completedTasks = assignedTasks.filter(t => t.status === 'Completed').length;
    const score = assignedTasks.length > 0 ? Math.round((completedTasks / assignedTasks.length) * 100) : 0;
    const colors = [
      'bg-teal-50 text-teal-750 text-teal-800',
      'bg-indigo-50 text-indigo-750 text-indigo-800',
      'bg-emerald-50 text-emerald-750 text-emerald-800',
      'bg-violet-50 text-violet-750 text-violet-800',
      'bg-amber-50 text-amber-750 text-amber-800',
      'bg-rose-50 text-rose-750 text-rose-800'
    ];
    return {
      id: emp.id,
      name: `${emp.firstName} ${emp.lastName}`,
      email: emp.email,
      designation: emp.designation,
      score: score,
      initials: initials,
      colorClass: colors[idx % colors.length]
    };
  });

  // Real calendar week (Mon-Sun) containing today
  const dayOfWeek = (realToday.getDay() + 6) % 7;
  const monday = new Date(realToday);
  monday.setDate(realToday.getDate() - dayOfWeek);
  const WEEK_DAYS = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3),
      num: String(d.getDate()).padStart(2, '0'),
      dateStr: iso
    };
  });
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const weekPeriodLabel = `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const monthLabel = monday.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Dynamically query rosters for selectedDate
  const dayRosters = rosters.filter(r => r.date === selectedDate);

  // Real recruitment pipeline for the selected period filter
  const PERIOD_LABELS: Record<string, string> = {
    '1d': 'Today',
    '7d': 'Last 7 days',
    '1m': 'Last 30 days',
    '1y': 'Last 12 months',
    'All': 'All time'
  };
  const PERIOD_DAYS: Record<string, number> = { '1d': 1, '7d': 7, '1m': 30, '1y': 365, 'All': Infinity };
  const periodDays = PERIOD_DAYS[selectedTimeFilter];
  const periodMs = periodDays * 86400000;
  const periodApps = jobApplications.filter(a => periodDays === Infinity || (Date.now() - new Date(a.appliedDate).getTime()) < periodMs);
  const PIPELINE_STAGES = ['Applied', 'Screening', 'Technical Round', 'Manager Round', 'HR Round', 'Offer Extended', 'Hired', 'Rejected'];
  const stageCounts = PIPELINE_STAGES.map(stage => ({
    stage,
    count: periodApps.filter(a => a.stage === stage).length
  }));
  const maxStageCount = Math.max(1, ...stageCounts.map(s => s.count));
  const periodLabel = PERIOD_LABELS[selectedTimeFilter];

  const handleActionClick = (performerName: string, actionType: string, tabId: string) => {
    setActivePerformerId(null);
    setTimeout(() => {
      if (onNavigateTab) {
        onNavigateTab(tabId);
      }
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-800">
      
      {/* Top Welcome Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Welcome Back, {currentUserName} 👋
          </h1>
          <p className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-widest">
            Your Team's Success Starts Here. Let's Make Progress Together!
          </p>
        </div>

        {/* Date period selector and Add New action button */}
        <div className="flex items-center gap-2.5 relative">
          <div className="bg-white border border-slate-150 px-3.5 py-2 rounded-xl flex items-center gap-2 shadow-xs">
            <CalendarIcon className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-650 text-slate-600">{weekPeriodLabel}</span>
          </div>

          <div className="relative">
            <button 
              onClick={() => setIsAddNewOpen(!isAddNewOpen)}
              className="bg-teal-800 hover:bg-teal-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-teal-900/10 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New</span>
              <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${isAddNewOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Absolute positioning Dropdown for rapid actions */}
            {isAddNewOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsAddNewOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-150 rounded-xl shadow-lg py-2 z-40 animate-fadeIn text-left">
                  <div className="px-3.5 py-1.5 border-b border-slate-50">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Quick Actions</p>
                  </div>
                  <button 
                    onClick={() => { setIsAddNewOpen(false); if (onNavigateTab) onNavigateTab('roster'); }}
                    className="w-full px-3.5 py-2.5 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2.5 transition cursor-pointer text-left"
                  >
                    <Calendar className="w-3.5 h-3.5 text-teal-600" />
                    <span>Create Roster Shift</span>
                  </button>
                  <button 
                    onClick={() => { setIsAddNewOpen(false); if (onNavigateTab) onNavigateTab('attendance'); }}
                    className="w-full px-3.5 py-2.5 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2.5 transition cursor-pointer text-left"
                  >
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Log Attendance Record</span>
                  </button>
                  <button 
                    onClick={() => { setIsAddNewOpen(false); if (onNavigateTab) onNavigateTab('leave'); }}
                    className="w-full px-3.5 py-2.5 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2.5 transition cursor-pointer text-left"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-orange-600" />
                    <span>Apply Leave Request</span>
                  </button>
                  <button 
                    onClick={() => { setIsAddNewOpen(false); if (onNavigateTab) onNavigateTab('projects'); }}
                    className="w-full px-3.5 py-2.5 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2.5 transition cursor-pointer text-left"
                  >
                    <FileText className="w-3.5 h-3.5 text-violet-600" />
                    <span>Assign Project Task</span>
                  </button>
                  <button 
                    onClick={() => { setIsAddNewOpen(false); if (onNavigateTab) onNavigateTab('recruitment'); }}
                    className="w-full px-3.5 py-2.5 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2.5 transition cursor-pointer text-left"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-rose-600" />
                    <span>Add Candidate Profile</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Three Premium Minimal Statistics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Metric 1: Attendance */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs transition hover:shadow-md hover:border-slate-200">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-black text-slate-900">{displayAttendance}</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Attendance (Today)</p>
            </div>
          </div>
          <div className="border-t border-dashed border-slate-100 mt-4 pt-3 flex items-center justify-between">
            <p className="text-[10px] text-slate-450 text-slate-400 font-bold">Active staff logged check-in</p>
            <button 
              onClick={() => { if (onNavigateTab) onNavigateTab('attendance'); }}
              className="text-[11px] font-extrabold text-teal-600 hover:text-teal-700 flex items-center gap-1 transition cursor-pointer"
            >
              <span>View details</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Metric 2: Absent */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs transition hover:shadow-md hover:border-slate-200">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-black text-slate-900">{displayAbsent}</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Absent Today</p>
            </div>
          </div>
          <div className="border-t border-dashed border-slate-100 mt-4 pt-3 flex items-center justify-between">
            <p className="text-[10px] text-slate-450 text-slate-400 font-bold">Pending today's shift roster</p>
            <button 
              onClick={() => { if (onNavigateTab) onNavigateTab('roster'); }}
              className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition cursor-pointer"
            >
              <span>View details</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Metric 3: Leave Apply */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs transition hover:shadow-md hover:border-slate-200">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-black text-slate-900">{displayLeaveApply}</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Leaves</p>
            </div>
          </div>
          <div className="border-t border-dashed border-slate-100 mt-4 pt-3 flex items-center justify-between">
            <p className="text-[10px] text-slate-450 text-slate-400 font-bold">Applications requiring action</p>
            <button 
              onClick={() => { if (onNavigateTab) onNavigateTab('leave'); }}
              className="text-[11px] font-extrabold text-orange-600 hover:text-orange-750 flex items-center gap-1 transition cursor-pointer"
            >
              <span>View details</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

      </div>

      {/* Schedules (Today) - Full Width Horizontal Section */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
            {selectedDate === today ? 'Schedules (Today)' : `Schedules (${selectedDate})`}
          </span>
          <span className="text-[10px] font-extrabold text-teal-600 bg-teal-50 px-2 py-0.5 rounded">
            {dayRosters.length} Shifts
          </span>
        </div>

        {/* Render shifts dynamically from active rosters state! */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {dayRosters.length > 0 ? (
            dayRosters.map((roster, idx) => {
              const borderColors = [
                'border-teal-500 bg-teal-50/20 hover:bg-teal-50/40',
                'border-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/40',
                'border-orange-500 bg-orange-50/20 hover:bg-orange-50/40',
                'border-violet-500 bg-violet-50/20 hover:bg-violet-50/40'
              ];
              const borderClass = borderColors[idx % borderColors.length];
              
              // Look up employees rostered in this shift
              const shiftStaff = employees.filter(e => roster.employeeIds.includes(e.id));
              
              return (
                <div 
                  key={roster.id} 
                  onClick={() => { if (onNavigateTab) onNavigateTab('roster'); }}
                  className={`pl-3.5 pr-3 py-2.5 border-l-4 rounded-r-xl flex items-center justify-between transition duration-200 cursor-pointer ${borderClass}`}
                >
                  <div className="text-left space-y-0.5">
                    <h4 className="text-xs font-black text-slate-900">{roster.department} Shift</h4>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">
                      {roster.shiftType} &bull; {roster.location}
                    </p>
                    <p className="text-[10px] text-slate-650 text-slate-600 font-extrabold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{roster.startTime} - {roster.endTime}</span>
                    </p>
                  </div>

                  {/* Overlapping employee initials circles */}
                  <div className="flex items-center">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {shiftStaff.slice(0, 3).map((staff) => (
                        <div 
                          key={staff.id} 
                          title={`${staff.firstName} ${staff.lastName}`}
                          className="h-5.5 w-5.5 rounded-full border border-white bg-slate-200 text-[8px] font-black text-slate-700 flex items-center justify-center ring-1 ring-slate-100"
                        >
                          {staff.firstName[0]}{staff.lastName[0]}
                        </div>
                      ))}
                    </div>
                    {shiftStaff.length > 3 && (
                      <span className="text-[9px] font-extrabold text-slate-400 pl-1.5">+{shiftStaff.length - 3}</span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full p-6 border border-dashed border-slate-200 rounded-xl text-center space-y-2">
              <AlertCircle className="w-5 h-5 text-slate-450 text-slate-400 mx-auto" />
              <div>
                <p className="text-xs font-bold text-slate-700">No shifts scheduled</p>
                <p className="text-[10px] text-slate-400 font-semibold leading-tight">No employee shifts are rostered for this date.</p>
              </div>
              {['Super Admin', 'HR', 'Manager', 'Team Lead'].includes(currentRole) && (
                <button 
                  onClick={() => { if (onNavigateTab) onNavigateTab('roster'); }}
                  className="mt-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-black text-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  Schedule Shift
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Left Trend Chart & Performers vs. Right Calendar & Schedules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Line Chart and Top Performers (Col Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Recruitment Pipeline Card - real data by stage */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Recruitment Pipeline</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                  {periodLabel} &bull; {periodApps.length} applications
                </p>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-teal-600 bg-teal-50 px-2 py-1 rounded-md">
                <TrendingUp className="w-3 h-3" />
                <span>{periodApps.filter(a => a.stage === 'Hired').length} Hired</span>
              </div>
            </div>

            {/* Real stage-wise breakdown bars */}
            <div className="space-y-3 pt-2">
              {stageCounts.map(({ stage, count }) => {
                const pct = Math.round((count / maxStageCount) * 100);
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider w-28 shrink-0">{stage}</span>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          stage === 'Hired' ? 'bg-teal-700' : stage === 'Rejected' ? 'bg-rose-400' : 'bg-teal-500/80'
                        }`}
                        style={{ width: `${count > 0 ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-black text-slate-700 w-8 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Performers Table Section */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Top Performers</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Task delivery completion per employee</p>
              </div>
              
              {/* Time pill selector filters */}
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px]">
                {(['1d', '7d', '1m', '1y', 'All'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setSelectedTimeFilter(filter)}
                    className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                      selectedTimeFilter === filter
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Performers grid mapping matching the screenshot bento look */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PERFORMERS.map((perf) => (
                <div key={perf.id} className="relative flex items-center justify-between p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 hover:border-slate-200 transition">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-black text-xs border border-slate-100 shadow-2xs ${perf.colorClass}`}>
                      {perf.initials}
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-extrabold text-slate-900 leading-none">{perf.name}</p>
                        <span className="text-[9px] font-black text-teal-600 bg-teal-50 px-1.5 py-0.2 rounded">{perf.score}% completion</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold mt-1">{perf.designation} &bull; {perf.email}</p>
                    </div>
                  </div>
                  
                  <div className="relative">
                    <button 
                      onClick={() => setActivePerformerId(activePerformerId === perf.id ? null : perf.id)}
                      className="p-1 text-slate-450 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {/* Popover action list for performers */}
                    {activePerformerId === perf.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setActivePerformerId(null)} />
                        <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-150 rounded-xl shadow-lg py-1.5 z-20 animate-fadeIn text-left">
                          <button 
                            onClick={() => handleActionClick(perf.name, 'Assign Task', 'projects')}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-violet-500" />
                            <span>Assign Project Task</span>
                          </button>
                          <button 
                            onClick={() => handleActionClick(perf.name, 'Roster Shift', 'roster')}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5 text-teal-500" />
                            <span>Assign Roster Shift</span>
                          </button>
                          <button 
                            onClick={() => handleActionClick(perf.name, 'Log Attendance Check', 'attendance')}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Review Check-Ins</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Mini Calendar, Schedule Events Queue, Job Applications Banner */}
        <div className="space-y-6">
          
          {/* Quick Attendance Mini-Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs transition hover:shadow-md hover:border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-black text-slate-900 uppercase tracking-tight">Quick Attendance</span>
              </div>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
              </span>
            </div>

            {myTodayLoading ? (
              <div className="space-y-3.5">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Shift Status</p>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">Checking your attendance status...</p>
                </div>
                <div className="h-10 bg-slate-100 animate-pulse rounded-xl"></div>
              </div>
            ) : myTodayError ? (
              <div className="space-y-3.5">
                <div className="bg-rose-50/40 border border-rose-100/60 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-rose-500 uppercase tracking-wider">Status Unavailable</p>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">Could not load your attendance status.</p>
                </div>
                <button
                  onClick={() => void refreshMyToday()}
                  disabled={quickBusy}
                  className="w-full text-center py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-60"
                >
                  Retry
                </button>
              </div>
            ) : myTodaySessions.length === 0 ? (
              // Not checked in yet
              <div className="space-y-3.5">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Shift Status</p>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">Awaiting check-in for today</p>
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={quickNotes}
                    onChange={(e) => setQuickNotes(e.target.value)}
                    placeholder="Quick note (e.g. Starting shifts...)"
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-400 font-medium"
                  />

                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100/80 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setQuickLocation('onsite')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                        quickLocation === 'onsite'
                          ? 'bg-white text-slate-800 shadow-2xs font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MapPin className={`w-3 h-3 ${quickLocation === 'onsite' ? 'text-teal-600' : 'text-slate-400'}`} />
                      <span>🏢 Onsite</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickLocation('remote')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                        quickLocation === 'remote'
                          ? 'bg-white text-slate-800 shadow-2xs font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MapPin className={`w-3 h-3 ${quickLocation === 'remote' ? 'text-teal-600' : 'text-slate-400'}`} />
                      <span>🏠 Remote</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setPendingAction('checkin')}
                    disabled={quickBusy}
                    className="w-full bg-teal-800 hover:bg-teal-700 text-white py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-teal-950/10 hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <span>{quickBusy ? 'Checking In...' : 'Check In Now'}</span>
                    {!quickBusy && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ) : myTodayActiveSession ? (
              // Active session (on shift) - show all sessions and allow checkout
              <div className="space-y-3.5">
                <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Active Shift</p>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">
                    Checked In at {new Date(myTodayActiveSession.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-1.5">
                    <span className="inline-block text-[9px] text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full font-bold animate-pulse">On-Shift</span>
                    <span className="text-[10px] font-extrabold text-emerald-700">{elapsedDisplay} elapsed</span>
                  </div>
                </div>

                {/* Sessions Log */}
                {myTodaySessions.length > 0 && (
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 max-h-32 overflow-y-auto">
                    <div className="space-y-1.5">
                      {myTodaySessions.map((session, idx) => (
                        <div key={session.id} className="flex items-center justify-between text-[10px] px-2 py-1 rounded-lg bg-white border border-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-400 w-4">#{idx + 1}</span>
                            <span className="font-bold text-slate-700">
                              {new Date(session.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {' - '}
                              {session.checkOutTime
                                ? new Date(session.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : <span className="text-teal-600 animate-pulse">now</span>
                              }
                            </span>
                          </div>
                          <span className="font-extrabold text-slate-600">
                            {session.workingHours ? `${session.workingHours.toFixed(1)}h` : elapsedDisplay}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Total accumulated time */}
                <div className="bg-teal-50 border border-teal-100 rounded-xl p-2.5 text-center">
                  <p className="text-[9px] font-black text-teal-500 uppercase tracking-wider">Total Time Today</p>
                  <p className="text-lg font-extrabold text-teal-800">{totalAccumulatedDisplay}</p>
                </div>

                <div className="space-y-2">
                  <textarea
                    value={quickNotes}
                    onChange={(e) => setQuickNotes(e.target.value)}
                    placeholder="Handoff notes or tasks completed..."
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-400 resize-none h-14 font-medium"
                  />

                  <button
                    onClick={() => setPendingAction('checkout')}
                    disabled={quickBusy}
                    className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-orange-900/10 hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <Clock className={`w-3.5 h-3.5 ${quickBusy ? 'animate-spin' : ''}`} />
                    <span>{quickBusy ? 'Checking Out...' : 'Instant Check-Out'}</span>
                  </button>
                </div>
              </div>
            ) : (
              // All sessions completed - show summary and allow re-check-in
              <div className="space-y-3.5">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Shift Status</p>
                  <p className="text-xs font-bold text-slate-700 mt-1">All Shifts Completed Today</p>
                  <div className="mt-2 text-[10px] font-semibold text-slate-500 border-t border-slate-100/60 pt-2">
                    <span className="text-teal-700 font-extrabold">{myTodaySessions.length} session{myTodaySessions.length > 1 ? 's' : ''}</span>
                    <span className="mx-1.5">•</span>
                    <span className="text-slate-700 font-extrabold">{totalAccumulatedDisplay}</span>
                  </div>
                </div>

                {/* Sessions Log */}
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 max-h-32 overflow-y-auto">
                  <div className="space-y-1.5">
                    {myTodaySessions.map((session, idx) => (
                      <div key={session.id} className="flex items-center justify-between text-[10px] px-2 py-1 rounded-lg bg-white border border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-400 w-4">#{idx + 1}</span>
                          <span className="font-bold text-slate-700">
                            {new Date(session.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {' - '}
                            {session.checkOutTime
                              ? new Date(session.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : '--'
                            }
                          </span>
                        </div>
                        <span className="font-extrabold text-slate-600">
                          {session.workingHours ? `${session.workingHours.toFixed(1)}h` : '--'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setPendingAction('checkin')}
                  disabled={quickBusy}
                  className="w-full bg-teal-800 hover:bg-teal-700 text-white py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-teal-950/10 hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Check In Again</span>
                </button>
              </div>
            )}
          </div>

          {/* Mini Calendar Widget */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{monthLabel}</span>
              <div className="flex items-center gap-1">
                <button className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Days display list with Fri 19 Active accent pill */}
            <div className="grid grid-cols-7 gap-1 text-center border-t border-slate-100 pt-3">
              {WEEK_DAYS.map((item) => {
                const isActive = item.dateStr === selectedDate;
                return (
                  <button 
                    key={item.num} 
                    onClick={() => setSelectedDate(item.dateStr)}
                    className="space-y-1.5 focus:outline-none cursor-pointer group"
                  >
                    <span className={`text-[9px] font-black uppercase tracking-wider block transition-colors ${isActive ? 'text-teal-700' : 'text-slate-400 group-hover:text-slate-600'}`}>{item.day}</span>
                    <div className={`mx-auto h-8 w-8 flex items-center justify-center rounded-xl text-xs font-black transition-all ${
                      isActive 
                        ? 'bg-teal-800 text-white shadow-md shadow-teal-900/15 scale-105' 
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}>
                      {item.num}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Job Applications Peach Gradient Banner Card */}
          <div 
            onClick={onViewRecruitment}
            className="rounded-2xl p-6 bg-gradient-to-br from-[#FEF2F2] via-[#FFF1F2] to-[#FFE4E6] border border-[#FECDD3]/40 shadow-xs hover:shadow-md hover:border-[#FECDD3]/80 relative overflow-hidden cursor-pointer transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 group"
          >
            <div className="absolute right-0 bottom-0 opacity-15 pointer-events-none transform translate-x-4 translate-y-4 group-hover:scale-110 transition-transform duration-300">
              <Briefcase className="w-32 h-32 text-rose-500" />
            </div>
            
            <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest block mb-1">Job Applications</span>
            <h3 className="text-lg font-black text-slate-900 leading-tight group-hover:text-rose-700 transition-colors">Job Applications</h3>
            <p className="text-[11px] text-rose-700/85 font-extrabold mt-1 uppercase tracking-wide">
              {jobApplications.length} Candidates Sourced &bull; {jobApplications.filter(a => a.stage === 'Hired').length} Onboarded Hires
            </p>

            {/* Upcoming interviews subsection block */}
            <div className="mt-5 bg-white/70 backdrop-blur-xs rounded-xl p-3 border border-white/60 group-hover:bg-white/90 transition-all duration-300">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Upcoming Interviews</span>
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-700">
                <span>Active Cycle: Standard Loop</span>
                <span className="text-rose-600 font-extrabold">
                  {upcomingInterviews.filter(i => i.status === 'Scheduled').length} candidates scheduled
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Check-In / Check-Out Confirmation Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden text-left">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                {pendingAction === 'checkin' ? (
                  <Play className="w-4 h-4 text-teal-600" />
                ) : (
                  <Power className="w-4 h-4 text-orange-600" />
                )}
                <span>{pendingAction === 'checkin' ? 'Confirm Check-In' : 'Confirm Check-Out'}</span>
              </h3>
              <button
                onClick={() => setPendingAction(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-50 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {pendingAction === 'checkin' ? (
                <>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {myTodaySessions.length > 0
                      ? 'You are about to start a new check-in session. This will add to your total work hours for today.'
                      : 'You are about to check in for today\'s shift. This will start tracking your work hours.'
                    }
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 font-semibold">Location:</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${
                        quickLocation === 'remote' ? 'bg-purple-50 text-purple-800' : 'bg-blue-50 text-blue-800'
                      }`}
                    >
                      {quickLocation === 'remote' ? <Home className="w-3 h-3" /> : <Building className="w-3 h-3" />}
                      {quickLocation === 'remote' ? 'Remote' : 'Onsite'}
                    </span>
                  </div>
                  {myTodaySessions.length > 0 && (
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs text-slate-700">
                      <p className="font-bold">Previous sessions today: <span className="text-teal-700">{totalAccumulatedDisplay}</span></p>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 font-semibold">
                    Confirm to proceed with check-in.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    You are about to check out. This will end your current shift and calculate your working hours.
                  </p>
                  {myTodayActiveSession?.checkInTime && (
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                      <p className="font-bold">Shift Started At:</p>
                      <p>{new Date(myTodayActiveSession.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      <p className="font-bold mt-1">Elapsed: <span className="text-teal-700">{elapsedDisplay}</span></p>
                      {myTodaySessions.length > 1 && (
                        <p className="font-bold mt-1">Total Today: <span className="text-teal-700">{totalAccumulatedDisplay}</span></p>
                      )}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 font-semibold">
                    This action cannot be undone.
                  </p>
                </>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5 p-5">
              <button
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (pendingAction === 'checkin') {
                    void handleQuickCheckIn();
                  } else {
                    void handleQuickCheckOut();
                  }
                  setPendingAction(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black text-white transition cursor-pointer shadow-sm ${
                  pendingAction === 'checkin' ? 'bg-teal-700 hover:bg-teal-800' : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {pendingAction === 'checkin' ? 'Confirm Check-In' : 'Confirm Check-Out'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
