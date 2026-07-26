import React, { useState } from 'react';
import { Role } from '../../types';
import { Shield, Key, Mail, User, UserPlus, ArrowRight, CheckCircle, RefreshCw, Eye, EyeOff } from 'lucide-react';

interface AuthModuleProps {
  onLoginSuccess: (role: Role, username: string) => void;
}

type AuthScreen = 'login' | 'register' | 'forgot' | 'reset';

export default function AuthModule({ onLoginSuccess }: AuthModuleProps) {
  const [screen, setScreen] = useState<AuthScreen>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role>('Super Admin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Pre-configured profiles for quick demo access
  const QUICK_PROFILES = [
    { name: 'Alex Rivera', role: 'Super Admin' as Role, email: 'alex@techmandu.com', avatar: 'AR', desc: 'Full platform access' },
    { name: 'Elena Rostova', role: 'HR' as Role, email: 'elena@techmandu.com', avatar: 'ER', desc: 'Manage roster & onboarding' },
    { name: 'Marcus Chen', role: 'Manager' as Role, email: 'marcus@techmandu.com', avatar: 'MC', desc: 'Roster & approvals' },
    { name: 'Sarah Jenkins', role: 'Team Lead' as Role, email: 'sarah@techmandu.com', avatar: 'SJ', desc: 'Assign tasks & track' },
    { name: 'David Kim', role: 'Employee' as Role, email: 'david@techmandu.com', avatar: 'DK', desc: 'Check in & tasks view' }
  ];

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    setTimeout(() => {
      setLoading(false);
      // Simple validation bypass for demo
      if (email && password) {
        // Try matching quick profile for avatar/name consistency
        const matched = QUICK_PROFILES.find(p => p.email.toLowerCase() === email.toLowerCase());
        if (matched) {
          onLoginSuccess(matched.role, matched.name);
        } else {
          // Fallback
          const namePart = email.split('@')[0];
          const display = namePart.charAt(0).toUpperCase() + namePart.slice(1);
          onLoginSuccess(selectedRole, display);
        }
      } else {
        setMessage({ type: 'error', text: 'Please fill in both email and password.' });
      }
    }, 800);
  };

  const handleQuickLogin = (role: Role, name: string, profileEmail: string) => {
    setLoading(true);
    setMessage(null);
    setEmail(profileEmail);
    setPassword('••••••••');
    setTimeout(() => {
      setLoading(false);
      onLoginSuccess(role, name);
    }, 500);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !username) {
      setMessage({ type: 'error', text: 'Please enter a username, email, and password.' });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setMessage({ type: 'success', text: 'Account created successfully! You can now log in.' });
      setScreen('login');
    }, 1000);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setMessage({ type: 'error', text: 'Please provide your registered email.' });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setMessage({ type: 'success', text: 'Password reset link sent to your email address.' });
      setScreen('reset');
    }, 1000);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setMessage({ type: 'error', text: 'Please enter a new password.' });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setMessage({ type: 'success', text: 'Your password has been securely reset. Try logging in now!' });
      setScreen('login');
    }, 1000);
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-8 py-10 animate-fadeIn text-slate-800">
      {/* Brand Logo and Title */}
      <div className="flex flex-col items-center text-center space-y-3">
        <div className="h-12 w-12 bg-teal-600 rounded-2xl flex items-center justify-center shadow-md shadow-teal-600/15">
          <Shield className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">Techmandu</h1>
          <p className="text-xs text-teal-600 font-extrabold uppercase tracking-widest mt-0.5">Workforce Hub</p>
        </div>
      </div>

      {/* Form title */}
      <div className="text-center space-y-1.5">
        {screen === 'login' && (
          <>
            <h2 className="text-lg font-black text-slate-900">Sign In to Your Workspace</h2>
            <p className="text-xs text-slate-500 font-medium">Enter credentials below or access via Predefined Corporate Roles</p>
          </>
        )}
        {screen === 'register' && (
          <>
            <h2 className="text-lg font-black text-slate-900">Create Corporate Account</h2>
            <p className="text-xs text-slate-500 font-medium">Sign up to request access to the Techmandu Workforce network</p>
          </>
        )}
        {screen === 'forgot' && (
          <>
            <h2 className="text-lg font-black text-slate-900">Forgot Your Password?</h2>
            <p className="text-xs text-slate-500 font-medium">Provide your email address to receive a secured verification link</p>
          </>
        )}
        {screen === 'reset' && (
          <>
            <h2 className="text-lg font-black text-slate-900">Secure Password Reset</h2>
            <p className="text-xs text-slate-500 font-medium">Create a new corporate-strength master password</p>
          </>
        )}
      </div>

      {/* Alert Message Box */}
      {message && (
        <div className={`p-4 rounded-xl border text-xs font-semibold leading-relaxed ${
          message.type === 'success' 
            ? 'bg-teal-50 border-teal-200 text-teal-800' 
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {message.text}
        </div>
      )}

      {/* DYNAMIC FORMS */}
      {screen === 'login' && (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Corporate Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@techmandu.com"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Access Password</label>
              <button
                type="button"
                onClick={() => setScreen('forgot')}
                className="text-[10px] text-teal-600 hover:text-teal-700 font-black tracking-wide uppercase transition"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Key className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sandbox Role Override Selector inside login for testing */}
          {!QUICK_PROFILES.some(p => p.email.toLowerCase() === email.toLowerCase()) && email && (
            <div className="p-3 bg-slate-100/50 border border-slate-200 rounded-xl animate-fadeIn space-y-1.5">
              <label className="block text-[9px] font-black text-teal-600 uppercase tracking-widest">Configure Account Role</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as Role)}
                className="w-full bg-white text-xs font-bold text-slate-700 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-teal-500"
              >
                <option value="Super Admin">Super Admin (All tabs)</option>
                <option value="HR">HR Specialist</option>
                <option value="Manager">Operations Manager</option>
                <option value="Team Lead">Team Lead</option>
                <option value="Employee">Frontline Employee</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Verify & Establish Session</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {screen === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Your Display Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Wolf Pixel"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Corporate Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="wolf@techmandu.com"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Choose Master Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Key className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Register Account</span>
                <UserPlus className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {screen === 'forgot' && (
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Registered Corporate Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@techmandu.com"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Request Recovery Link</span>}
          </button>
        </form>
      )}

      {screen === 'reset' && (
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">New Security Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Key className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Confirm New Password</span>}
          </button>
        </form>
      )}

      {/* Links for navigating between screen states */}
      <div className="text-center pt-2">
        {screen === 'login' ? (
          <p className="text-xs font-bold text-slate-500">
            New to Techmandu?{' '}
            <button onClick={() => setScreen('register')} className="text-teal-600 hover:text-teal-700 font-extrabold transition cursor-pointer">
              Create an account
            </button>
          </p>
        ) : (
          <button onClick={() => setScreen('login')} className="text-xs font-bold text-slate-500 hover:text-slate-800 font-semibold transition cursor-pointer">
            ← Back to Login Screen
          </button>
        )}
      </div>

      {/* QUICK Corporate Role Simulator Section (High usability shortcut) */}
      {screen === 'login' && (
        <div className="pt-6 border-t border-slate-200/80 space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
            Instant Corporate Roles Sandbox Access
          </p>
          <p className="text-[10px] text-slate-500 font-medium text-center -mt-1.5 leading-relaxed">
            Skip standard credentials by clicking a verified workforce profile below:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUICK_PROFILES.map((p) => (
              <button
                key={p.role}
                type="button"
                onClick={() => handleQuickLogin(p.role, p.name, p.email)}
                className="flex items-center gap-2.5 p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-left transition cursor-pointer shadow-2xs hover:border-slate-300"
              >
                <div className="h-6 w-6 rounded-lg bg-teal-50 border border-teal-200/40 text-[9px] font-black text-teal-600 flex items-center justify-center">
                  {p.avatar}
                </div>
                <div className="truncate">
                  <p className="text-xs font-extrabold text-slate-800 leading-tight">{p.name}</p>
                  <p className="text-[9px] text-slate-400 font-bold tracking-tight">{p.role} • {p.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Footer info */}
      <div className="text-center text-[10px] text-slate-400 font-semibold pt-4">
        © 2026 Techmandu Technologies. Built for Enterprise Scale Operations.
      </div>
    </div>
  );
}
