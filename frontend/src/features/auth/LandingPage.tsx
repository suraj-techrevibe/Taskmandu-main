import React from 'react';
import {
  Shield,
  ArrowRight,
  Clock,
  CalendarDays,
  UserRound,
  Umbrella,
  KanbanSquare,
  BarChart3,
  Lock,
  Server,
  Workflow,
} from 'lucide-react';

interface LandingPageProps {
  onSignIn: () => void;
}

const FEATURES = [
  {
    icon: <Clock className="w-5 h-5 text-teal-600" />,
    title: 'Attendance & Shift Tracking',
    description: 'GPS-based check-in/check-out with automatic late detection and working-hours computation.',
  },
  {
    icon: <CalendarDays className="w-5 h-5 text-teal-600" />,
    title: 'Roster Management',
    description: 'Build weekly shifts per department, assign teams, and clone schedules across work cycles.',
  },
  {
    icon: <UserRound className="w-5 h-5 text-teal-600" />,
    title: 'Onboarding & Offboarding',
    description: 'Structured onboarding checklists, document verification, and secure employee deactivation.',
  },
  {
    icon: <Umbrella className="w-5 h-5 text-teal-600" />,
    title: 'Leave Management',
    description: 'Apply, approve, or reject leave requests with automatic attendance and roster reconciliation.',
  },
  {
    icon: <KanbanSquare className="w-5 h-5 text-teal-600" />,
    title: 'Tasks & Projects',
    description: 'Assign work with priorities and due dates, track status, and collaborate with inline comments.',
  },
  {
    icon: <BarChart3 className="w-5 h-5 text-teal-600" />,
    title: 'Reports & Analytics',
    description: 'Workforce, attendance, and HR reports with one-click CSV export for the whole organization.',
  },
];

export default function LandingPage({ onSignIn }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Top navigation */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 bg-teal-800 text-white font-black rounded-xl flex items-center justify-center shadow-md shadow-teal-900/20">
              TM
            </div>
            <div className="leading-tight">
              <p className="font-black text-sm tracking-tight text-slate-900 uppercase">Techmandu</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Workforce Hub</p>
            </div>
          </div>
          <button
            onClick={onSignIn}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition shadow-xs cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #0d9488 0%, transparent 45%), radial-gradient(circle at 80% 60%, #134e4a 0%, transparent 50%)',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-5 lg:px-8 py-24 lg:py-32 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 text-teal-300 text-[10px] font-black uppercase tracking-widest mb-6">
            <Shield className="w-3.5 h-3.5" />
            Enterprise Workforce Management
          </div>
          <h1 className="text-4xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            Your Workforce,
            <br />
            <span className="text-teal-400">Perfectly Orchestrated.</span>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-sm lg:text-base text-slate-400 font-medium leading-relaxed">
            Techmandu unifies attendance, rosters, onboarding, leave, tasks, and reporting in one secure
            workspace — built for teams that operate at enterprise scale.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onSignIn}
              className="w-full sm:w-auto px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-black transition shadow-lg shadow-teal-600/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              Sign In to Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onSignIn}
              className="w-full sm:w-auto px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-black transition cursor-pointer"
            >
              Create an Account
            </button>
          </div>

          {/* Trust strip */}
          <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-[11px] font-bold text-slate-400">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-teal-500" /> Role-based access control
            </span>
            <span className="flex items-center gap-2">
              <Server className="w-3.5 h-3.5 text-teal-500" /> Secure session management
            </span>
            <span className="flex items-center gap-2">
              <Workflow className="w-3.5 h-3.5 text-teal-500" /> Real-time workforce tracking
            </span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-5 lg:px-8 py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-[10px] font-black text-teal-600 uppercase tracking-widest mb-2">
            Platform Capabilities
          </p>
          <h2 className="text-2xl lg:text-4xl font-black text-slate-900 tracking-tight">
            Everything your workforce needs, in one place
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="group p-6 rounded-2xl border border-slate-100 bg-white hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5 transition"
            >
              <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 transition-colors [&>svg]:group-hover:text-white">
                {feature.icon}
              </div>
              <h3 className="text-sm font-black text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-xs font-medium text-slate-500 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-slate-950">
        <div className="max-w-4xl mx-auto px-5 lg:px-8 py-16 lg:py-20 text-center">
          <h2 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
            Ready to run your workforce on Techmandu?
          </h2>
          <p className="mt-3 text-sm text-slate-400 font-medium">
            Sign in with your corporate credentials to access your workspace.
          </p>
          <button
            onClick={onSignIn}
            className="mt-7 px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-black transition shadow-lg shadow-teal-600/25 cursor-pointer"
          >
            Get Started
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white">
        <div className="max-w-6xl mx-auto px-5 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-teal-800 text-white font-black rounded-lg flex items-center justify-center text-[10px]">
              TM
            </div>
            <p className="text-xs font-black text-slate-900 uppercase tracking-tight">Techmandu</p>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold">
            © 2026 Techmandu Technologies. Built for Enterprise Scale Operations.
          </p>
        </div>
      </footer>
    </div>
  );
}
