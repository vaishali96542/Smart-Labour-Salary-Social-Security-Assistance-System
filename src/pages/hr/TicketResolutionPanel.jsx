import React, { useState } from 'react';

export default function TicketResolutionPanel({ tickets, onResolveTicket }) {
  const [filter, setFilter] = useState('UNRESOLVED'); // 'UNRESOLVED' | 'RESOLVED' | 'ALL'
  const [resolutionNotes, setResolutionNotes] = useState({});

  const filteredTickets = tickets.filter((t) => {
    if (filter === 'UNRESOLVED') return t.status !== 'Resolved';
    if (filter === 'RESOLVED') return t.status === 'Resolved';
    return true;
  });

  const handleNoteChange = (ticketId, note) => {
    setResolutionNotes((prev) => ({ ...prev, [ticketId]: note }));
  };

  const handleResolve = (ticketId) => {
    const note = resolutionNotes[ticketId] || 'Issue resolved and rectified by HR Department.';
    onResolveTicket(ticketId, note);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white">AI Escalation Ticket Resolution Panel</h3>
          <p className="text-xs text-industrial-400">
            Investigate worker grievances, salary disputes, and statutory queries escalated by the AI Voice Assistant
          </p>
        </div>

        {/* Filter Buttons */}
        <div className="flex rounded-xl border border-industrial-800 bg-industrial-900/60 p-1">
          <button
            onClick={() => setFilter('UNRESOLVED')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-theme ${
              filter === 'UNRESOLVED'
                ? 'bg-rose-900/60 text-rose-200 border border-rose-700/50 shadow'
                : 'text-industrial-400 hover:text-industrial-200'
            }`}
          >
            Open / Escalated (
            {tickets.filter((t) => t.status !== 'Resolved').length}
            )
          </button>
          <button
            onClick={() => setFilter('RESOLVED')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-theme ${
              filter === 'RESOLVED'
                ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-700/50 shadow'
                : 'text-industrial-400 hover:text-industrial-200'
            }`}
          >
            Resolved ({tickets.filter((t) => t.status === 'Resolved').length})
          </button>
          <button
            onClick={() => setFilter('ALL')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-theme ${
              filter === 'ALL'
                ? 'bg-industrial-700 text-white shadow'
                : 'text-industrial-400 hover:text-industrial-200'
            }`}
          >
            All ({tickets.length})
          </button>
        </div>
      </div>

      {filteredTickets.length === 0 ? (
        <div className="rounded-2xl border border-industrial-800 bg-industrial-900/40 p-12 text-center text-xs text-industrial-400">
          No {filter.toLowerCase()} AI escalation tickets found. All worker inquiries are in order.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => {
            const isResolved = ticket.status === 'Resolved';
            const isHighPriority = ticket.priority === 'High';

            return (
              <div
                key={ticket.id}
                className={`overflow-hidden rounded-2xl border bg-industrial-900/50 shadow-xl transition-theme ${
                  isResolved
                    ? 'border-emerald-800/40'
                    : isHighPriority
                    ? 'border-rose-700/60'
                    : 'border-amber-700/60'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-industrial-800/80 bg-industrial-900/80 px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-white bg-industrial-800 px-2.5 py-1 rounded-lg border border-industrial-700">
                      {ticket.id}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{ticket.subject}</h4>
                      <p className="text-[11px] text-industrial-400">
                        Raised by: <span className="text-industrial-200 font-semibold">{ticket.workerName || `Worker #${ticket.raisedBy}`}</span> (ID: #{ticket.raisedBy}) &bull; Created: {new Date(ticket.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Priority badge */}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        isHighPriority
                          ? 'border-rose-600/60 bg-rose-950/80 text-rose-300'
                          : 'border-amber-600/60 bg-amber-950/80 text-amber-300'
                      }`}
                    >
                      {ticket.priority || 'Normal'} Priority
                    </span>

                    {/* Status badge */}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                        isResolved
                          ? 'border-emerald-600/60 bg-emerald-950/80 text-emerald-300'
                          : 'border-amber-600/60 bg-amber-950/80 text-amber-300 animate-pulse'
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                </div>

                {/* Body: Dialogue Thread */}
                <div className="p-6 space-y-4">
                  <div className="rounded-xl border border-industrial-800/80 bg-industrial-950/70 p-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-industrial-500">
                      AI Conversational Dialogue History
                    </p>
                    <div className="space-y-3">
                      {(ticket.messages || []).map((msg, i) => (
                        <div
                          key={i}
                          className={`flex gap-3 text-xs ${
                            msg.sender === 'worker' ? 'justify-start' : 'justify-end'
                          }`}
                        >
                          {msg.sender === 'worker' && (
                            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-industrial-800 text-[10px] font-bold text-industrial-300">
                              W
                            </div>
                          )}
                          <div
                            className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${
                              msg.sender === 'worker'
                                ? 'bg-industrial-900 border border-industrial-800 text-industrial-100'
                                : 'bg-industrial-800/90 border border-industrial-700 text-blue-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-4 mb-1">
                              <span className="text-[10px] font-bold uppercase text-industrial-400">
                                {msg.sender === 'worker' ? 'Worker Voice Query' : 'Smart AI Assistant'}
                              </span>
                              <span className="text-[9px] text-industrial-500">
                                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                              </span>
                            </div>
                            <p className="leading-relaxed">{msg.text}</p>
                          </div>
                          {msg.sender !== 'worker' && (
                            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-blue-900/60 text-[10px] font-bold text-blue-300 border border-blue-700/40">
                              AI
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Resolution Section */}
                  {isResolved ? (
                    <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-4">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs mb-1">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Resolution Details (Recorded {ticket.resolvedAt ? new Date(ticket.resolvedAt).toLocaleString() : 'Recently'}):
                      </div>
                      <p className="text-xs text-emerald-200/90 italic pl-6">
                        "{ticket.resolutionNote || 'Verified and rectified by HR administration.'}"
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-industrial-800 bg-industrial-900/60 p-4 space-y-3">
                      <label className="block text-xs font-bold uppercase tracking-wider text-industrial-300">
                        HR Investigation & Resolution Notes:
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Enter action taken (e.g. 'PF difference recalculated, ₹150 credit reflected in next payroll cycle; worker notified via SMS')..."
                        value={resolutionNotes[ticket.id] || ''}
                        onChange={(e) => handleNoteChange(ticket.id, e.target.value)}
                        className="w-full rounded-xl border border-industrial-700 bg-industrial-950 p-3 text-xs text-white placeholder-industrial-500 focus:border-emerald-500 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleResolve(ticket.id)}
                          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-700/20 transition-theme hover:from-emerald-500 hover:to-emerald-600"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Resolve & Close Ticket
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

