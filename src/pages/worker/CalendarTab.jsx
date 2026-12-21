import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';

/* ── Calendar helpers ── */
function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay(); // 0 = Sunday
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ── Status → color map ── */
const STATUS_COLORS = {
  Present:  { bg: 'bg-green-900/40',  border: 'border-green-700/50', text: 'text-green-300',  dot: 'bg-green-400' },
  Absent:   { bg: 'bg-red-900/40',    border: 'border-red-700/50',   text: 'text-red-300',    dot: 'bg-red-400' },
  Overtime: { bg: 'bg-purple-900/40',  border: 'border-purple-700/50',text: 'text-purple-300', dot: 'bg-purple-400' },
  'Half-day':{ bg: 'bg-gray-800/60',  border: 'border-gray-600/50',  text: 'text-gray-300',   dot: 'bg-gray-400' },
  Sunday:   { bg: 'bg-orange-900/40',  border: 'border-orange-700/50',text: 'text-orange-300', dot: 'bg-orange-400' },
};

export default function CalendarTab() {
  const { state, dispatch } = useAppContext();
  const user = state.currentUser;

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveSuccessMsg, setLeaveSuccessMsg] = useState('');

  // Leave Form State
  const [leaveType, setLeaveType] = useState('Medical Leave');
  const [fromDate, setFromDate] = useState('2026-10-25');
  const [toDate, setToDate] = useState('2026-10-26');
  const [leaveReason, setLeaveReason] = useState('');

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  /* ── Build attendance map for viewed month ── */
  const attendanceMap = {};
  state.attendanceLogs
    .filter((l) => l.punchingId === user.punchingId)
    .forEach((l) => {
      const d = new Date(l.date);
      if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
        attendanceMap[d.getDate()] = l.status;
      }
    });

  /* ── Stats ── */
  const stats = { Present: 0, Absent: 0, Overtime: 0, 'Half-day': 0, Sunday: 0 };
  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(viewYear, viewMonth, day);
    const isSunday = dateObj.getDay() === 0;
    const status = attendanceMap[day] || (isSunday ? 'Sunday' : null);
    if (status && stats.hasOwnProperty(status)) stats[status]++;
  }

  /* ── Month navigation ── */
  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };

  /* ── Submit Leave Application ── */
  const handleApplyLeave = (e) => {
    e.preventDefault();
    const newLeave = {
      id: `LV-${Math.floor(100 + Math.random() * 900)}`,
      punchingId: user.punchingId,
      workerName: user.name,
      type: leaveType,
      fromDate: fromDate,
      toDate: toDate,
      days: 2,
      reason: leaveReason || 'Doctor appointment and medical recovery.',
      status: 'Pending',
      appliedAt: new Date().toISOString().slice(0, 10),
    };

    dispatch({ type: 'ADD_LEAVE', payload: newLeave });
    setShowLeaveModal(false);
    setLeaveReason('');
    setLeaveSuccessMsg('✓ Leave application submitted to HR Manager Pooja for sanction.');
    setTimeout(() => setLeaveSuccessMsg(''), 5000);
  };

  const workerLeaves = (state.leaves || []).filter((l) => l.punchingId === user.punchingId);

  /* ── Calendar grid cells ── */
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      {/* ── Month Nav & Apply Leave Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-industrial-800/80 bg-industrial-900/50 px-5 py-3.5 shadow-lg">
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="rounded-xl border border-industrial-800 p-2 text-industrial-400 transition-theme hover:bg-industrial-800 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <h2 className="text-base font-bold text-white sm:text-lg">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
          <button onClick={nextMonth} className="rounded-xl border border-industrial-800 p-2 text-industrial-400 transition-theme hover:bg-industrial-800 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        {/* Apply for Leave Button */}
        <button
          onClick={() => setShowLeaveModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-theme hover:from-blue-500 hover:to-indigo-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Apply for Leave
        </button>
      </div>

      {leaveSuccessMsg && (
        <div className="rounded-xl border border-emerald-600/60 bg-emerald-950/60 p-3 text-xs font-semibold text-emerald-300 text-center animate-fade-in">
          {leaveSuccessMsg}
        </div>
      )}

      {/* ── Legend ── */}
      <div className="flex flex-wrap gap-3 px-1">
        {Object.entries(STATUS_COLORS).map(([label, c]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
            <span className="text-xs text-industrial-400">{label}</span>
          </div>
        ))}
      </div>

      {/* ── Calendar Grid ── */}
      <div className="overflow-hidden rounded-2xl border border-industrial-800/80 bg-industrial-900/30 shadow-xl">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-industrial-800/40 bg-industrial-900/60">
          {DAY_LABELS.map((d) => (
            <div key={d} className={`py-2 text-center text-xs font-semibold uppercase tracking-wider ${d === 'Sun' ? 'text-orange-400' : 'text-industrial-400'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7">
          {cells.map((day, idx) => {
            if (day === null) {
              return <div key={`blank-${idx}`} className="border-b border-r border-industrial-800/20 p-2" />;
            }

            const dateObj = new Date(viewYear, viewMonth, day);
            const isSunday = dateObj.getDay() === 0;
            const isToday =
              day === today.getDate() &&
              viewMonth === today.getMonth() &&
              viewYear === today.getFullYear();

            let status = attendanceMap[day] || null;
            if (!status && isSunday) status = 'Sunday';

            const colors = status ? STATUS_COLORS[status] : null;

            return (
              <div
                key={day}
                className={`relative border-b border-r border-industrial-800/20 p-1.5 sm:p-2 ${
                  isToday ? 'bg-industrial-700/20' : ''
                }`}
              >
                <div
                  className={`flex h-9 w-full items-center justify-center rounded-xl text-xs sm:text-sm font-semibold sm:h-10 ${
                    colors
                      ? `${colors.bg} ${colors.border} border ${colors.text}`
                      : 'text-industrial-500'
                  }`}
                >
                  {day}
                </div>
                {isToday && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-400 ring-2 ring-industrial-950" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Stats Summary ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Object.entries(stats).map(([label, count]) => {
          const c = STATUS_COLORS[label];
          return (
            <div
              key={label}
              className={`rounded-2xl border ${c.border} ${c.bg} px-4 py-3 text-center shadow`}
            >
              <p className="text-2xl font-black text-white">{count}</p>
              <p className={`text-xs font-bold ${c.text}`}>{label}</p>
            </div>
          );
        })}
      </div>

      {/* ── Worker's Leave Applications Status ── */}
      {workerLeaves.length > 0 && (
        <div className="rounded-2xl border border-industrial-800/80 bg-industrial-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-industrial-400">
              My Leave Applications &amp; Sanction Status
            </h4>
            <span className="text-[11px] text-industrial-500">
              Reviewed by HR Manager Pooja
            </span>
          </div>

          <div className="divide-y divide-industrial-800/40">
            {workerLeaves.map((l) => (
              <div key={l.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{l.type}</span>
                    <span className="font-mono text-industrial-400">({l.fromDate} &rarr; {l.toDate})</span>
                  </div>
                  <p className="text-industrial-400 text-[11px] italic mt-0.5">"{l.reason}"</p>
                </div>
                <div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      l.status === 'Approved'
                        ? 'border-emerald-600/60 bg-emerald-950 text-emerald-400'
                        : l.status === 'Rejected'
                        ? 'border-rose-600/60 bg-rose-950 text-rose-400'
                        : 'border-amber-600/60 bg-amber-950 text-amber-400 animate-pulse'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Apply for Leave Modal ── */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-industrial-700 bg-industrial-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-industrial-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white sm:text-base">Apply for Statutory Leave</h3>
                <p className="text-xs text-industrial-400">Request will be routed to HR for sanction</p>
              </div>
              <button
                onClick={() => setShowLeaveModal(false)}
                className="rounded-lg p-1 text-industrial-400 hover:text-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-industrial-300">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full rounded-xl border border-industrial-700 bg-industrial-900 px-3 py-2 text-xs text-white"
                >
                  <option value="Medical Leave">Medical Leave (ESIC Covered)</option>
                  <option value="Casual Leave">Casual Leave (CL)</option>
                  <option value="Earned Leave">Earned Leave (EL)</option>
                  <option value="Emergency Leave">Emergency Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-industrial-300">From Date</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-industrial-700 bg-industrial-900 px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-industrial-300">To Date</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-industrial-700 bg-industrial-900 px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-industrial-300">Reason / Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Doctor checkup and recovery prescribed by ESI clinic..."
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  className="w-full rounded-xl border border-industrial-700 bg-industrial-900 p-3 text-xs text-white placeholder-industrial-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-industrial-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 hover:bg-industrial-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 shadow-md shadow-blue-600/20"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
