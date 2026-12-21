import React from 'react';

export default function HRKpiCards({ workers, attendanceLogs, payrollRules, leaves, tickets }) {
  // Compute monthly payout across all workers
  const totalMonthlyPayout = workers.reduce((acc, w) => {
    const totalAllowances = (w.allowances?.hra || 0) + (w.allowances?.conveyance || 0) + (w.allowances?.medical || 0);
    const gross = (w.basicPay || 0) + totalAllowances;
    const epf = Math.round((w.basicPay || 0) * (payrollRules?.epfRate || 0.12));
    const esic = Math.round(gross * (payrollRules?.esicRate || 0.0075));
    const net = gross - (epf + esic);
    return acc + net;
  }, 0);

  const pendingLeavesCount = leaves.filter((l) => l.status === 'Pending').length;
  const unresolvedTicketsCount = tickets.filter((t) => t.status !== 'Resolved').length;

  const kpis = [
    {
      title: 'Total Workers',
      value: workers.length,
      subtitle: 'Active Registered Labor',
      badge: '+2 this month',
      badgeColor: 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-industrial-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      ),
      bgGlow: 'from-blue-600/10 to-transparent',
    },
    {
      title: 'Est. Monthly Payout',
      value: `₹${totalMonthlyPayout.toLocaleString('en-IN')}`,
      subtitle: 'Net Salary Disbursal',
      badge: 'EPF & ESI Deducted',
      badgeColor: 'bg-blue-950/60 text-blue-400 border-blue-700/50',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        </svg>
      ),
      bgGlow: 'from-blue-600/10 to-transparent',
    },
    {
      title: 'Pending Leaves',
      value: pendingLeavesCount,
      subtitle: 'Awaiting HR Sanction',
      badge: pendingLeavesCount > 0 ? 'Action Required' : 'All Cleared',
      badgeColor: pendingLeavesCount > 0 ? 'bg-amber-950/60 text-amber-400 border-amber-700/50' : 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgGlow: 'from-amber-600/10 to-transparent',
    },
    {
      title: 'Unresolved AI Tickets',
      value: unresolvedTicketsCount,
      subtitle: 'Worker Inquiries Escalated',
      badge: unresolvedTicketsCount > 0 ? `${unresolvedTicketsCount} Open` : '0 Open',
      badgeColor: unresolvedTicketsCount > 0 ? 'bg-rose-950/60 text-rose-400 border-rose-700/50' : 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ),
      bgGlow: 'from-rose-600/10 to-transparent',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <div
          key={kpi.title}
          className="relative overflow-hidden rounded-2xl border border-industrial-800/80 bg-industrial-900/60 p-5 shadow-lg backdrop-blur-sm transition-theme hover:border-industrial-700 hover:bg-industrial-900/80"
        >
          <div className={`pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-gradient-to-br ${kpi.bgGlow} blur-2xl`} />

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-industrial-400">
              {kpi.title}
            </span>
            <div className="rounded-xl border border-industrial-800 bg-industrial-950/60 p-2 shadow-inner">
              {kpi.icon}
            </div>
          </div>

          <div className="mt-3">
            <div className="font-mono text-3xl font-extrabold tracking-tight text-white">
              {kpi.value}
            </div>
            <p className="mt-1 text-xs text-industrial-400">{kpi.subtitle}</p>
          </div>

          <div className="mt-4 flex items-center">
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${kpi.badgeColor}`}>
              {kpi.badge}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

