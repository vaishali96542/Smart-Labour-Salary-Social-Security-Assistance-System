import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

/* ── Inline SVG icons ── */
const ShieldIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-industrial-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);

const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-industrial-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

export default function LoginPage() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();

  const [punchingId, setPunchingId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /* ── Authentication handler ── */
  const handleLogin = (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);

    // Simulate network delay
    setTimeout(() => {
      // Check workers
      const worker = state.workers.find(
        (w) => w.punchingId === punchingId && w.securityPin === pin
      );
      if (worker) {
        dispatch({ type: 'LOGIN', payload: { ...worker, role: 'worker' } });
        setLoading(false);
        navigate('/worker');
        return;
      }

      // Check HR admins (use employeeId or allow "HR001")
      const admin = state.admins.find(
        (a) =>
          (a.employeeId === punchingId || punchingId === 'HR001') &&
          a.securityPin === pin
      );
      if (admin) {
        dispatch({ type: 'LOGIN', payload: { ...admin, role: 'hr' } });
        setLoading(false);
        navigate('/hr');
        return;
      }

      setLoading(false);
      setError('Invalid Punching ID or Security PIN. Please try again.');
    }, 600);
  };

  /* ── Quick auto-fill helper ── */
  const autoFill = (id, secPin) => {
    setPunchingId(id);
    setPin(secPin);
    setError('');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      {/* Subtle grid background */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(59,130,246,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Radial glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-industrial-600/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        {/* ─── Header ─── */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-industrial-500 to-industrial-700 text-white shadow-lg shadow-industrial-500/20">
            <ShieldIcon />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Smart Labour Salary &amp; SSA
          </h1>
          <p className="mt-1 text-sm text-industrial-300">
            Social Security Assistance System
          </p>
        </div>

        {/* ─── Card ─── */}
        <form
          onSubmit={handleLogin}
          className="rounded-2xl border border-industrial-800/60 bg-industrial-950/80 p-8 shadow-2xl backdrop-blur-sm"
        >
          <h2 className="mb-6 text-lg font-semibold text-white">Sign In</h2>

          {/* Punching ID */}
          <label className="mb-1.5 block text-sm font-medium text-industrial-200">
            Punching ID / Employee ID
          </label>
          <div className="relative mb-4">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <UserIcon />
            </span>
            <input
              type="text"
              value={punchingId}
              onChange={(e) => setPunchingId(e.target.value)}
              placeholder="e.g. 1025"
              className="w-full rounded-lg border border-industrial-700 bg-industrial-900/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-industrial-500 outline-none ring-industrial-500 transition-theme focus:border-industrial-500 focus:ring-2"
            />
          </div>

          {/* Security PIN */}
          <label className="mb-1.5 block text-sm font-medium text-industrial-200">
            Security PIN
          </label>
          <div className="relative mb-2">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <LockIcon />
            </span>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full rounded-lg border border-industrial-700 bg-industrial-900/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-industrial-500 outline-none ring-industrial-500 transition-theme focus:border-industrial-500 focus:ring-2"
            />
          </div>

          {/* Error message */}
          {error && (
            <p className="mb-3 rounded-md bg-red-900/30 px-3 py-2 text-xs font-medium text-red-400">
              {error}
            </p>
          )}

          {/* Sign-in button */}
          <button
            type="submit"
            disabled={loading || !punchingId || !pin}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-industrial-500 to-industrial-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-industrial-500/25 transition-theme hover:from-industrial-400 hover:to-industrial-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Signing In…
              </>
            ) : (
              'Sign In'
            )}
          </button>

          {/* ─── Divider ─── */}
          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-industrial-800" />
            <span className="text-xs font-medium uppercase tracking-widest text-industrial-500">
              Quick Demo
            </span>
            <span className="h-px flex-1 bg-industrial-800" />
          </div>

          {/* ─── Auto-fill buttons ─── */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => autoFill('1025', '1234')}
              className="group rounded-lg border border-industrial-700/50 bg-industrial-900/50 px-3 py-2.5 text-center transition-theme hover:border-industrial-500 hover:bg-industrial-800/70"
            >
              <span className="block text-xs font-bold text-industrial-300 group-hover:text-white">
                Worker
              </span>
              <span className="block text-[11px] text-industrial-500 group-hover:text-industrial-300">
                #1025
              </span>
            </button>
            <button
              type="button"
              onClick={() => autoFill('1026', '5678')}
              className="group rounded-lg border border-industrial-700/50 bg-industrial-900/50 px-3 py-2.5 text-center transition-theme hover:border-industrial-500 hover:bg-industrial-800/70"
            >
              <span className="block text-xs font-bold text-industrial-300 group-hover:text-white">
                Worker
              </span>
              <span className="block text-[11px] text-industrial-500 group-hover:text-industrial-300">
                #1026
              </span>
            </button>
            <button
              type="button"
              onClick={() => autoFill('HR001', '0000')}
              className="group rounded-lg border border-emerald-700/50 bg-emerald-950/30 px-3 py-2.5 text-center transition-theme hover:border-emerald-500 hover:bg-emerald-900/40"
            >
              <span className="block text-xs font-bold text-emerald-400 group-hover:text-emerald-300">
                HR Admin
              </span>
              <span className="block text-[11px] text-emerald-600 group-hover:text-emerald-400">
                Pooja
              </span>
            </button>
          </div>

          {/* ─── Phase 5 Toll-Free IVR Phone Call Bridge Launch ─── */}
          <div className="mt-5 border-t border-industrial-800/80 pt-4 text-center">
            <button
              type="button"
              onClick={() => navigate('/ivr')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-600/50 bg-blue-950/40 py-2.5 px-3 text-xs font-bold text-blue-300 transition-theme hover:border-blue-500 hover:bg-blue-900/50 shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span>Toll-Free Phone IVR (1800-180-LABOUR)</span>
              <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-[10px] font-mono text-emerald-400 border border-emerald-800">
                Phase 5
              </span>
            </button>
            <p className="mt-1 text-[11px] text-industrial-500">
              Mobile Dialpad &bull; Local Bridge &bull; Point-to-Point Voice
            </p>
          </div>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-industrial-600">
          © 2026 Smart Labour SSA System &bull; Secure &amp; Encrypted
        </p>
      </div>
    </div>
  );
}
