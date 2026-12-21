import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export default function SalaryTab() {
  const { state } = useAppContext();
  const user = state.currentUser;
  const worker = state.workers.find((w) => w.punchingId === user.punchingId) || user;
  const rules = state.payrollRules;

  const today = new Date();
  const [selMonth, setSelMonth] = useState(today.getMonth());
  const [selYear, setSelYear] = useState(today.getFullYear());
  const [showSlipModal, setShowSlipModal] = useState(false);

  /* ── Compute attendance stats for selected month ── */
  const monthLogs = state.attendanceLogs.filter((l) => {
    const d = new Date(l.date);
    return l.punchingId === user.punchingId && d.getMonth() === selMonth && d.getFullYear() === selYear;
  });

  const presentDays = monthLogs.filter((l) => l.status === 'Present').length;
  const halfDays = monthLogs.filter((l) => l.status === 'Half-day').length;
  const overtimeDays = monthLogs.filter((l) => l.status === 'Overtime').length;
  const effectiveDays = presentDays + halfDays * 0.5 + overtimeDays;

  /* ── Salary calculations ── */
  const dailyBasic = worker.basicPay / rules.workingDaysPerMonth;
  const earnedBasic = Math.round(dailyBasic * effectiveDays);
  const overtimePay = Math.round(dailyBasic * rules.overtimeMultiplier * overtimeDays);

  const hra = worker.allowances?.hra || 0;
  const conveyance = worker.allowances?.conveyance || 0;
  const medical = worker.allowances?.medical || 0;
  const totalAllowances = hra + conveyance + medical;

  const grossSalary = earnedBasic + overtimePay + totalAllowances;

  const epfDeduction = Math.round(earnedBasic * rules.epfRate);
  const esicDeduction = Math.round(grossSalary * rules.esicRate);
  const totalDeductions = epfDeduction + esicDeduction;

  const netPay = grossSalary - totalDeductions;

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      {/* ── Month Selector ── */}
      <div className="flex items-center gap-3">
        <select
          value={selMonth}
          onChange={(e) => setSelMonth(Number(e.target.value))}
          className="flex-1 rounded-xl border border-industrial-700 bg-industrial-900 px-4 py-2.5 text-sm text-white outline-none ring-industrial-500 focus:ring-2"
        >
          {MONTH_NAMES.map((m, i) => (
            <option key={m} value={i}>{m}</option>
          ))}
        </select>
        <select
          value={selYear}
          onChange={(e) => setSelYear(Number(e.target.value))}
          className="w-28 rounded-xl border border-industrial-700 bg-industrial-900 px-4 py-2.5 text-sm text-white outline-none ring-industrial-500 focus:ring-2"
        >
          {[2025, 2026, 2027].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* ── Salary Breakdown Card ── */}
      <div className="overflow-hidden rounded-2xl border border-industrial-800/80 bg-industrial-900/40 shadow-xl backdrop-blur-sm">
        {/* Header */}
        <div className="border-b border-industrial-800/60 bg-industrial-900/70 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white sm:text-base">
                Salary Statement &bull; {MONTH_NAMES[selMonth]} {selYear}
              </h3>
              <p className="text-xs text-industrial-400">
                {worker.name} &bull; #{worker.punchingId} &bull; {worker.department || 'Production'} ({worker.designation})
              </p>
            </div>
            <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-800">
              Audit Calculated
            </span>
          </div>
        </div>

        <div className="divide-y divide-industrial-800/40">
          {/* ── Earnings ── */}
          <div className="px-6 py-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-green-400">
              Earnings Breakdown
            </h4>
            <div className="space-y-2.5">
              <Row label="Basic Pay (Earned)" sub={`${effectiveDays} days worked &times; ₹${Math.round(dailyBasic)}/day`} amount={earnedBasic} />
              <Row label="Overtime Pay" sub={`${overtimeDays} days OT &times; ${rules.overtimeMultiplier}&times; standard rate`} amount={overtimePay} />
              <Row label="House Rent Allowance (HRA)" amount={hra} />
              <Row label="Conveyance Allowance" amount={conveyance} />
              <Row label="Medical Allowance" amount={medical} />
            </div>
            <div className="mt-3.5 flex items-center justify-between border-t border-industrial-700/50 pt-3">
              <span className="text-sm font-bold text-green-300">Gross Remuneration</span>
              <span className="font-mono text-base font-bold text-green-300">₹{grossSalary.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* ── Deductions ── */}
          <div className="px-6 py-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-400">
              Statutory Social Security Deductions
            </h4>
            <div className="space-y-2.5">
              <Row label="Employees' Provident Fund (EPF)" sub={`${(rules.epfRate * 100).toFixed(0)}% of Basic Pay`} amount={epfDeduction} negative />
              <Row label="Employees' State Insurance (ESIC)" sub={`${(rules.esicRate * 100).toFixed(2)}% of Gross Salary`} amount={esicDeduction} negative />
            </div>
            <div className="mt-3.5 flex items-center justify-between border-t border-industrial-700/50 pt-3">
              <span className="text-sm font-bold text-rose-300">Total Statutory Deductions</span>
              <span className="font-mono text-base font-bold text-rose-300">&minus;₹{totalDeductions.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* ── Net Pay ── */}
          <div className="bg-gradient-to-r from-industrial-900 via-industrial-900 to-blue-950/40 px-6 py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-white">Net Take-Home Pay</p>
                <p className="text-xs text-industrial-400">Bank Disbursal Amount (A/C Verified)</p>
              </div>
              <div className="text-right">
                <span className="font-mono text-2xl font-extrabold text-white sm:text-3xl">
                  ₹{netPay.toLocaleString('en-IN')}
                </span>
                <span className="block text-[11px] text-emerald-400 font-medium">Disbursed on 1st of month</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Attendance Summary ── */}
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Present Days" value={presentDays} color="green" />
        <MiniStat label="Half Days" value={halfDays} color="gray" />
        <MiniStat label="Overtime Days" value={overtimeDays} color="purple" />
      </div>

      {/* ── Download Button ── */}
      <button
        onClick={() => setShowSlipModal(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-industrial-500 to-industrial-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-industrial-500/20 transition-theme hover:from-industrial-400 hover:to-industrial-500"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
        View &amp; Print Formal Payslip (PDF)
      </button>

      {/* ── Formal Payslip Modal ── */}
      {showSlipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm print:p-0 print:bg-white">
          <div className="relative w-full max-w-2xl rounded-2xl border border-industrial-700 bg-industrial-950 p-6 sm:p-8 shadow-2xl print:border-none print:bg-white print:text-black">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-industrial-800 pb-4 print:border-gray-300">
              <div>
                <h2 className="text-xl font-black tracking-tight text-white print:text-black">
                  INDUSTRIAL APPARELS &amp; ENGINEERING CORP.
                </h2>
                <p className="text-xs text-industrial-400 print:text-gray-600">
                  Plot #48, KIADB Industrial Area, Phase II, Bengaluru - 560058
                </p>
                <p className="mt-1 text-xs font-bold text-blue-400 print:text-blue-700 uppercase">
                  Salary Slip for the month of {MONTH_NAMES[selMonth]} {selYear}
                </p>
              </div>

              <button
                onClick={() => setShowSlipModal(false)}
                className="rounded-lg p-1 text-industrial-400 hover:bg-industrial-800 hover:text-white print:hidden"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Employee Meta Grid */}
            <div className="my-4 grid grid-cols-2 gap-y-2 border-b border-industrial-800 pb-4 text-xs print:border-gray-300 print:text-gray-800">
              <div><span className="text-industrial-500 print:text-gray-500">Employee Name:</span> <strong className="text-white print:text-black">{worker.name}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">Punching ID:</span> <strong className="text-white font-mono print:text-black">#{worker.punchingId}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">Department:</span> <strong className="text-white print:text-black">{worker.department || 'Heavy Machinery'}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">Designation:</span> <strong className="text-white print:text-black">{worker.designation}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">PF Account No:</span> <strong className="text-white font-mono print:text-black">{worker.pfNumber}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">ESIC IP Number:</span> <strong className="text-white font-mono print:text-black">{worker.esiIpNumber}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">Bank Account:</span> <strong className="text-white font-mono print:text-black">SBIN0001234 - 4092100{worker.punchingId}</strong></div>
              <div><span className="text-industrial-500 print:text-gray-500">Effective Work Days:</span> <strong className="text-white print:text-black">{effectiveDays} Days</strong></div>
            </div>

            {/* Earnings & Deductions Two-Column Table */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              {/* Earnings */}
              <div>
                <h4 className="mb-2 font-bold uppercase tracking-wider text-green-400 print:text-green-700 border-b border-industrial-800 pb-1">Earnings (₹)</h4>
                <div className="space-y-1.5">
                  <div className="flex justify-between"><span>Basic Pay (Earned)</span><span className="font-mono">₹{earnedBasic.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>Overtime Pay</span><span className="font-mono">₹{overtimePay.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>HRA</span><span className="font-mono">₹{hra.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>Conveyance</span><span className="font-mono">₹{conveyance.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>Medical</span><span className="font-mono">₹{medical.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between pt-2 border-t border-industrial-800 font-bold text-green-300 print:text-green-800">
                    <span>Gross Earnings:</span>
                    <span className="font-mono">₹{grossSalary.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div>
                <h4 className="mb-2 font-bold uppercase tracking-wider text-rose-400 print:text-rose-700 border-b border-industrial-800 pb-1">Deductions (₹)</h4>
                <div className="space-y-1.5">
                  <div className="flex justify-between"><span>EPF (12% of Basic)</span><span className="font-mono">₹{epfDeduction.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>ESIC (0.75% of Gross)</span><span className="font-mono">₹{esicDeduction.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between pt-2 border-t border-industrial-800 font-bold text-rose-300 print:text-rose-800">
                    <span>Total Deductions:</span>
                    <span className="font-mono">₹{totalDeductions.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Amount Callout */}
            <div className="mt-6 rounded-xl border border-industrial-800 bg-industrial-900/60 p-4 print:border-gray-400 print:bg-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-industrial-400 print:text-gray-600">Net Payable Amount</span>
                  <p className="text-sm text-industrial-300 print:text-gray-700">Electronically transferred to Employee Account</p>
                </div>
                <div className="font-mono text-2xl font-black text-white print:text-black">
                  ₹{netPay.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Footer with Print Action */}
            <div className="mt-6 flex items-center justify-between border-t border-industrial-800 pt-4 print:hidden">
              <span className="text-[11px] text-industrial-500">
                System generated computer payslip &bull; No physical signature required.
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowSlipModal(false)}
                  className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 hover:bg-industrial-800"
                >
                  Close
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/20"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print / Save as PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Reusable row component ── */
function Row({ label, sub, amount, negative }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-industrial-200">{label}</p>
        {sub && <p className="text-[11px] text-industrial-500" dangerouslySetInnerHTML={{ __html: sub }} />}
      </div>
      <span className={`font-mono text-sm font-semibold ${negative ? 'text-rose-400' : 'text-industrial-100'}`}>
        {negative ? '&minus;' : ''}₹{amount.toLocaleString('en-IN')}
      </span>
    </div>
  );
}

/* ── Mini stat card ── */
function MiniStat({ label, value, color }) {
  const colors = {
    green:  'border-green-700/40 bg-green-900/20 text-green-300',
    gray:   'border-gray-600/40 bg-gray-800/30 text-gray-300',
    purple: 'border-purple-700/40 bg-purple-900/20 text-purple-300',
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-center ${colors[color]}`}>
      <p className="text-xl font-bold text-white">{value}</p>
      <p className={`text-xs font-medium ${colors[color].split(' ').pop()}`}>{label}</p>
    </div>
  );
}
