import React, { useState } from 'react';

export default function EditWorkerModal({ worker, onClose, onSave }) {
  const [formData, setFormData] = useState({
    punchingId: worker.punchingId,
    name: worker.name,
    department: worker.department || 'Production',
    designation: worker.designation,
    basicPay: worker.basicPay,
    hra: worker.allowances?.hra || 0,
    conveyance: worker.allowances?.conveyance || 0,
    medical: worker.allowances?.medical || 0,
    pfNumber: worker.pfNumber,
    esiIpNumber: worker.esiIpNumber,
    securityPin: worker.securityPin || '1234',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'basicPay' || name === 'hra' || name === 'conveyance' || name === 'medical' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...worker,
      name: formData.name,
      department: formData.department,
      designation: formData.designation,
      basicPay: Number(formData.basicPay),
      allowances: {
        hra: Number(formData.hra),
        conveyance: Number(formData.conveyance),
        medical: Number(formData.medical),
      },
      pfNumber: formData.pfNumber,
      esiIpNumber: formData.esiIpNumber,
      securityPin: formData.securityPin,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-industrial-700 bg-industrial-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-industrial-800 bg-industrial-900/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-industrial-800 text-sm font-bold text-white">
              #{worker.punchingId}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Edit Employee Master Record</h3>
              <p className="text-xs text-industrial-400">Modify compensation, profile, and statutory credentials</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="max-h-[72vh] overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Punching ID (Immutable)
                </label>
                <input
                  type="text"
                  disabled
                  value={formData.punchingId}
                  className="w-full rounded-lg border border-industrial-800 bg-industrial-900/50 px-3 py-2 text-sm font-mono text-industrial-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Designation
                </label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Basic Pay (Monthly ₹)
                </label>
                <input
                  type="number"
                  name="basicPay"
                  value={formData.basicPay}
                  onChange={handleChange}
                  required
                  min="1000"
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  Security PIN (Login)
                </label>
                <input
                  type="text"
                  name="securityPin"
                  value={formData.securityPin}
                  onChange={handleChange}
                  required
                  maxLength={6}
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Allowances section */}
            <div className="rounded-xl border border-industrial-800 bg-industrial-900/40 p-4">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-industrial-400">
                Monthly Allowances Breakdown (₹)
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-industrial-300">HRA</label>
                  <input
                    type="number"
                    name="hra"
                    value={formData.hra}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-1.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-industrial-300">Conveyance</label>
                  <input
                    type="number"
                    name="conveyance"
                    value={formData.conveyance}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-1.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-industrial-300">Medical</label>
                  <input
                    type="number"
                    name="medical"
                    value={formData.medical}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-1.5 text-sm font-mono text-white"
                  />
                </div>
              </div>
            </div>

            {/* Statutory Numbers */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  PF Account Number
                </label>
                <input
                  type="text"
                  name="pfNumber"
                  value={formData.pfNumber}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-industrial-300">
                  ESI IP Number
                </label>
                <input
                  type="text"
                  name="esiIpNumber"
                  value={formData.esiIpNumber}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-industrial-700 bg-industrial-900 px-3 py-2 text-sm font-mono text-white focus:border-industrial-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-industrial-800 bg-industrial-900/60 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-industrial-300 hover:bg-industrial-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

