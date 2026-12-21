import React from 'react';
import { useAppContext } from '../../context/AppContext';

export default function PFESITab() {
  const { state } = useAppContext();
  const user = state.currentUser;
  const worker = state.workers.find((w) => w.punchingId === user.punchingId);
  const rules = state.payrollRules;

  /* ── Contribution calculations ── */
  const basicPay = worker.basicPay;
  const totalAllowances = worker.allowances.hra + worker.allowances.conveyance + worker.allowances.medical;
  const totalSalary = basicPay + totalAllowances;

  const epfEmployee = Math.round(basicPay * rules.epfRate);
  const epfEmployer = Math.round(basicPay * rules.epfRate);  // Employer matches
  const epfTotal = epfEmployee + epfEmployer;

  const esicEmployee = Math.round(totalSalary * rules.esicRate);
  const esicEmployer = Math.round(totalSalary * 0.0325); // Employer ESIC = 3.25%
  const esicTotal = esicEmployee + esicEmployer;

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      {/* ── EPF Section ── */}
      <div className="overflow-hidden rounded-xl border border-industrial-800/50 bg-industrial-900/30">
        <div className="flex items-center justify-between border-b border-industrial-800/40 bg-industrial-900/60 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-900/40 text-blue-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Employees' Provident Fund</h3>
              <p className="text-xs text-industrial-400">EPF / PF Details</p>
            </div>
          </div>
          <span className="rounded-full bg-green-900/40 px-3 py-1 text-xs font-semibold text-green-400 ring-1 ring-green-700/50">
            ACTIVE
          </span>
        </div>

        <div className="divide-y divide-industrial-800/30 px-5">
          <InfoRow label="UAN (Universal Account Number)" value="1001 2345 6789" mono />
          <InfoRow label="PF Number" value={worker.pfNumber} mono />
          <InfoRow label="Date of Joining PF" value="01 Apr 2024" />
          <InfoRow label="EPF Contribution Rate" value={`${(rules.epfRate * 100).toFixed(0)}% of Basic Pay`} />
        </div>

        {/* ── Contribution Split ── */}
        <div className="mx-5 my-4 overflow-hidden rounded-lg border border-industrial-700/40">
          <div className="bg-industrial-800/40 px-4 py-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-industrial-400">Monthly Contribution Breakdown</p>
          </div>
          <div className="divide-y divide-industrial-800/30">
            <ContribRow label="Employee Share (12%)" amount={epfEmployee} color="blue" />
            <ContribRow label="Employer Share (12%)" amount={epfEmployer} color="indigo" />
            <div className="flex items-center justify-between bg-industrial-800/20 px-4 py-2.5">
              <span className="text-sm font-bold text-white">Total PF Deposit</span>
              <span className="font-mono text-sm font-bold text-white">₹{epfTotal.toLocaleString('en-IN')}/mo</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── ESIC Section ── */}
      <div className="overflow-hidden rounded-xl border border-industrial-800/50 bg-industrial-900/30">
        <div className="flex items-center justify-between border-b border-industrial-800/40 bg-industrial-900/60 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-900/40 text-emerald-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Employees' State Insurance</h3>
              <p className="text-xs text-industrial-400">ESIC / Medical Coverage</p>
            </div>
          </div>
          <span className="rounded-full bg-green-900/40 px-3 py-1 text-xs font-semibold text-green-400 ring-1 ring-green-700/50">
            ACTIVE
          </span>
        </div>

        <div className="divide-y divide-industrial-800/30 px-5">
          <InfoRow label="ESIC IP Number" value={worker.esiIpNumber} mono />
          <InfoRow label="Dispensary / Hospital" value="ESI Hospital, Rajajinagar" />
          <InfoRow label="Coverage Period" value="01 Apr 2026 – 30 Sep 2026" />
          <InfoRow label="ESIC Employee Rate" value={`${(rules.esicRate * 100).toFixed(2)}% of Gross Salary`} />
        </div>

        {/* ── Contribution Split ── */}
        <div className="mx-5 my-4 overflow-hidden rounded-lg border border-industrial-700/40">
          <div className="bg-industrial-800/40 px-4 py-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-industrial-400">Monthly Contribution Breakdown</p>
          </div>
          <div className="divide-y divide-industrial-800/30">
            <ContribRow label="Employee Share (0.75%)" amount={esicEmployee} color="emerald" />
            <ContribRow label="Employer Share (3.25%)" amount={esicEmployer} color="teal" />
            <div className="flex items-center justify-between bg-industrial-800/20 px-4 py-2.5">
              <span className="text-sm font-bold text-white">Total ESI Deposit</span>
              <span className="font-mono text-sm font-bold text-white">₹{esicTotal.toLocaleString('en-IN')}/mo</span>
            </div>
          </div>
        </div>

        {/* ── Medical Coverage Badge ── */}
        <div className="mx-5 mb-5 rounded-xl border border-green-700/30 bg-gradient-to-r from-green-900/30 to-emerald-900/20 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-800/40">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-green-300">Medical Coverage — ACTIVE</p>
              <p className="text-xs text-green-500/80">
                You and your family are covered under ESIC medical benefits. Visit your nearest ESI dispensary for cashless treatment.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Document Status ── */}
      <div className="overflow-hidden rounded-xl border border-industrial-800/50 bg-industrial-900/30">
        <div className="border-b border-industrial-800/40 bg-industrial-900/60 px-5 py-3">
          <h3 className="text-sm font-bold text-white">Document Status</h3>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          {Object.entries(worker.documentsUploaded).map(([doc, uploaded]) => (
            <div
              key={doc}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                uploaded
                  ? 'border-green-700/30 bg-green-900/10'
                  : 'border-red-700/30 bg-red-900/10'
              }`}
            >
              {uploaded ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              <span className={`text-xs font-medium capitalize ${uploaded ? 'text-green-300' : 'text-red-300'}`}>
                {doc.replace(/([A-Z])/g, ' $1').trim()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Info row ── */
function InfoRow({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-xs text-industrial-400">{label}</span>
      <span className={`text-sm font-medium text-white ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

/* ── Contribution row ── */
function ContribRow({ label, amount, color }) {
  const textColors = {
    blue: 'text-blue-400',
    indigo: 'text-indigo-400',
    emerald: 'text-emerald-400',
    teal: 'text-teal-400',
  };
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <span className={`text-sm ${textColors[color]}`}>{label}</span>
      <span className={`font-mono text-sm font-medium ${textColors[color]}`}>₹{amount.toLocaleString('en-IN')}</span>
    </div>
  );
}

