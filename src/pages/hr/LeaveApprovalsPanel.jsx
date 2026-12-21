import React, { useState } from 'react';

export default function LeaveApprovalsPanel({ leaves, onApprove, onReject }) {
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'Pending' | 'Approved' | 'Rejected'

  const filteredLeaves = leaves.filter((l) => {
    if (filter === 'ALL') return true;
    return l.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white">Actionable Leave Approvals</h3>
          <p className="text-xs text-industrial-400">
            Review, sanction or reject statutory medical and casual leave requests
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex rounded-xl border border-industrial-800 bg-industrial-900/60 p-1">
          {['ALL', 'Pending', 'Approved', 'Rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-theme ${
                filter === status
                  ? 'bg-industrial-700 text-white shadow'
                  : 'text-industrial-400 hover:text-industrial-200'
              }`}
            >
              {status}
              {status === 'Pending' && (
                <span className="ml-1.5 rounded-full bg-amber-500/20 px-1.5 py-0.2 text-[10px] text-amber-300">
                  {leaves.filter((l) => l.status === 'Pending').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {filteredLeaves.length === 0 ? (
        <div className="rounded-2xl border border-industrial-800 bg-industrial-900/40 p-12 text-center text-xs text-industrial-400">
          No {filter !== 'ALL' ? filter.toLowerCase() : ''} leave requests found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredLeaves.map((leave) => {
            const isPending = leave.status === 'Pending';
            const isApproved = leave.status === 'Approved';
            const isRejected = leave.status === 'Rejected';

            return (
              <div
                key={leave.id}
                className={`relative overflow-hidden rounded-2xl border p-5 transition-theme ${
                  isPending
                    ? 'border-amber-700/50 bg-industrial-900/70 shadow-lg'
                    : isApproved
                    ? 'border-emerald-800/40 bg-industrial-900/40'
                    : 'border-rose-800/40 bg-industrial-900/40'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-industrial-800 text-sm font-bold text-white border border-industrial-700">
                      #{leave.punchingId}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{leave.workerName}</h4>
                      <span className="inline-block rounded bg-industrial-800 px-2 py-0.5 text-[10px] font-semibold text-industrial-300 mt-0.5">
                        {leave.type}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      isPending
                        ? 'border-amber-600/60 bg-amber-950/70 text-amber-400 animate-pulse'
                        : isApproved
                        ? 'border-emerald-600/60 bg-emerald-950/70 text-emerald-400'
                        : 'border-rose-600/60 bg-rose-950/70 text-rose-400'
                    }`}
                  >
                    {leave.status}
                  </span>
                </div>

                {/* Details */}
                <div className="mt-4 space-y-2 rounded-xl bg-industrial-950/60 p-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Date Duration:</span>
                    <span className="font-mono font-medium text-white">
                      {leave.fromDate} &rarr; {leave.toDate} ({leave.days || 1} Days)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Applied On:</span>
                    <span className="text-industrial-300">{leave.appliedAt}</span>
                  </div>
                  <div className="pt-2 border-t border-industrial-800/80">
                    <span className="text-[11px] text-industrial-500 block mb-0.5">Reason:</span>
                    <p className="text-industrial-200 italic">"{leave.reason}"</p>
                  </div>
                </div>

                {/* Action Buttons */}
                {isPending ? (
                  <div className="mt-4 flex items-center justify-end gap-2.5 border-t border-industrial-800/80 pt-3">
                    <button
                      onClick={() => onReject(leave.id)}
                      className="rounded-xl border border-rose-700/60 bg-rose-950/30 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition-theme hover:bg-rose-900/50"
                    >
                      Reject Request
                    </button>
                    <button
                      onClick={() => onApprove(leave.id)}
                      className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-theme hover:bg-emerald-500"
                    >
                      Approve Leave
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center justify-between border-t border-industrial-800/60 pt-3 text-[11px] text-industrial-500">
                    <span>Decision Recorded in Audit Trail</span>
                    <button
                      onClick={() => (isApproved ? onReject(leave.id) : onApprove(leave.id))}
                      className="text-industrial-400 underline hover:text-white"
                    >
                      Change to {isApproved ? 'Rejected' : 'Approved'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

