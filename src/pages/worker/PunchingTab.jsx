import React, { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../../context/AppContext';

/* ── Helper: format time ── */
function formatTime(date) {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function formatTimeShort(date) {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function PunchingTab() {
  const { state, dispatch } = useAppContext();
  const user = state.currentUser;
  const today = new Date().toISOString().slice(0, 10);

  /* ── Live clock ── */
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  /* ── Today's attendance record ── */
  const todayLog = state.attendanceLogs.find(
    (l) => l.punchingId === user.punchingId && l.date === today
  );

  const isPunchedIn = todayLog?.punchIn && !todayLog?.punchOut;
  const isPunchedOut = todayLog?.punchIn && todayLog?.punchOut;

  /* ── Device selector & scanning state ── */
  const [device, setDevice] = useState('biometric-main');
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  const deviceNames = {
    'biometric-main': 'Biometric Scanner — Main Gate (Terminal #A1)',
    'biometric-floor': 'Biometric Scanner — Shop Floor (Terminal #B3)',
    'face-id': 'Face Recognition Terminal — Entry Lobby',
    'card-reader': 'Proximity RFID Reader — Gate 2',
    'manual': 'Manual Entry (Supervisor Approved)',
  };

  /* ── Punch handlers with verification simulation ── */
  const handlePunchIn = useCallback(() => {
    setIsScanning(true);
    setScanMessage(`Scanning on ${deviceNames[device]}...`);

    setTimeout(() => {
      const time = formatTimeShort(new Date());
      if (todayLog) {
        dispatch({
          type: 'UPDATE_ATTENDANCE',
          payload: { punchingId: user.punchingId, date: today, punchIn: time, punchOut: null, status: 'Present' },
        });
      } else {
        dispatch({
          type: 'ADD_ATTENDANCE',
          payload: { punchingId: user.punchingId, date: today, punchIn: time, punchOut: null, status: 'Present' },
        });
      }
      setIsScanning(false);
      setScanMessage(`✓ Verified & Clocked-IN at ${time} via ${deviceNames[device]}`);
      setTimeout(() => setScanMessage(''), 4500);
    }, 700);
  }, [dispatch, user.punchingId, today, todayLog, device]);

  const handlePunchOut = useCallback(() => {
    setIsScanning(true);
    setScanMessage(`Scanning on ${deviceNames[device]}...`);

    setTimeout(() => {
      const time = formatTimeShort(new Date());
      dispatch({
        type: 'UPDATE_ATTENDANCE',
        payload: { punchingId: user.punchingId, date: today, punchOut: time },
      });
      setIsScanning(false);
      setScanMessage(`✓ Verified & Clocked-OUT at ${time} via ${deviceNames[device]}`);
      setTimeout(() => setScanMessage(''), 4500);
    }, 700);
  }, [dispatch, user.punchingId, today, device]);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      {/* ── Digital Clock Card ── */}
      <div className="relative overflow-hidden rounded-2xl border border-industrial-800/80 bg-gradient-to-br from-industrial-900/90 via-industrial-900 to-industrial-950 p-8 text-center shadow-xl">
        <div className="pointer-events-none absolute -left-12 -top-12 h-36 w-36 rounded-full bg-blue-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-12 -bottom-12 h-36 w-36 rounded-full bg-indigo-600/10 blur-3xl" />

        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-industrial-400">
          {now.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
        <div className="font-mono text-5xl font-extrabold tracking-wider text-white sm:text-6xl">
          {formatTime(now)}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className={`inline-block h-2.5 w-2.5 rounded-full ${isPunchedIn ? 'animate-pulse bg-green-400' : isPunchedOut ? 'bg-gray-500' : 'bg-amber-400'}`} />
          <span className="text-sm font-medium text-industrial-300">
            {isPunchedIn ? 'Currently Clocked In &bull; On Shift' : isPunchedOut ? 'Shift Completed &bull; Clocked Out' : 'Ready to Clock In'}
          </span>
        </div>
      </div>

      {/* ── Verification Scanner Feedback Banner ── */}
      {isScanning && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-blue-500/50 bg-blue-950/60 p-4 text-xs font-semibold text-blue-300 shadow-lg animate-pulse">
          <svg className="h-5 w-5 animate-spin text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>{scanMessage}</span>
        </div>
      )}

      {scanMessage && !isScanning && (
        <div className="rounded-2xl border border-emerald-600/60 bg-emerald-950/70 p-4 text-xs font-bold text-emerald-300 text-center shadow-lg animate-fade-in">
          {scanMessage}
        </div>
      )}

      {/* ── Punch Buttons ── */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={handlePunchIn}
          disabled={isPunchedIn || isScanning}
          className="group relative overflow-hidden rounded-2xl border border-green-700/50 bg-green-950/30 p-6 text-center transition-theme hover:border-green-500 hover:bg-green-900/40 disabled:cursor-not-allowed disabled:opacity-40 shadow-lg"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-2 h-9 w-9 text-green-400 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
          <span className="block text-lg font-black text-green-300 tracking-wide">PUNCH IN</span>
          <span className="block text-xs text-green-400/80 font-medium">Commence Duty Shift</span>
        </button>

        <button
          onClick={handlePunchOut}
          disabled={!isPunchedIn || isScanning}
          className="group relative overflow-hidden rounded-2xl border border-rose-700/50 bg-rose-950/30 p-6 text-center transition-theme hover:border-rose-500 hover:bg-rose-900/40 disabled:cursor-not-allowed disabled:opacity-40 shadow-lg"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-rose-500/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-2 h-9 w-9 text-rose-400 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
          </svg>
          <span className="block text-lg font-black text-rose-300 tracking-wide">PUNCH OUT</span>
          <span className="block text-xs text-rose-400/80 font-medium">Conclude Shift &amp; Log Hours</span>
        </button>
      </div>

      {/* ── Verification Device Selector ── */}
      <div className="rounded-2xl border border-industrial-800/80 bg-industrial-900/40 p-4 shadow-md">
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-industrial-400">
          Hardware Verification Device
        </label>
        <select
          value={device}
          onChange={(e) => setDevice(e.target.value)}
          className="w-full rounded-xl border border-industrial-700 bg-industrial-900 px-4 py-2.5 text-xs sm:text-sm text-white outline-none ring-industrial-500 transition-theme focus:border-industrial-500 focus:ring-2"
        >
          <option value="biometric-main">🖐️  Biometric Fingerprint Scanner — Main Gate (Terminal #A1)</option>
          <option value="biometric-floor">🖐️  Biometric Scanner — Shop Floor (Terminal #B3)</option>
          <option value="face-id">📷  Face Recognition Optical Terminal — Lobby</option>
          <option value="card-reader">💳  Proximity RFID Card Reader — Gate 2</option>
          <option value="manual">📝  Manual Entry (Supervisor Approval Required)</option>
        </select>
      </div>

      {/* ── Today's Punch Log ── */}
      <div className="rounded-2xl border border-industrial-800/80 bg-industrial-900/40 p-5 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-industrial-400">
            Real-Time Punch Verification Log
          </h3>
          <span className="rounded-full bg-industrial-800 px-2 py-0.5 text-[10px] font-mono text-industrial-300 border border-industrial-700">
            ID: #{user.punchingId}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-industrial-800 bg-industrial-950/70 p-4 text-center">
            <p className="text-xs font-medium text-industrial-500">Punch In Time</p>
            <p className="mt-1 font-mono text-2xl font-black text-green-400">
              {todayLog?.punchIn || '—:—'}
            </p>
            <span className="text-[10px] text-industrial-500">Live Timestamp</span>
          </div>

          <div className="rounded-xl border border-industrial-800 bg-industrial-950/70 p-4 text-center">
            <p className="text-xs font-medium text-industrial-500">Punch Out Time</p>
            <p className="mt-1 font-mono text-2xl font-black text-rose-400">
              {todayLog?.punchOut || '—:—'}
            </p>
            <span className="text-[10px] text-industrial-500">Live Timestamp</span>
          </div>
        </div>

        {todayLog?.punchIn && todayLog?.punchOut && (
          <div className="mt-4 rounded-xl border border-industrial-700/60 bg-industrial-800/40 p-3 text-center">
            <span className="text-xs text-industrial-400">Calculated Working Duration: </span>
            <span className="font-mono text-sm font-bold text-white">
              {(() => {
                const [ih, im] = todayLog.punchIn.split(':').map(Number);
                const [oh, om] = todayLog.punchOut.split(':').map(Number);
                const diff = (oh * 60 + om) - (ih * 60 + im);
                const h = Math.floor(diff / 60);
                const m = diff % 60;
                return `${h} hrs ${m} mins`;
              })()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
