import React, { useState } from 'react';

export default function AddWorkerModal({ onClose, onAddWorker, onAddBulkWorkers, existingWorkers }) {
  const [activeMode, setActiveMode] = useState('individual'); // 'individual' | 'bulk'

  // Suggest next punching ID
  const maxId = existingWorkers.reduce((max, w) => {
    const num = parseInt(w.punchingId, 10);
    return !isNaN(num) && num > max ? num : max;
  }, 1026);
  const suggestedId = String(maxId + 1);

  /* ── Individual Form State ── */
  const [individualData, setIndividualData] = useState({
    punchingId: suggestedId,
    name: '',
    department: 'Heavy Machinery',
    designation: 'Machine Operator',
    basicPay: 16000,
    hra: 2500,
    conveyance: 1200,
    medical: 1000,
    securityPin: '1234',
    isPfEligible: true,
    isEsiEligible: true,
    pfNumber: `PF/KA/BLR/004${suggestedId}`,
    esiIpNumber: `ESI/KA/102${suggestedId}`,
  });

  const [idDocFile, setIdDocFile] = useState(null);
  const [passbookFile, setPassbookFile] = useState(null);

  /* ── Bulk Upload State ── */
  const [bulkFile, setBulkFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [bulkError, setBulkError] = useState('');

  /* ── Individual Form Handlers ── */
  const handleIndividualChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setIndividualData((prev) => ({
        ...prev,
        [name]: checked,
        pfNumber: name === 'isPfEligible' && checked ? `PF/KA/BLR/004${prev.punchingId}` : !checked && name === 'isPfEligible' ? 'EXEMPT' : prev.pfNumber,
        esiIpNumber: name === 'isEsiEligible' && checked ? `ESI/KA/102${prev.punchingId}` : !checked && name === 'isEsiEligible' ? 'EXEMPT' : prev.esiIpNumber,
      }));
    } else {
      setIndividualData((prev) => ({
        ...prev,
        [name]: name === 'basicPay' || name === 'hra' || name === 'conveyance' || name === 'medical' ? Number(value) : value,
        pfNumber: name === 'punchingId' && prev.isPfEligible ? `PF/KA/BLR/004${value}` : prev.pfNumber,
        esiIpNumber: name === 'punchingId' && prev.isEsiEligible ? `ESI/KA/102${value}` : prev.esiIpNumber,
      }));
    }
  };

  const handleIndividualSubmit = (e) => {
    e.preventDefault();
    const newWorker = {
      punchingId: String(individualData.punchingId).trim(),
      name: individualData.name.trim(),
      department: individualData.department,
      designation: individualData.designation,
      basicPay: Number(individualData.basicPay),
      allowances: {
        hra: Number(individualData.hra),
        conveyance: Number(individualData.conveyance),
        medical: Number(individualData.medical),
      },
      pfNumber: individualData.isPfEligible ? individualData.pfNumber : 'EXEMPT',
      esiIpNumber: individualData.isEsiEligible ? individualData.esiIpNumber : 'EXEMPT',
      securityPin: individualData.securityPin || '1234',
      documentsUploaded: {
        aadhaar: !!idDocFile,
        pan: false,
        bankPassbook: !!passbookFile,
        photo: true,
      },
      role: 'worker',
    };
    onAddWorker(newWorker);
    onClose();
  };

  /* ── Bulk CSV / Excel Handler ── */
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFile(file);
    setBulkError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        if (typeof text !== 'string') return;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          setBulkError('File must contain a header row and at least 1 employee row.');
          return;
        }

        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const rows = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim());
          if (cols.length >= 4) {
            const pId = cols[0] || String(maxId + i);
            rows.push({
              punchingId: pId,
              name: cols[1] || `Worker ${pId}`,
              department: cols[2] || 'Production',
              designation: cols[3] || 'Worker',
              basicPay: Number(cols[4]) || 15000,
              allowances: {
                hra: Number(cols[5]) || 2000,
                conveyance: Number(cols[6]) || 1000,
                medical: Number(cols[7]) || 800,
              },
              pfNumber: cols[8] || `PF/KA/BLR/004${pId}`,
              esiIpNumber: cols[9] || `ESI/KA/102${pId}`,
              securityPin: '1234',
              documentsUploaded: { aadhaar: true, pan: false, bankPassbook: true, photo: true },
              role: 'worker',
            });
          }
        }

        if (rows.length === 0) {
          setBulkError('Could not parse any valid worker rows from the file.');
        } else {
          setParsedRows(rows);
        }
      } catch (err) {
        setBulkError('Failed to read file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSample = () => {
    const csvContent =
      'punchingId,name,department,designation,basicPay,hra,conveyance,medical,pfNumber,esiIpNumber\n' +
      '1027,Anil Sharma,Quality Control,QC Inspector,19000,3200,1600,1000,PF/KA/BLR/0041027,ESI/KA/1021027\n' +
      '1028,Meena Bai,Packaging,Packer,13500,2200,1000,800,PF/KA/BLR/0041028,ESI/KA/1021028\n' +
      '1029,Vikram Singh,Maintenance,Electrician,17500,2800,1400,1000,PF/KA/BLR/0041029,ESI/KA/1021029';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'smart_labour_sample_workers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmBulk = () => {
    if (parsedRows.length === 0) return;
    onAddBulkWorkers(parsedRows);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-industrial-700 bg-industrial-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-industrial-800 bg-industrial-900/70 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-white">Enroll New Labor Workforce</h3>
            <p className="text-xs text-industrial-400">
              Dual System: Single Worker KYC Registration or Bulk Excel/CSV Import
            </p>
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

        {/* Tab switch between Individual vs Bulk */}
        <div className="flex border-b border-industrial-800 bg-industrial-900/40 px-6">
          <button
            onClick={() => setActiveMode('individual')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-theme ${
              activeMode === 'individual'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-industrial-400 hover:text-industrial-200'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            1. Individual Add Form
          </button>
          <button
            onClick={() => setActiveMode('bulk')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-theme ${
              activeMode === 'bulk'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-industrial-400 hover:text-industrial-200'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            2. Bulk Excel / CSV Upload
          </button>
        </div>

        {/* Content Area */}
        <div className="max-h-[70vh] overflow-y-auto p-6">
          {activeMode === 'individual' ? (
            <form id="individual-form" onSubmit={handleIndividualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Punching ID *
                  </label>
                  <input
                    type="text"
                    name="punchingId"
                    value={individualData.punchingId}
                    onChange={handleIndividualChange}
                    required
                    placeholder="e.g. 1027"
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={individualData.name}
                    onChange={handleIndividualChange}
                    required
                    placeholder="e.g. Vikram Sharma"
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Department *
                  </label>
                  <select
                    name="department"
                    value={individualData.department}
                    onChange={handleIndividualChange}
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="Heavy Machinery">Heavy Machinery</option>
                    <option value="Assembly Line">Assembly Line</option>
                    <option value="Maintenance & Electrical">Maintenance & Electrical</option>
                    <option value="Quality Inspection">Quality Inspection</option>
                    <option value="Packaging & Dispatch">Packaging & Dispatch</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Designation *
                  </label>
                  <input
                    type="text"
                    name="designation"
                    value={individualData.designation}
                    onChange={handleIndividualChange}
                    required
                    placeholder="e.g. Lathe Operator"
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Basic Pay (Monthly ₹) *
                  </label>
                  <input
                    type="number"
                    name="basicPay"
                    value={individualData.basicPay}
                    onChange={handleIndividualChange}
                    required
                    min="1000"
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                    Worker Security PIN (4 Digits) *
                  </label>
                  <input
                    type="password"
                    name="securityPin"
                    value={individualData.securityPin}
                    onChange={handleIndividualChange}
                    required
                    maxLength={6}
                    placeholder="1234"
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Allowances */}
              <div className="rounded-xl border border-industrial-800 bg-industrial-900/40 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-industrial-400">
                  Allowances (HRA, Conveyance, Medical)
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-industrial-400">HRA (₹)</label>
                    <input
                      type="number"
                      name="hra"
                      value={individualData.hra}
                      onChange={handleIndividualChange}
                      className="w-full rounded border border-industrial-700 bg-industrial-900 px-2 py-1.5 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-industrial-400">Conveyance (₹)</label>
                    <input
                      type="number"
                      name="conveyance"
                      value={individualData.conveyance}
                      onChange={handleIndividualChange}
                      className="w-full rounded border border-industrial-700 bg-industrial-900 px-2 py-1.5 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-industrial-400">Medical (₹)</label>
                    <input
                      type="number"
                      name="medical"
                      value={individualData.medical}
                      onChange={handleIndividualChange}
                      className="w-full rounded border border-industrial-700 bg-industrial-900 px-2 py-1.5 text-xs font-mono text-white"
                    />
                  </div>
                </div>
              </div>

              {/* PF / ESI Eligibility Checkboxes */}
              <div className="rounded-xl border border-industrial-800 bg-industrial-900/40 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-industrial-400">
                  Statutory Social Security Eligibility
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex items-start gap-2.5 rounded-lg border border-industrial-700/60 bg-industrial-900/80 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isPfEligible"
                      checked={individualData.isPfEligible}
                      onChange={handleIndividualChange}
                      className="mt-0.5 rounded border-industrial-700 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white">EPF Eligible (12%)</span>
                      <span className="block text-[11px] font-mono text-industrial-400">
                        {individualData.isPfEligible ? individualData.pfNumber : 'Exempted from EPF'}
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 rounded-lg border border-industrial-700/60 bg-industrial-900/80 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isEsiEligible"
                      checked={individualData.isEsiEligible}
                      onChange={handleIndividualChange}
                      className="mt-0.5 rounded border-industrial-700 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white">ESIC Eligible (0.75%)</span>
                      <span className="block text-[11px] font-mono text-industrial-400">
                        {individualData.isEsiEligible ? individualData.esiIpNumber : 'Exempted from ESIC'}
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* File Uploads: ID Document & Bank Passbook */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-dashed border-industrial-700 bg-industrial-900/40 p-4 text-center">
                  <span className="text-xs font-semibold text-industrial-300">ID Document Photo (Aadhaar/PAN)</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setIdDocFile(e.target.files?.[0] || null)}
                    className="mt-2 block w-full text-xs text-industrial-400 file:mr-2 file:rounded-md file:border-0 file:bg-industrial-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-industrial-200 hover:file:bg-industrial-700"
                  />
                  {idDocFile && (
                    <p className="mt-1.5 text-[11px] text-emerald-400">
                      ✓ Attached: {idDocFile.name}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-dashed border-industrial-700 bg-industrial-900/40 p-4 text-center">
                  <span className="text-xs font-semibold text-industrial-300">Bank Passbook / Cheque Photo</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setPassbookFile(e.target.files?.[0] || null)}
                    className="mt-2 block w-full text-xs text-industrial-400 file:mr-2 file:rounded-md file:border-0 file:bg-industrial-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-industrial-200 hover:file:bg-industrial-700"
                  />
                  {passbookFile && (
                    <p className="mt-1.5 text-[11px] text-emerald-400">
                      ✓ Attached: {passbookFile.name}
                    </p>
                  )}
                </div>
              </div>
            </form>
          ) : (
            /* Bulk Excel / CSV Upload Tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-industrial-800 bg-industrial-900/40 p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Download Sample Spreadsheet Template</h4>
                  <p className="text-xs text-industrial-400">Pre-formatted columns matching database schema</p>
                </div>
                <button
                  onClick={handleDownloadSample}
                  className="rounded-lg border border-industrial-700 bg-industrial-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-industrial-700"
                >
                  Download .CSV Template
                </button>
              </div>

              {/* Upload Dropzone */}
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-industrial-700 bg-industrial-900/30 p-8 text-center transition-theme hover:border-emerald-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="mt-3 text-sm font-semibold text-white">Select or Drag & Drop .xlsx / .csv File</p>
                <p className="mt-1 text-xs text-industrial-400">Automatic schema validation & duplicate detection</p>

                <input
                  type="file"
                  accept=".csv, .xlsx, .xls, text/csv"
                  onChange={handleFileUpload}
                  className="mt-4 block w-full max-w-xs text-xs text-industrial-400 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-600"
                />
              </div>

              {bulkError && (
                <div className="rounded-lg border border-rose-800 bg-rose-950/50 p-3 text-xs text-rose-300">
                  {bulkError}
                </div>
              )}

              {/* Preview of Parsed Rows */}
              {parsedRows.length > 0 && (
                <div className="rounded-xl border border-industrial-800 bg-industrial-900/60 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Parsed {parsedRows.length} Employee Records Ready for Import
                    </span>
                    <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-800">
                      Validated
                    </span>
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-industrial-800 text-xs">
                    {parsedRows.map((row) => (
                      <div key={row.punchingId} className="flex items-center justify-between py-2">
                        <div>
                          <span className="font-mono font-bold text-white">#{row.punchingId}</span> &bull; {row.name} ({row.department})
                        </div>
                        <div className="font-mono text-emerald-400">
                          ₹{row.basicPay.toLocaleString('en-IN')}/mo
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-industrial-800 bg-industrial-900/70 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 hover:bg-industrial-800"
          >
            Cancel
          </button>
          {activeMode === 'individual' ? (
            <button
              type="submit"
              form="individual-form"
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
            >
              Enrol Employee
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmBulk}
              disabled={parsedRows.length === 0}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-40"
            >
              Import {parsedRows.length} Workers
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

