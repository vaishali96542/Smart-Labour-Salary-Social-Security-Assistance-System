import React, { createContext, useContext, useReducer } from 'react';

/* ────────────────────────────────────────────────────────────
   INITIAL MOCK DATABASE STATE
   ──────────────────────────────────────────────────────────── */

const today = new Date().toISOString().slice(0, 10);

const initialState = {
  /* ── Currently logged-in user (null = not authenticated) ── */
  currentUser: null,

  /* ── Workers List ── */
  workers: [
    {
      punchingId: '1025',
      name: 'Ramesh Kumar',
      phone: '+91 98765 43210',
      department: 'Heavy Machinery',
      designation: 'Senior Machine Operator',
      basicPay: 18000,
      allowances: { hra: 3000, conveyance: 1500, medical: 1000 },
      pfNumber: 'PF/KA/BLR/0041025',
      esiIpNumber: 'ESI/KA/1021025',
      documentsUploaded: { aadhaar: true, pan: true, bankPassbook: true, photo: true },
      securityPin: '1234',
      role: 'worker',
    },
    {
      punchingId: '1026',
      name: 'Sunita Devi',
      phone: '+91 98765 43211',
      department: 'Assembly Line',
      designation: 'Helper',
      basicPay: 14000,
      allowances: { hra: 2500, conveyance: 1200, medical: 800 },
      pfNumber: 'PF/KA/BLR/0041026',
      esiIpNumber: 'ESI/KA/1021026',
      documentsUploaded: { aadhaar: true, pan: false, bankPassbook: true, photo: true },
      securityPin: '5678',
      role: 'worker',
    },
  ],

  /* ── HR Admins ── */
  admins: [
    {
      employeeId: 'HR001',
      name: 'Pooja Sharma',
      designation: 'HR Manager',
      securityPin: '0000',
      role: 'hr',
    },
  ],

  /* ── Attendance Logs ── */
  attendanceLogs: [
    // Ramesh Kumar — last 5 days
    { punchingId: '1025', date: '2026-10-09', status: 'Present',  punchIn: '08:02', punchOut: '17:05' },
    { punchingId: '1025', date: '2026-10-10', status: 'Present',  punchIn: '07:55', punchOut: '17:10' },
    { punchingId: '1025', date: '2026-10-11', status: 'Overtime',  punchIn: '07:50', punchOut: '20:30' },
    { punchingId: '1025', date: '2026-10-12', status: 'Absent',   punchIn: null,     punchOut: null },
    { punchingId: '1025', date: '2026-10-13', status: 'Half-day', punchIn: '08:00', punchOut: '12:30' },
    { punchingId: '1025', date: today,        status: 'Present',  punchIn: '07:58', punchOut: null },

    // Sunita Devi — last 5 days
    { punchingId: '1026', date: '2026-10-08', status: 'Overtime', punchIn: '08:00', punchOut: '20:30' },
    { punchingId: '1026', date: '2026-10-09', status: 'Present',  punchIn: '08:10', punchOut: '17:00' },
    { punchingId: '1026', date: '2026-10-10', status: 'Absent',   punchIn: null,     punchOut: null },
    { punchingId: '1026', date: '2026-10-11', status: 'Present',  punchIn: '08:05', punchOut: '17:15' },
    { punchingId: '1026', date: '2026-10-12', status: 'Present',  punchIn: '08:00', punchOut: '17:00' },
    { punchingId: '1026', date: '2026-10-13', status: 'Half-day', punchIn: '08:00', punchOut: '13:00' },
    { punchingId: '1026', date: today,        status: 'Present',  punchIn: '08:12', punchOut: null },
  ],

  /* ── Payroll Engine Rules ── */
  payrollRules: {
    epfRate: 0.12,        // 12% of Basic Pay
    esicRate: 0.0075,     // 0.75% of Total Salary (Basic + Allowances)
    overtimeMultiplier: 1.5,
    workingDaysPerMonth: 26,
  },

  /* ── Escalated AI Tickets ── */
  escalatedTickets: [
    {
      id: 'TKT-001',
      raisedBy: '1025',
      workerName: 'Ramesh Kumar',
      subject: 'PF amount mismatch for Sep 2026',
      status: 'Open',
      priority: 'High',
      createdAt: '2026-10-01T10:30:00',
      messages: [
        { sender: 'worker', text: 'My PF deduction seems lower than expected for September.', timestamp: '2026-10-01T10:30:00' },
        { sender: 'ai', text: 'I\'ve reviewed your payslip. The deduction was ₹2,160 against an expected ₹2,160. Let me cross-check the basic-pay base.', timestamp: '2026-10-01T10:30:05' },
      ],
    },
    {
      id: 'TKT-002',
      raisedBy: '1026',
      workerName: 'Sunita Devi',
      subject: 'ESI card not received from branch',
      status: 'Escalated',
      priority: 'Medium',
      createdAt: '2026-10-05T14:15:00',
      messages: [
        { sender: 'worker', text: 'I haven\'t received my ESI physical card yet.', timestamp: '2026-10-05T14:15:00' },
        { sender: 'ai', text: 'Escalating to HR — this requires manual follow-up with the ESI local office.', timestamp: '2026-10-05T14:15:10' },
      ],
    },
  ],

  /* ── Leave Applications ── */
  leaves: [
    {
      id: 'LV-101',
      punchingId: '1025',
      workerName: 'Ramesh Kumar',
      type: 'Medical Leave',
      fromDate: '2026-10-18',
      toDate: '2026-10-20',
      days: 3,
      reason: 'Medical treatment and doctor-prescribed recovery',
      status: 'Pending',
      appliedAt: '2026-10-12',
    },
    {
      id: 'LV-102',
      punchingId: '1026',
      workerName: 'Sunita Devi',
      type: 'Casual Leave',
      fromDate: '2026-10-22',
      toDate: '2026-10-23',
      days: 2,
      reason: 'Family wedding event in native village',
      status: 'Pending',
      appliedAt: '2026-10-13',
    },
  ],
};


