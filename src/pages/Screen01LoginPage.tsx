import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, LogIn, Mail, Sparkles } from 'lucide-react';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext';
import { DEMO_ACCOUNTS } from '../data/sampleSeedData';
import { gymService } from '../services/gymService';
import { BrandLogo } from '../components/BrandLogo';
import { TiltText } from '../components/Tilt';

export function Screen01LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await login(identifier.trim(), password, rememberMe);
      navigate(getDefaultRouteForRole(session.user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setForgotMessage(null);
    try {
      const res = await gymService.forgotPassword(forgotEmail.trim());
      setForgotMessage(res.message);
    } catch (err) {
      setForgotMessage(err instanceof Error ? err.message : 'Unable to initiate password reset');
    }
  }

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 dark-grid-bg">
      <div className="max-w-5xl w-full mx-auto grid lg:grid-cols-12 gap-8 items-center">
        {/* Left Brand & Demo Access Helper */}
        <div className="lg:col-span-6 space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-[#39FF14] transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Public Website
          </Link>

          <BrandLogo />

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#39FF14]/15 border border-[#39FF14]/35 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">
              Secure Role-Based Portal
            </span>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-black tracking-tight text-white">
              <TiltText text="Gym Management System Login" />
            </h1>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              Sign in with your email or registered Indian mobile number. You will be automatically routed to your role-specific workspace.
            </p>
          </div>

          <div className="rounded-2xl bg-[#11131a] border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#39FF14] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Demo Role Quick-Fill (Sample Accounts)
              </p>
              <span className="text-[11px] text-zinc-500">Pass: IronForce@2026</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => {
                    setIdentifier(acc.email);
                    setPassword(acc.password);
                    setError(null);
                  }}
                  className="text-left rounded-xl bg-[#181b24] border border-white/10 p-3 hover:border-[#39FF14]/60 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{acc.label}</span>
                    <span className="text-[10px] font-bold uppercase text-[#39FF14]">Fill</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 truncate mt-0.5">{acc.email}</p>
                  <p className="text-[10px] text-zinc-500 mt-1 line-clamp-1">{acc.note}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl bg-[#111218] border border-white/10 p-6 sm:p-8 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Welcome Back</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your Iron Force credentials to continue.
            </p>

            {error && (
              <div className="mt-5 rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Email or Phone Number
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="owner@ironforcefitness.in or +91 98765 43210"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-11 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-white/20 accent-[#39FF14]"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-[#39FF14] font-semibold hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#39FF14] py-3.5 text-xs font-black uppercase tracking-wider text-black neon-glow-hover transition disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                {submitting ? 'Signing In...' : 'Sign In to Portal'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <p className="text-xs text-zinc-400">
                New to Iron Force Fitness Club?{' '}
                <Link to="/join" className="text-[#39FF14] font-bold hover:underline">
                  Register Online Here →
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#39FF14]">
              <KeyRound className="h-5 w-5" />
              <h3 className="font-display text-lg font-bold text-white">Reset Password</h3>
            </div>
            <p className="text-xs text-zinc-400">
              Enter your registered email address to request password recovery.
            </p>
            {forgotMessage && (
              <div className="rounded-xl bg-[#39FF14]/10 border border-[#39FF14]/35 p-3 text-xs text-[#39FF14]">
                {forgotMessage}
              </div>
            )}
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="your.email@example.in"
                className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-full bg-[#39FF14] py-2.5 text-xs font-black uppercase text-black cursor-pointer"
                >
                  Request Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(false);
                    setForgotMessage(null);
                  }}
                  className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
