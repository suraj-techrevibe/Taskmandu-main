import React, { useState } from 'react';
import { Employee, Roster, Attendance, Task, Role, JobApplication, UpcomingInterview, LeaveRequest } from '../../types';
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
  CheckCircle,
  FileText,
  AlertCircle,
  MapPin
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
  onNavigateTab?: (tabId: string) => void;
  onViewRecruitment: () => void;
  onCheckIn?: (notes: string, photo: string, gps: { lat: number; lng: number; address: string }) => void;
  onCheckOut?: (notes: string, gps: { lat: number; lng: number; address: string }) => void;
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
  onNavigateTab,
  onViewRecruitment,
  onCheckIn,
  onCheckOut
}: DashboardModuleProps) {
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'1d' | '7d' | '1m' | '1y' | 'All'>('7d');
  const [selectedDate, setSelectedDate] = useState('2026-07-08'); // Center on Wednesday July 8th, 2026 (the standard pre-seeded date)
  const [isAddNewOpen, setIsAddNewOpen] = useState(false);
  const [activePerformerId, setActivePerformerId] = useState<string | null>(null);
  const [performerActionMessage, setPerformerActionMessage] = useState<string | null>(null);

  // Quick Attendance states and handlers
  const [quickNotes, setQuickNotes] = useState('');
  const [quickLocation, setQuickLocation] = useState<'hq' | 'remote'>('hq');

  // Find user's today log (simulated to be 2026-07-08 for 'emp-101')
  const myTodayLog = attendances.find(
    (att) => att.employeeId === 'emp-101' && att.date === '2026-07-08'
  );

  const handleQuickCheckIn = () => {
    if (onCheckIn) {
      const gps = quickLocation === 'hq' 
        ? { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ, 1st Floor' }
        : { lat: 37.3382, lng: -121.8863, address: 'Remote (Home / Cafe)' };
      const defaultPhoto = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200&h=200';
      onCheckIn(quickNotes.trim() || 'Instant Check-In from Dashboard', defaultPhoto, gps);
      setQuickNotes('');
      setPerformerActionMessage('Quick check-in logged successfully!');
      setTimeout(() => setPerformerActionMessage(null), 3000);
    }
  };

  const handleQuickCheckOut = () => {
    if (onCheckOut) {
      const gps = quickLocation === 'hq'
        ? { lat: 37.7749, lng: -122.4194, address: 'San Francisco Office HQ, 1st Floor' }
        : { lat: 37.3382, lng: -121.8863, address: 'Remote (Home / Cafe)' };
      onCheckOut(quickNotes.trim() || 'Instant Check-Out from Dashboard', gps);
      setQuickNotes('');
      setPerformerActionMessage('Quick check-out logged successfully!');
      setTimeout(() => setPerformerActionMessage(null), 3000);
    }
  };

  // Dynamic real counts from the platform
  const activeStaffCount = employees.filter(e => e.status === 'Active').length;
  
  // Calculate stats based on actual data
  const todayAttendances = attendances.filter(a => a.date === '2026-07-08');
  const presentCount = todayAttendances.filter(a => ['Present', 'Late', 'Half Day'].includes(a.status)).length;
  
  // Roster stats for July 8
  const rosteredEmployeeIds = rosters
    .filter(r => r.date === '2026-07-08')
    .reduce((acc, r) => [...acc, ...r.employeeIds], [] as string[]);
  const uniqueRosteredCount = Array.from(new Set(rosteredEmployeeIds)).length;

  const displayAttendance = presentCount > 0 ? presentCount : 8;
  const displayAbsent = Math.max(0, uniqueRosteredCount > 0 ? Math.max(0, uniqueRosteredCount - presentCount) : 2);
  const displayLeaveApply = leaveRequests.filter(l => l.status === 'Pending').length || 3;

  // We map performers dynamically from our actual employees state for high usability
  // Fallback to presets if we have fewer employees than needed
  const performerEmployees = employees.slice(0, 6);
  const PERFORMERS = performerEmployees.map((emp, idx) => {
    const initials = `${emp.firstName[0]}${emp.lastName[0]}`;
    const score = 100 - (idx * 3); // realistic dynamic metric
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

  // Calendar dates mapping matching actual days around Wednesday July 8th, 2026
  const WEEK_DAYS = [
    { day: 'Mon', num: '06', dateStr: '2026-07-06' },
    { day: 'Tue', num: '07', dateStr: '2026-07-07' },
    { day: 'Wed', num: '08', dateStr: '2026-07-08' },
    { day: 'Thu', num: '09', dateStr: '2026-07-09' },
    { day: 'Fri', num: '10', dateStr: '2026-07-10' },
    { day: 'Sat', num: '11', dateStr: '2026-07-11' },
    { day: 'Sun', num: '12', dateStr: '2026-07-12' },
  ];

  // Dynamically query rosters for selectedDate
  const dayRosters = rosters.filter(r => r.date === selectedDate);

  // Chart configs based on time filters
  const getChartConfig = (filter: '1d' | '7d' | '1m' | '1y' | 'All') => {
    switch (filter) {
      case '1d':
        return {
          title: "Today's Recruitment Sourcing",
          period: "Hourly Updates - July 8, 2026",
          steadyText: "Live Funnel Activity",
          pathArea: "M 80,140 C 140,135 180,95 220,115 C 260,125 300,85 340,70 C 380,65 410,135 460,105 C 510,85 540,95 580,95 L 580,160 L 80,160 Z",
          pathLine: "M 80,140 C 140,135 180,95 220,115 C 260,125 300,85 340,70 C 380,65 410,135 460,105 C 510,85 540,95 580,95",
          points: [
            { cx: 80, cy: 140, label: "09:00 AM" },
            { cx: 220, cy: 115, label: "12:00 PM" },
            { cx: 340, cy: 70, label: "03:00 PM" },
            { cx: 460, cy: 105, label: "06:00 PM" },
          ],
          tooltipX: 345,
          tooltipY: 55,
          tooltipTitle: "Sourcing Activity Today",
          tooltipLines: [
            "04 Candidates Sourced",
            "02 Screenings Conducted",
            "01 Manager Interview Scheduled"
          ],
          xAxisStart: "09:00 AM",
          xAxisEnd: "06:00 PM",
          guideText1: "15 Sourced",
          guideText2: "10 Sourced",
          guideText3: "5 Sourced",
          guideText4: "0 Sourced"
        };
      case '1m':
        return {
          title: "Monthly Application Flow",
          period: "July 01 - July 31, 2026",
          steadyText: "High Candidate Interest",
          pathArea: "M 80,110 C 140,90 180,60 220,80 C 260,95 300,50 340,45 C 380,40 410,100 460,70 C 510,50 540,65 580,65 L 580,160 L 80,160 Z",
          pathLine: "M 80,110 C 140,90 180,60 220,80 C 260,95 300,50 340,45 C 380,40 410,100 460,70 C 510,50 540,65 580,65",
          points: [
            { cx: 80, cy: 110, label: "Week 1" },
            { cx: 220, cy: 80, label: "Week 2" },
            { cx: 340, cy: 45, label: "Week 3" },
            { cx: 460, cy: 70, label: "Week 4" },
          ],
          tooltipX: 345,
          tooltipY: 35,
          tooltipTitle: "Week 3 Performance",
          tooltipLines: [
            "42 Referrals & Direct Apps",
            "18 LinkedIn Candidates",
            "05 Agency Submissions"
          ],
          xAxisStart: "Week 1",
          xAxisEnd: "Week 4",
          guideText1: "60 Candidates",
          guideText2: "40 Candidates",
          guideText3: "20 Candidates",
          guideText4: "0 Candidates"
        };
      case '1y':
        return {
          title: "Annual Sourcing Metrics",
          period: "Fiscal Year 2026 Overview",
          steadyText: "Year-on-Year Growth",
          pathArea: "M 80,150 C 140,120 180,100 220,90 C 260,80 300,40 340,35 C 380,30 410,80 460,60 C 510,40 540,50 580,50 L 580,160 L 80,160 Z",
          pathLine: "M 80,150 C 140,120 180,100 220,90 C 260,80 300,40 340,35 C 380,30 410,80 460,60 C 510,40 540,50 580,50",
          points: [
            { cx: 80, cy: 150, label: "Q1" },
            { cx: 220, cy: 90, label: "Q2" },
            { cx: 340, cy: 35, label: "Q3" },
            { cx: 460, cy: 60, label: "Q4" },
          ],
          tooltipX: 345,
          tooltipY: 25,
          tooltipTitle: "Q3 2026 Talent Metrics",
          tooltipLines: [
            "125 Engineering Hires",
            "45 Marketing Associates",
            "18 Corporate Leaders"
          ],
          xAxisStart: "Q1 2026",
          xAxisEnd: "Q4 2026",
          guideText1: "200 Hires",
          guideText2: "150 Hires",
          guideText3: "100 Hires",
          guideText4: "50 Hires"
        };
      case 'All':
        return {
          title: "All-Time Candidate Onboarding",
          period: "Enterprise Launch - Present (2026)",
          steadyText: "Global Talent Pool",
          pathArea: "M 80,120 C 140,100 180,70 220,60 C 260,50 300,30 340,25 C 380,20 410,60 460,50 C 510,35 540,40 580,40 L 580,160 L 80,160 Z",
          pathLine: "M 80,120 C 140,100 180,70 220,60 C 260,50 300,30 340,25 C 380,20 410,60 460,50 C 510,35 540,40 580,40",
          points: [
            { cx: 80, cy: 120, label: "2023" },
            { cx: 220, cy: 60, label: "2024" },
            { cx: 340, cy: 25, label: "2025" },
            { cx: 460, cy: 50, label: "2026" },
          ],
          tooltipX: 345,
          tooltipY: 20,
          tooltipTitle: "Cumulative Records",
          tooltipLines: [
            "1,245 Corporate Hires",
            "342 Freelance Contracts",
            "18 Regional Office Hubs"
          ],
          xAxisStart: "Inception",
          xAxisEnd: "Today (2026)",
          guideText1: "1,500 Hires",
          guideText2: "1,000 Hires",
          guideText3: "500 Hires",
          guideText4: "0 Hires"
        };
      case '7d':
      default:
        return {
          title: "Top Hiring Sources",
          period: "Aug 01, 2024 - Aug 31, 2024",
          steadyText: "Steady Stream",
          pathArea: "M 80,130 C 140,110 180,75 220,105 C 260,115 300,70 340,65 C 380,60 410,120 460,90 C 510,65 540,80 580,80 L 580,160 L 80,160 Z",
          pathLine: "M 80,130 C 140,110 180,75 220,105 C 260,115 300,70 340,65 C 380,60 410,120 460,90 C 510,65 540,80 580,80",
          points: [
            { cx: 80, cy: 130, label: "Aug 01" },
            { cx: 220, cy: 105, label: "Aug 10" },
            { cx: 340, cy: 65, label: "Aug 20" },
            { cx: 460, cy: 90, label: "Aug 31" },
          ],
          tooltipX: 345,
          tooltipY: 50,
          tooltipTitle: "Aug 20 Sourcing Cycle",
          tooltipLines: [
            "10 Ui/Ux Designers",
            "08 Product Designers",
            "02 New Interns"
          ],
          xAxisStart: "Aug 01, 2024",
          xAxisEnd: "Aug 31, 2024",
          guideText1: "$25K Sourced",
          guideText2: "$20K Sourced",
          guideText3: "$15K Sourced",
          guideText4: "$10K Sourced"
        };
    }
  };

  const activeChart = getChartConfig(selectedTimeFilter);

  const handleActionClick = (performerName: string, actionType: string, tabId: string) => {
    setActivePerformerId(null);
    setPerformerActionMessage(`Succesfully requested: "${actionType}" for ${performerName}. Redirecting...`);
    setTimeout(() => {
      setPerformerActionMessage(null);
      if (onNavigateTab) {
        onNavigateTab(tabId);
      }
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-800">
      
      {/* Performer action banner notification */}
      {performerActionMessage && (
        <div className="fixed top-6 right-6 z-50 bg-teal-850 bg-teal-900 text-white px-5 py-3.5 rounded-xl shadow-xl flex items-center gap-3 animate-fadeIn border border-teal-750 text-xs font-bold">
          <CheckCircle className="w-4 h-4 text-teal-300 shrink-0" />
          <span>{performerActionMessage}</span>
        </div>
      )}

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
            <span className="text-xs font-bold text-slate-650 text-slate-600">July 6 - July 12, 2026</span>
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

      {/* Main Grid: Left Trend Chart & Performers vs. Right Calendar & Schedules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Line Chart and Top Performers (Col Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Top Hiring Sources Curve Graph Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">{activeChart.title}</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{activeChart.period}</p>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-teal-600 bg-teal-50 px-2 py-1 rounded-md">
                <TrendingUp className="w-3 h-3" />
                <span>{activeChart.steadyText}</span>
              </div>
            </div>

            {/* Premium Aesthetic Recharts Replacement SVG with custom curve, gradient fills, and tooltips */}
            <div className="relative pt-4">
              <svg viewBox="0 0 600 200" className="w-full h-52 overflow-visible">
                <defs>
                  <linearGradient id="chartTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D9488" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Vertical dotted grid lines matching mockup */}
                <line x1="80" y1="10" x2="80" y2="160" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="180" y1="10" x2="180" y2="160" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="280" y1="10" x2="280" y2="160" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="380" y1="10" x2="380" y2="160" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="480" y1="10" x2="480" y2="160" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />

                {/* Horizontal guide values */}
                <text x="10" y="24" className="text-[9px] font-black fill-slate-400">{activeChart.guideText1}</text>
                <text x="10" y="70" className="text-[9px] font-black fill-slate-400">{activeChart.guideText2}</text>
                <text x="10" y="115" className="text-[9px] font-black fill-slate-400">{activeChart.guideText3}</text>
                <text x="10" y="160" className="text-[9px] font-black fill-slate-400">{activeChart.guideText4}</text>

                {/* Smooth Area Path under curve */}
                <path
                  d={`${activeChart.pathArea}`}
                  fill="url(#chartTealGrad)"
                  className="transition-all duration-500"
                />

                {/* Soft teal line curve exactly matching design */}
                <path
                  d={`${activeChart.pathLine}`}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />

                {/* Points on lines */}
                {activeChart.points.map((p, idx) => (
                  <g key={idx}>
                    <circle 
                      cx={p.cx} 
                      cy={p.cy} 
                      r="4.5" 
                      fill="#0D9488" 
                      stroke="#ffffff" 
                      strokeWidth="2" 
                      className="transition-all duration-500"
                    />
                    <text x={p.cx} y="180" textAnchor="middle" className="text-[9px] font-black fill-slate-400">{p.label}</text>
                  </g>
                ))}

                {/* Dynamic floating tooltip exactly matching the visual mockup style */}
                <g transform={`translate(${activeChart.tooltipX}, ${activeChart.tooltipY})`} className="transition-all duration-550">
                  {/* Tooltip Card background */}
                  <rect width="135" height="70" rx="10" fill="#ffffff" stroke="#E2E8F0" strokeWidth="1" className="shadow-lg" />
                  
                  {/* Content inside tooltip */}
                  <text x="12" y="18" className="text-[9px] font-black fill-slate-450 fill-slate-400 uppercase tracking-wider">{activeChart.tooltipTitle}</text>
                  {activeChart.tooltipLines.map((line, lIdx) => (
                    <text key={lIdx} x="12" y={32 + (lIdx * 12)} className={`text-[10px] ${lIdx === 0 ? 'font-black fill-slate-800' : 'font-semibold fill-slate-600'}`}>{line}</text>
                  ))}
                </g>

                {/* Highlight vertical guide at tooltip marker */}
                <line x1="340" y1="10" x2="340" y2="160" stroke="#0D9488" strokeWidth="1.5" strokeDasharray="3 3" />
              </svg>
            </div>
          </div>

          {/* Top Performers Table Section */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Top Performers</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Workforce Quality & Contribution Index</p>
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
                        <span className="text-[9px] font-black text-teal-600 bg-teal-50 px-1.5 py-0.2 rounded">Score {perf.score}%</span>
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

            {myTodayLog ? (
              myTodayLog.checkOutTime ? (
                // Checked out
                <div className="space-y-3.5">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Shift Status</p>
                    <p className="text-xs font-bold text-slate-700 mt-1">Shift Completed Today 🎉</p>
                    <div className="flex items-center justify-around mt-2.5 text-[10px] font-semibold text-slate-500 border-t border-slate-100/60 pt-2">
                      <div>
                        <span className="block text-slate-400 font-bold uppercase tracking-widest text-[8px]">In</span>
                        <span className="text-slate-700 font-extrabold">{new Date(myTodayLog.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="border-l border-slate-200 h-5"></div>
                      <div>
                        <span className="block text-slate-400 font-bold uppercase tracking-widest text-[8px]">Out</span>
                        <span className="text-slate-700 font-extrabold">{new Date(myTodayLog.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="border-l border-slate-200 h-5"></div>
                      <div>
                        <span className="block text-slate-400 font-bold uppercase tracking-widest text-[8px]">Hours</span>
                        <span className="text-teal-700 font-extrabold">{(myTodayLog.workingHours || 8).toFixed(1)}h</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => { if (onNavigateTab) onNavigateTab('attendance'); }}
                    className="w-full text-center py-2 bg-slate-100 hover:bg-slate-200 text-slate-750 text-slate-700 text-xs font-black rounded-xl transition cursor-pointer"
                  >
                    View History & logs
                  </button>
                </div>
              ) : (
                // Checked in (on shift) - allow checking out
                <div className="space-y-3.5">
                  <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Active Shift</p>
                    <p className="text-xs font-bold text-slate-700 mt-0.5">Checked In at {new Date(myTodayLog.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    <span className="inline-block text-[9px] text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full mt-1.5 font-bold animate-pulse">On-Shift</span>
                  </div>

                  <div className="space-y-2">
                    <textarea
                      value={quickNotes}
                      onChange={(e) => setQuickNotes(e.target.value)}
                      placeholder="Handoff notes or tasks completed..."
                      className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-400 resize-none h-14 font-medium"
                    />

                    <button
                      onClick={handleQuickCheckOut}
                      className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-orange-900/10 hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 animate-spin" />
                      <span>Instant Check-Out</span>
                    </button>
                  </div>
                </div>
              )
            ) : (
              // Not checked in yet
              <div className="space-y-3.5">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Shift Status</p>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">Awaiting check-in for today</p>
                </div>

                <div className="space-y-2.5">
                  {/* Notes input */}
                  <input
                    type="text"
                    value={quickNotes}
                    onChange={(e) => setQuickNotes(e.target.value)}
                    placeholder="Quick note (e.g. Starting shifts...)"
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-400 font-medium"
                  />

                  {/* Location Selector */}
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100/80 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setQuickLocation('hq')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                        quickLocation === 'hq'
                          ? 'bg-white text-slate-800 shadow-2xs font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MapPin className={`w-3 h-3 ${quickLocation === 'hq' ? 'text-teal-600' : 'text-slate-400'}`} />
                      <span>🏢 HQ</span>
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
                    onClick={handleQuickCheckIn}
                    className="w-full bg-teal-800 hover:bg-teal-700 text-white py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-teal-950/10 hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Check In Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mini Calendar Widget */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black text-slate-900 uppercase tracking-tight">July 2026</span>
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

          {/* Schedule Events Queue */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-4">
            
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                {selectedDate === '2026-07-08' ? 'Schedules (Today)' : `Schedules (${selectedDate})`}
              </span>
              <span className="text-[10px] font-extrabold text-teal-600 bg-teal-50 px-2 py-0.5 rounded">
                {dayRosters.length} Shifts
              </span>
            </div>

            {/* Render shifts dynamically from active rosters state! */}
            <div className="space-y-3">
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
                <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center space-y-2">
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

    </div>
  );
}