/* ────────────────────────────────────────────────────────────
   REDUCER
   ──────────────────────────────────────────────────────────── */

function appReducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, currentUser: action.payload };

    case 'LOGOUT':
      return { ...state, currentUser: null };

    case 'ADD_ATTENDANCE':
      return { ...state, attendanceLogs: [...state.attendanceLogs, action.payload] };

    case 'UPDATE_ATTENDANCE':
      return {
        ...state,
        attendanceLogs: state.attendanceLogs.map((log) =>
          log.punchingId === action.payload.punchingId && log.date === action.payload.date
            ? { ...log, ...action.payload }
            : log
        ),
      };

    /* ── Worker CRUD ── */
    case 'ADD_WORKER':
      return { ...state, workers: [...state.workers, action.payload] };

    case 'ADD_WORKERS_BULK':
      return { ...state, workers: [...state.workers, ...action.payload] };

    case 'UPDATE_WORKER':
      return {
        ...state,
        workers: state.workers.map((w) =>
          w.punchingId === action.payload.punchingId ? { ...w, ...action.payload } : w
        ),
      };

    case 'DELETE_WORKER':
      return {
        ...state,
        workers: state.workers.filter((w) => w.punchingId !== action.payload),
        attendanceLogs: state.attendanceLogs.filter((l) => l.punchingId !== action.payload),
      };

    case 'SET_WORKERS':
      return { ...state, workers: action.payload };

    /* ── Ticket Operations ── */
    case 'ADD_TICKET':
      return { ...state, escalatedTickets: [action.payload, ...state.escalatedTickets] };

    case 'UPDATE_TICKET':
      return {
        ...state,
        escalatedTickets: state.escalatedTickets.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload } : t
        ),
      };

    case 'RESOLVE_TICKET':
      return {
        ...state,
        escalatedTickets: state.escalatedTickets.map((t) =>
          t.id === action.payload.id
            ? {
                ...t,
                status: 'Resolved',
                resolvedAt: new Date().toISOString(),
                resolutionNote: action.payload.resolutionNote || 'Resolved by HR Administration.',
              }
            : t
        ),
      };

    /* ── Leave Operations ── */
    case 'ADD_LEAVE':
      return { ...state, leaves: [action.payload, ...state.leaves] };

    case 'UPDATE_LEAVE':
      return {
        ...state,
        leaves: state.leaves.map((l) =>
          l.id === action.payload.id ? { ...l, ...action.payload } : l
        ),
      };

    default:
      return state;
  }
}


/* ────────────────────────────────────────────────────────────
   CONTEXT + PROVIDER
   ──────────────────────────────────────────────────────────── */

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within <AppProvider>');
  return ctx;
}

/* ── Guaranteed Fallback Helper (Safe Profile Resolution) ── */
export function getSafeWorker(state, preferredId) {
  if (!state || !Array.isArray(state.workers) || state.workers.length === 0) {
    return {
      punchingId: '1025',
      name: 'Ramesh Kumar',
      phone: '+91 98765 43210',
      department: 'Heavy Machinery',
      designation: 'Senior Machine Operator',
      basicPay: 18000,
      allowances: { hra: 3000, conveyance: 1500, medical: 1000 },
      pfNumber: 'PF/KA/BLR/0041025',
      esiIpNumber: 'ESI/KA/1021025',
      documentsUploaded: { aadhaar: true, pan: true, bankPassbook: true, photo: true },
      securityPin: '1234',
      role: 'worker',
    };
  }

  // 1. Try preferredId
  if (preferredId) {
    const match = state.workers.find((w) => String(w.punchingId) === String(preferredId));
    if (match) return match;
  }

  // 2. Try state.currentUser
  if (state.currentUser?.punchingId) {
    const match = state.workers.find((w) => String(w.punchingId) === String(state.currentUser.punchingId));
    if (match) return match;
  }

  // 3. Fallback to Worker #1025 (Ramesh Kumar)
  const defaultWorker = state.workers.find((w) => String(w.punchingId) === '1025');
  return defaultWorker || state.workers[0];
}
