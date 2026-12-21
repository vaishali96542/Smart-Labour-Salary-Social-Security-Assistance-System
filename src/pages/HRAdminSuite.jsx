import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import HRKpiCards from './hr/HRKpiCards';
import EmployeeMasterTable from './hr/EmployeeMasterTable';
import EditWorkerModal from './hr/EditWorkerModal';
import ViewDocumentsModal from './hr/ViewDocumentsModal';
import AddWorkerModal from './hr/AddWorkerModal';
import LeaveApprovalsPanel from './hr/LeaveApprovalsPanel';
import TicketResolutionPanel from './hr/TicketResolutionPanel';

export default function HRAdminSuite() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();
  const user = state.currentUser;

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('master'); // 'master' | 'leaves' | 'tickets'

  // Modals state
  const [editingWorker, setEditingWorker] = useState(null);
  const [viewingDocsWorker, setViewingDocsWorker] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Notification toast state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    navigate('/');
  };

  if (!user) return null;

  /* ── CRUD Handlers ── */
  const handleSaveEditWorker = (updatedWorker) => {
    dispatch({ type: 'UPDATE_WORKER', payload: updatedWorker });
    showToast(`Worker #${updatedWorker.punchingId} (${updatedWorker.name}) details saved.`);
  };

  const handleDeleteWorker = (punchingId) => {
    dispatch({ type: 'DELETE_WORKER', payload: punchingId });
    showToast(`Worker #${punchingId} removed from active roster.`);
  };

  const handleToggleDocStatus = (punchingId, docId, newStatus) => {
    const targetWorker = state.workers.find((w) => w.punchingId === punchingId);
    if (!targetWorker) return;
    const updatedDocs = {
      ...targetWorker.documentsUploaded,
      [docId]: newStatus,
    };
    dispatch({
      type: 'UPDATE_WORKER',
      payload: { ...targetWorker, documentsUploaded: updatedDocs },
    });
    // Also update viewing modal if open
    setViewingDocsWorker((prev) => (prev ? { ...prev, documentsUploaded: updatedDocs } : null));
    showToast(`KYC document status for ${docId.toUpperCase()} updated.`);
  };

  const handleAddWorker = (newWorker) => {
    dispatch({ type: 'ADD_WORKER', payload: newWorker });
    showToast(`Worker #${newWorker.punchingId} (${newWorker.name}) enrolled successfully.`);
  };

  const handleAddBulkWorkers = (workerList) => {
    dispatch({ type: 'ADD_WORKERS_BULK', payload: workerList });
    showToast(`Bulk imported ${workerList.length} workers successfully.`);
  };

  const handleSaveAllDetails = () => {
    // In our centralized state, all changes are continuously committed via React Context.
    // This action provides confirmation of full ledger sync.
    showToast('✓ All changes saved and synced across state & audit logs.');
  };

  /* ── Export Handlers ── */
  const handleExportExcel = () => {
    try {
      const headers = ['Punching ID', 'Name', 'Department', 'Designation', 'Basic Pay', 'HRA', 'Conveyance', 'Medical', 'PF Number', 'ESI IP Number', 'Documents Verified'];
      const rows = state.workers.map((w) => [
        w.punchingId,
        `"${w.name}"`,
        `"${w.department || 'Production'}"`,
        `"${w.designation}"`,
        w.basicPay,
        w.allowances?.hra || 0,
        w.allowances?.conveyance || 0,
        w.allowances?.medical || 0,
        w.pfNumber,
        w.esiIpNumber,
        Object.values(w.documentsUploaded || {}).filter(Boolean).length + '/4',
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `smart_labour_master_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Master spreadsheet downloaded as .CSV successfully.');
    } catch (err) {
      alert('Export failed: ' + err.message);
    }
  };

  const handleExportPDF = () => {
    window.print();
  };

  /* ── Leave Handlers ── */
  const handleApproveLeave = (leaveId) => {
    dispatch({
      type: 'UPDATE_LEAVE',
      payload: { id: leaveId, status: 'Approved', reviewedAt: new Date().toISOString() },
    });
    showToast(`Leave request #${leaveId} approved.`);
  };

  const handleRejectLeave = (leaveId) => {
    dispatch({
      type: 'UPDATE_LEAVE',
      payload: { id: leaveId, status: 'Rejected', reviewedAt: new Date().toISOString() },
    });
    showToast(`Leave request #${leaveId} marked as rejected.`);
  };

  /* ── Ticket Handlers ── */
  const handleResolveTicket = (ticketId, note) => {
    dispatch({
      type: 'RESOLVE_TICKET',
      payload: { id: ticketId, resolutionNote: note },
    });
    showToast(`AI Escalation Ticket ${ticketId} resolved.`);
  };

  const pendingLeaves = (state.leaves || []).filter((l) => l.status === 'Pending').length;
  const unresolvedTickets = (state.escalatedTickets || []).filter((t) => t.status !== 'Resolved').length;

  return (
    <div className="flex min-h-screen flex-col bg-industrial-950 text-gray-100">
      {/* ── Top Nav Bar ── */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-industrial-800/80 bg-industrial-950/90 px-6 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-sm font-bold text-white shadow-lg shadow-emerald-700/20">
            {user.name?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white sm:text-base">HR Administration Suite</h1>
              <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-800">
                Live DB
              </span>
            </div>
            <p className="text-xs text-emerald-400">
              {user.employeeId} &bull; {user.name} ({user.designation})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/ivr')}
            className="flex items-center gap-1.5 rounded-xl border border-blue-600/50 bg-blue-950/40 px-3.5 py-2 text-xs font-bold text-blue-300 transition-theme hover:border-blue-500 hover:bg-blue-900/50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            <span>Toll-Free IVR Bridge</span>
          </button>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 transition-theme hover:border-rose-600 hover:bg-rose-950/30 hover:text-rose-400"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Executive KPI Cards */}
        <HRKpiCards
          workers={state.workers}
          attendanceLogs={state.attendanceLogs}
          payrollRules={state.payrollRules}
          leaves={state.leaves || []}
          tickets={state.escalatedTickets || []}
        />

        {/* Tab Switcher */}
        <div className="flex border-b border-industrial-800/80 bg-industrial-900/40 rounded-t-2xl px-4 pt-1">
          <button
            onClick={() => setActiveTab('master')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-theme ${
              activeTab === 'master'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-industrial-400 hover:text-industrial-200'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Employee Master Grid ({state.workers.length})
          </button>

          <button
            onClick={() => setActiveTab('leaves')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-theme ${
              activeTab === 'leaves'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-industrial-400 hover:text-industrial-200'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Leave Approvals
            {pendingLeaves > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-600/40">
                {pendingLeaves}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-theme ${
              activeTab === 'tickets'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-industrial-400 hover:text-industrial-200'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            AI Escalation Tickets
            {unresolvedTickets > 0 && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-600/40 animate-pulse">
                {unresolvedTickets}
              </span>
            )}
          </button>
        </div>

        {/* Tab Panes */}
        {activeTab === 'master' && (
          <EmployeeMasterTable
            workers={state.workers}
            onEditWorker={(w) => setEditingWorker(w)}
            onDeleteWorker={handleDeleteWorker}
            onViewDocuments={(w) => setViewingDocsWorker(w)}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onSaveAllDetails={handleSaveAllDetails}
            onExportExcel={handleExportExcel}
            onExportPDF={handleExportPDF}
          />
        )}

        {activeTab === 'leaves' && (
          <LeaveApprovalsPanel
            leaves={state.leaves || []}
            onApprove={handleApproveLeave}
            onReject={handleRejectLeave}
          />
        )}

        {activeTab === 'tickets' && (
          <TicketResolutionPanel
            tickets={state.escalatedTickets || []}
            onResolveTicket={handleResolveTicket}
          />
        )}
      </main>

      {/* ── Modals ── */}
      {editingWorker && (
        <EditWorkerModal
          worker={editingWorker}
          onClose={() => setEditingWorker(null)}
          onSave={handleSaveEditWorker}
        />
      )}

      {viewingDocsWorker && (
        <ViewDocumentsModal
          worker={viewingDocsWorker}
          onClose={() => setViewingDocsWorker(null)}
          onToggleDocStatus={handleToggleDocStatus}
        />
      )}

      {isAddModalOpen && (
        <AddWorkerModal
          onClose={() => setIsAddModalOpen(false)}
          onAddWorker={handleAddWorker}
          onAddBulkWorkers={handleAddBulkWorkers}
          existingWorkers={state.workers}
        />
      )}

      {/* ── Toast Notification ── */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-600 bg-industrial-950 px-4 py-3 text-xs font-semibold text-emerald-300 shadow-2xl backdrop-blur-md animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          {toastMessage}
        </div>
      )}
    </div>
  );
}
