import React, { useState } from 'react';
import { AuthUser } from '../../types';
import { Shield, Key, Mail, User, UserPlus, ArrowRight, RefreshCw, Eye, EyeOff, Lock, Home } from 'lucide-react';
import { login, register, saveSession } from '../../services/auth';
import { toast } from '../../services/toast';

interface AuthModuleProps {
  onLoginSuccess: (user: AuthUser) => void;
  onBack?: () => void;
}

const DEMO_PASSWORD = 'Techmandu@123';

export default function AuthModule({ onLoginSuccess, onBack }: AuthModuleProps) {
  const [screen, setScreen] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const QUICK_PROFILES = [
    { name: 'Alex Rivera', role: 'Super Admin' as const, email: 'alex@techmandu.com', avatar: 'AR', desc: 'Full platform access' },
    { name: 'Elena Rostova', role: 'HR' as const, email: 'elena@techmandu.com', avatar: 'ER', desc: 'Users, invites & onboarding' },
    { name: 'David Kim', role: 'Employee' as const, email: 'david@techmandu.com', avatar: 'DK', desc: 'Check in & tasks view' },
  ];

  const runLogin = async (loginEmail: string, loginPassword: string, successMessage?: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const { user, tokens } = await login(loginEmail, loginPassword);
      saveSession(user, tokens);
      if (successMessage) toast.success(successMessage);
      onLoginSuccess(user);
    } catch {
      // Backend error message (e.g. "Invalid email or password") is surfaced
      // as a toast by the global error handler in services/http.ts.
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setMessage({ type: 'error', text: 'Please fill in both email and password.' });
      return;
    }
    void runLogin(email.trim(), password);
  };

  const handleQuickLogin = (profileEmail: string) => {
    setEmail(profileEmail);
    setPassword(DEMO_PASSWORD);
    void runLogin(profileEmail, DEMO_PASSWORD, 'Welcome back! Session established.');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password) {
      setMessage({ type: 'error', text: 'Please enter a username, email, and password.' });
      return;
    }
    if (password.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      await register({ name: username.trim(), email: email.trim(), password });
      toast.success('Account created successfully! You can now sign in.');
      setPassword('');
      setUsername('');
      setScreen('login');
    } catch {
      // Backend error message is surfaced by the global error handler.
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    toast.info('Please contact your HR administrator to reset your password.');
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
        {screen === 'login' ? (
          <>
            <h2 className="text-lg font-black text-slate-900">Sign In to Your Workspace</h2>
            <p className="text-xs text-slate-500 font-medium">Enter credentials below or access via Predefined Corporate Roles</p>
          </>
        ) : (
          <>
            <h2 className="text-lg font-black text-slate-900">Create Corporate Account</h2>
            <p className="text-xs text-slate-500 font-medium">Sign up to request access to the Techmandu Workforce network</p>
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

      {/* LOGIN FORM */}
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
                autoComplete="email"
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
                onClick={handleForgotPassword}
                className="text-[10px] text-teal-600 hover:text-teal-700 font-black tracking-wide uppercase transition cursor-pointer"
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Establishing Session…</span>
              </>
            ) : (
              <>
                <span>Verify & Establish Session</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* REGISTER FORM */}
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
                autoComplete="name"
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
                autoComplete="email"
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
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars with uppercase & number"
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[9px] text-slate-400 font-semibold">
              Password must be at least 8 characters and include one uppercase letter and one number.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Creating Account…</span>
              </>
            ) : (
              <>
                <span>Register Account</span>
                <UserPlus className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Links for navigating between screen states */}
      <div className="text-center pt-2 space-y-2">
        {screen === 'login' ? (
          <p className="text-xs font-bold text-slate-500">
            New to Techmandu?{' '}
            <button
              onClick={() => {
                setScreen('register');
                setMessage(null);
              }}
              className="text-teal-600 hover:text-teal-700 font-extrabold transition cursor-pointer"
            >
              Create an account
            </button>
          </p>
        ) : (
          <button
            onClick={() => {
              setScreen('login');
              setMessage(null);
            }}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 font-semibold transition cursor-pointer"
          >
            ← Back to Login Screen
          </button>
        )}
        {onBack && (
          <div>
            <button
              onClick={onBack}
              className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3 h-3" />
              Back to Homepage
            </button>
          </div>
        )}
      </div>

      {/* QUICK Corporate Role Simulator Section */}
      {screen === 'login' && (
        <div className="pt-6 border-t border-slate-200/80 space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
            Instant Corporate Roles Sandbox Access
          </p>
          <p className="text-[10px] text-slate-500 font-medium text-center -mt-1.5 leading-relaxed">
            One-click sign-in with seeded workforce profiles (demo credentials):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUICK_PROFILES.map((p) => (
              <button
                key={p.role}
                type="button"
                disabled={loading}
                onClick={() => handleQuickLogin(p.email)}
                className="flex items-center gap-2.5 p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-left transition cursor-pointer shadow-2xs hover:border-slate-300 disabled:opacity-50"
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
