import React, { useState } from 'react';

export default function EmployeeMasterTable({
  workers,
  onEditWorker,
  onDeleteWorker,
  onViewDocuments,
  onOpenAddModal,
  onSaveAllDetails,
  onExportExcel,
  onExportPDF,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Departments list
  const departments = ['ALL', ...Array.from(new Set(workers.map((w) => w.department || 'Production')))];

  // Filtered workers
  const filteredWorkers = workers.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.punchingId.includes(searchTerm) ||
      (w.designation && w.designation.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesDept = selectedDept === 'ALL' || (w.department || 'Production') === selectedDept;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-4">
      {/* ── Action Toolbar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search bar */}
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-industrial-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search by ID, name, designation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-industrial-800 bg-industrial-900/80 py-2 pl-9 pr-3 text-xs text-white placeholder-industrial-500 outline-none transition-theme focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Department filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="rounded-xl border border-industrial-800 bg-industrial-900/80 px-3 py-2 text-xs text-industrial-300 outline-none transition-theme focus:border-emerald-500"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d === 'ALL' ? 'All Departments' : d}
              </option>
            ))}
          </select>
        </div>

        {/* Primary CTA: Add Employee */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-700/20 transition-theme hover:from-emerald-500 hover:to-emerald-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            + Enroll Worker
          </button>
        </div>
      </div>

      {/* ── Employee Master Grid Table ── */}
      <div className="overflow-hidden rounded-2xl border border-industrial-800/80 bg-industrial-900/40 shadow-xl backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            {/* Table Header */}
            <thead className="border-b border-industrial-800/80 bg-industrial-900/80 text-[11px] font-bold uppercase tracking-wider text-industrial-400">
              <tr>
                <th className="px-4 py-3.5">Punching ID</th>
                <th className="px-4 py-3.5">Worker Name</th>
                <th className="px-4 py-3.5">Department & Role</th>
                <th className="px-4 py-3.5">Basic Pay</th>
                <th className="px-4 py-3.5">Allowances</th>
                <th className="px-4 py-3.5">Statutory Nos. (PF / ESI)</th>
                <th className="px-4 py-3.5">KYC Documents</th>
                <th className="px-4 py-3.5 text-right">Row Controls</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-industrial-800/50">
              {filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-sm text-industrial-400">
                    No matching workers found. Try adjusting your search query.
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((worker) => {
                  const totalAllowances =
                    (worker.allowances?.hra || 0) +
                    (worker.allowances?.conveyance || 0) +
                    (worker.allowances?.medical || 0);

                  const docsCount = Object.values(worker.documentsUploaded || {}).filter(Boolean).length;

                  return (
                    <tr
                      key={worker.punchingId}
                      className="group transition-theme hover:bg-industrial-800/30"
                    >
                      {/* Punching ID */}
                      <td className="px-4 py-3.5 font-mono font-bold text-white">
                        <span className="inline-block rounded-md bg-industrial-800/80 px-2 py-0.5 text-industrial-200 border border-industrial-700/60">
                          #{worker.punchingId}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white">{worker.name}</div>
                        <div className="text-[11px] text-industrial-400">PIN: &bull;&bull;&bull;&bull;</div>
                      </td>

                      {/* Department & Role */}
                      <td className="px-4 py-3.5">
                        <span className="inline-block rounded-full bg-industrial-800/50 px-2 py-0.5 text-[10px] font-medium text-industrial-300">
                          {worker.department || 'Production'}
                        </span>
                        <div className="mt-0.5 text-industrial-400 font-medium">{worker.designation}</div>
                      </td>

                      {/* Basic Pay */}
                      <td className="px-4 py-3.5 font-mono font-semibold text-emerald-400">
                        ₹{worker.basicPay?.toLocaleString('en-IN')}/mo
                      </td>

                      {/* Allowances */}
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-medium text-industrial-200">
                          ₹{totalAllowances.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-industrial-500">
                          HRA: ₹{worker.allowances?.hra || 0}
                        </div>
                      </td>

                      {/* Statutory Nos */}
                      <td className="px-4 py-3.5 space-y-1 font-mono text-[11px]">
                        <div className="text-blue-300 truncate max-w-[140px]" title={worker.pfNumber}>
                          <span className="text-industrial-500 font-sans">PF:</span> {worker.pfNumber}
                        </div>
                        <div className="text-emerald-300 truncate max-w-[140px]" title={worker.esiIpNumber}>
                          <span className="text-industrial-500 font-sans">ESI:</span> {worker.esiIpNumber}
                        </div>
                      </td>

                      {/* KYC Document Status */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                              docsCount === 4
                                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50'
                                : 'bg-amber-950/60 text-amber-400 border-amber-700/50'
                            }`}
                          >
                            {docsCount}/4 Verified
                          </span>
                        </div>
                        <div className="mt-1 flex gap-1">
                          {['aadhaar', 'pan', 'bankPassbook', 'photo'].map((d) => (
                            <span
                              key={d}
                              title={`${d}: ${worker.documentsUploaded?.[d] ? 'Uploaded' : 'Missing'}`}
                              className={`h-1.5 w-3.5 rounded-sm ${
                                worker.documentsUploaded?.[d] ? 'bg-emerald-400' : 'bg-industrial-700'
                              }`}
                            />
                          ))}
                        </div>
                      </td>

                      {/* Row Controls */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View Documents */}
                          <button
                            onClick={() => onViewDocuments(worker)}
                            title="View KYC Documents"
                            className="rounded-lg border border-industrial-700/70 bg-industrial-800/40 p-1.5 text-industrial-300 transition-theme hover:border-blue-500 hover:bg-blue-900/30 hover:text-blue-300"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => onEditWorker(worker)}
                            title="Edit Employee"
                            className="rounded-lg border border-industrial-700/70 bg-industrial-800/40 p-1.5 text-industrial-300 transition-theme hover:border-emerald-500 hover:bg-emerald-900/30 hover:text-emerald-300"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteConfirmId(worker.punchingId)}
                            title="Delete Employee"
                            className="rounded-lg border border-industrial-700/70 bg-industrial-800/40 p-1.5 text-industrial-400 transition-theme hover:border-rose-500 hover:bg-rose-900/30 hover:text-rose-300"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Final Action Buttons Toolbar ── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-industrial-800/80 bg-industrial-900/50 p-4 sm:flex-row sm:items-center sm:justify-between shadow-lg">
        <div className="flex items-center gap-2 text-xs text-industrial-400">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Active Workforce: <strong className="text-white font-mono">{workers.length}</strong> employees synchronized</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Export to Excel */}
          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-700/60 bg-emerald-950/40 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-theme hover:border-emerald-500 hover:bg-emerald-900/50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export to Excel (.CSV)
          </button>

          {/* Export to PDF */}
          <button
            onClick={onExportPDF}
            className="flex items-center gap-1.5 rounded-xl border border-blue-700/60 bg-blue-950/40 px-3.5 py-2 text-xs font-semibold text-blue-300 transition-theme hover:border-blue-500 hover:bg-blue-900/50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Export Summary (PDF)
          </button>

          {/* Save All Details */}
          <button
            onClick={onSaveAllDetails}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-industrial-500 to-industrial-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-industrial-500/25 transition-theme hover:from-industrial-400 hover:to-industrial-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Save All Details
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-800 bg-industrial-950 p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-rose-950 p-3 text-rose-400 border border-rose-800">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h4 className="text-base font-bold text-white">De-register Worker #{deleteConfirmId}?</h4>
                <p className="mt-1 text-xs text-industrial-400">
                  This action removes the worker and their historical attendance records from the active state store.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 hover:bg-industrial-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteWorker(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 shadow-lg shadow-rose-600/20"
              >
                Yes, Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

