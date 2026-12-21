import React from 'react';

export default function ViewDocumentsModal({ worker, onClose, onToggleDocStatus }) {
  if (!worker) return null;

  const docs = [
    {
      id: 'aadhaar',
      name: 'Aadhaar Card (UIDAI)',
      number: `XXXX-XXXX-${worker.punchingId.padStart(4, '0')}`,
      type: 'National Identity',
      uploaded: worker.documentsUploaded?.aadhaar ?? false,
      previewBg: 'from-amber-900/30 to-amber-950/50',
      iconColor: 'text-amber-400',
    },
    {
      id: 'pan',
      name: 'PAN Card (Income Tax Dept)',
      number: `ABCDE${worker.punchingId}K`,
      type: 'Tax Document',
      uploaded: worker.documentsUploaded?.pan ?? false,
      previewBg: 'from-blue-900/30 to-blue-950/50',
      iconColor: 'text-blue-400',
    },
    {
      id: 'bankPassbook',
      name: 'Bank Passbook / Cancelled Cheque',
      number: `A/C: 4092100${worker.punchingId} (IFSC: SBIN0001234)`,
      type: 'Banking & Disbursal',
      uploaded: worker.documentsUploaded?.bankPassbook ?? false,
      previewBg: 'from-emerald-900/30 to-emerald-950/50',
      iconColor: 'text-emerald-400',
    },
    {
      id: 'photo',
      name: 'Passport Photo (Biometric Verified)',
      number: `BIO-IMG-${worker.punchingId}.jpg`,
      type: 'Facial Identification',
      uploaded: worker.documentsUploaded?.photo ?? false,
      previewBg: 'from-purple-900/30 to-purple-950/50',
      iconColor: 'text-purple-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-industrial-700 bg-industrial-950 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-industrial-800 bg-industrial-900/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-industrial-800 text-sm font-bold text-white">
              #{worker.punchingId}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Worker KYC & Documents Dossier</h3>
              <p className="text-xs text-industrial-400">
                {worker.name} &bull; {worker.department || 'Production'} &bull; {worker.designation}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-industrial-400 hover:bg-industrial-800 hover:text-white"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-xl border border-industrial-800 bg-industrial-900/50 p-4 transition-theme hover:border-industrial-700"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-industrial-500">
                        {doc.type}
                      </span>
                      <h4 className="text-sm font-semibold text-white">{doc.name}</h4>
                      <p className="mt-1 font-mono text-xs text-industrial-400">{doc.number}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        doc.uploaded
                          ? 'border-emerald-700/50 bg-emerald-950/60 text-emerald-400'
                          : 'border-rose-700/50 bg-rose-950/60 text-rose-400'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${doc.uploaded ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                      {doc.uploaded ? 'Verified' : 'Missing'}
                    </span>
                  </div>

                  {/* Document graphic mockup preview */}
                  <div
                    className={`mt-3 flex h-24 items-center justify-center rounded-lg border border-dashed border-industrial-700/60 bg-gradient-to-br ${doc.previewBg}`}
                  >
                    <div className="text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className={`mx-auto h-7 w-7 ${doc.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                      <span className="mt-1 block text-[11px] text-industrial-400">
                        {doc.uploaded ? 'Document Scanned & Stored in Vault' : 'No file uploaded yet'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Verification Control */}
                <div className="mt-4 flex items-center justify-between border-t border-industrial-800/80 pt-3">
                  <span className="text-xs text-industrial-500">Status Action:</span>
                  <button
                    onClick={() => onToggleDocStatus(worker.punchingId, doc.id, !doc.uploaded)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-theme ${
                      doc.uploaded
                        ? 'border border-industrial-700 text-industrial-400 hover:border-rose-700 hover:bg-rose-950/40 hover:text-rose-300'
                        : 'border border-emerald-600/70 bg-emerald-900/30 text-emerald-300 hover:bg-emerald-800/50'
                    }`}
                  >
                    {doc.uploaded ? 'Mark as Incomplete' : 'Approve & Verify'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-industrial-800 bg-industrial-900/60 px-6 py-3.5">
          <p className="text-xs text-industrial-500">
            Social Security Compliance: EPFO & ESIC audit compliant document store.
          </p>
          <button
            onClick={onClose}
            className="rounded-lg bg-industrial-800 px-4 py-2 text-xs font-semibold text-white hover:bg-industrial-700"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}

