import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import PunchingTab from './worker/PunchingTab';
import CalendarTab from './worker/CalendarTab';
import SalaryTab from './worker/SalaryTab';
import PFESITab from './worker/PFESITab';
import AIAssistantTab from './worker/AIAssistantTab';
import IvrCallBridge from './ivr/IvrCallBridge';

/* ── Tab definitions ── */
const TABS = [
  {
    id: 'punching',
    label: 'Punching',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    component: PunchingTab,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
      </svg>
    ),
    component: CalendarTab,
  },
  {
    id: 'salary',
    label: 'Salary',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
      </svg>
    ),
    component: SalaryTab,
  },
  {
    id: 'pfesi',
    label: 'PF / ESI',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    component: PFESITab,
  },
  {
    id: 'ai-assistant',
    label: 'AI Voice Assistant',
    badge: 'Bilingual',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
      </svg>
    ),
    component: AIAssistantTab,
  },
  {
    id: 'ivr-bridge',
    label: 'Toll-Free IVR (1800)',
    badge: 'Dual Mode',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    ),
    component: IvrCallBridge,
  },
];

export default function WorkerPortal() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();
  const user = state.currentUser;
  const [activeTab, setActiveTab] = useState('punching');

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    navigate('/');
  };

  if (!user) return null;

  const ActiveComponent = TABS.find((t) => t.id === activeTab)?.component || PunchingTab;

  return (
    <div className="flex min-h-screen flex-col bg-industrial-950">
      {/* ═══════════════════════════════════════════
          PROFILE HEADER
         ═══════════════════════════════════════════ */}
      <header className="sticky top-0 z-30 border-b border-industrial-800/60 bg-industrial-950/90 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          {/* Left: Avatar + Info */}
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-industrial-500 to-industrial-700 text-sm font-bold text-white shadow-lg shadow-industrial-500/20 sm:h-11 sm:w-11">
              {user.name?.split(' ').map((n) => n[0]).join('')}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-white sm:text-base">
                  {user.name}
                </h1>
                {/* Punching ID badge */}
                <span className="rounded-md bg-industrial-700/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-industrial-300">
                  #{user.punchingId}
                </span>
              </div>
              <p className="text-xs text-industrial-400">
                {user.designation}
              </p>
            </div>
          </div>

          {/* Right: Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-industrial-700 px-3 py-1.5 text-xs font-medium text-industrial-300 transition-theme hover:border-red-600 hover:bg-red-900/20 hover:text-red-400 sm:px-4"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>

        {/* ═══════════════════════════════════════════
            TAB NAVIGATION
           ═══════════════════════════════════════════ */}
        <nav className="border-t border-industrial-800/30 bg-industrial-900/30 px-2 sm:px-4">
          <div className="flex overflow-x-auto">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-medium transition-theme sm:px-4 sm:py-3 sm:text-sm ${
                    isActive
                      ? 'border-industrial-400 text-white'
                      : 'border-transparent text-industrial-500 hover:border-industrial-600 hover:text-industrial-300'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="rounded-full bg-blue-500/20 px-1.5 py-0.5 text-[9px] font-bold text-blue-300 border border-blue-500/40">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════
          TAB CONTENT
         ═══════════════════════════════════════════ */}
      <main className="flex-1">
        <ActiveComponent />
      </main>
    </div>
  );
}
