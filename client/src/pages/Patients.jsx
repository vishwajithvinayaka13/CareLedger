import { useEffect, useState } from 'react';
import { Search, X, FileText, Pill, Stethoscope } from 'lucide-react';
import { apiFetch, formatINR } from '../api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadPatients = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (gender) params.set('gender', gender);
    if (bloodGroup) params.set('blood_group', bloodGroup);
    params.set('limit', '60');

    apiFetch(`/patients?${params.toString()}`)
      .then((res) => {
        setPatients(res.patients);
        setTotal(res.total);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(loadPatients, 200);
    return () => clearTimeout(timer);
  }, [search, gender, bloodGroup]);

  const openHistory = (patientId) => {
    setDetailLoading(true);
    apiFetch(`/patients/${patientId}/history`)
      .then((res) => setSelected(res))
      .catch((err) => setError(err.message))
      .finally(() => setDetailLoading(false));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Patient Registry
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            Patients &amp; Clinical History
          </h1>
        </div>
        <p className="text-xs text-[#52525B]">
          Showing {patients.length} of {total} registered MRNs · Click a row for full history
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, MRN (CL-2025-...), phone, or city..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
          />
        </div>
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
        >
          <option value="">All Genders</option>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
          <option value="Other">Other</option>
        </select>
        <select
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value)}
          className="px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="border border-[#991B1B]/30 bg-white p-3 rounded-[4px] text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#52525B] bg-[#FAF8F5]">
              <th className="py-3 px-4 font-medium">MRN</th>
              <th className="py-3 px-4 font-medium">Patient Name</th>
              <th className="py-3 px-4 font-medium">Age / Gender</th>
              <th className="py-3 px-4 font-medium">Blood</th>
              <th className="py-3 px-4 font-medium">City</th>
              <th className="py-3 px-4 font-medium text-right">Visits</th>
              <th className="py-3 px-4 font-medium text-right">Lifetime Spend</th>
              <th className="py-3 px-4 font-medium text-right">Last Visit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2DC] text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[#52525B]">
                  Loading patients...
                </td>
              </tr>
            ) : patients.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[#52525B]">
                  No patients match your filter criteria.
                </td>
              </tr>
            ) : (
              patients.map((p) => (
                <tr
                  key={p.patient_id}
                  onClick={() => openHistory(p.patient_id)}
                  className="hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs text-[#0F766E]">{p.mrn}</td>
                  <td className="py-3 px-4 font-medium text-[#18181B]">{p.full_name}</td>
                  <td className="py-3 px-4 text-[#52525B]">
                    {p.age} yrs · {p.gender}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-xs font-mono px-1.5 py-0.5 border border-[#E5E2DC] rounded-[4px]">
                      {p.blood_group}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#52525B]">{p.city}</td>
                  <td className="py-3 px-4 text-right font-medium">{p.total_visits}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs">
                    {formatINR(p.lifetime_spend)}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-[#52525B]">
                    {p.last_visit_date || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Slide-over Clinical & Billing History Drawer */}
      {(selected || detailLoading) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/30">
          <div className="w-full max-w-2xl bg-[#FAF8F5] border-l border-[#E5E2DC] h-full overflow-y-auto p-6">
            <div className="flex items-start justify-between border-b border-[#E5E2DC] pb-4">
              {detailLoading ? (
                <p className="text-sm text-[#52525B]">Loading patient record...</p>
              ) : (
                <div>
                  <span className="text-xs font-mono text-[#0F766E]">{selected.patient.mrn}</span>
                  <h2 className="text-2xl font-serif text-[#18181B] mt-0.5">
                    {selected.patient.full_name}
                  </h2>
                  <p className="text-xs text-[#52525B] mt-1">
                    {selected.patient.age} yrs · {selected.patient.gender} · Blood Group{' '}
                    {selected.patient.blood_group} · {selected.patient.city}
                  </p>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    Phone: {selected.patient.phone} · Emergency: {selected.patient.emergency_contact}
                  </p>
                </div>
              )}
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 border border-[#E5E2DC] bg-white rounded-[4px] hover:border-[#18181B]"
                aria-label="Close patient drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!detailLoading && selected && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-serif text-[#18181B]">
                    Visit, Diagnosis &amp; Billing Timeline ({selected.history.length})
                  </h3>
                  <span className="text-[11px] font-mono text-[#52525B]">vw_patient_history</span>
                </div>

                {selected.history.length === 0 ? (
                  <p className="text-sm text-[#52525B]">No recorded appointments for this patient.</p>
                ) : (
                  selected.history.map((visit) => (
                    <div
                      key={visit.appointment_id}
                      className="bg-white border border-[#E5E2DC] rounded-[4px] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-2">
                        <div>
                          <span className="text-xs font-mono text-[#18181B]">
                            {visit.appointment_date} · {String(visit.slot_time).slice(0, 5)}
                          </span>
                          <p className="text-sm font-medium text-[#18181B]">
                            {visit.doctor_name}{' '}
                            <span className="text-xs font-normal text-[#52525B]">
                              ({visit.dept_name} · Room {visit.room_number || 'TBD'})
                            </span>
                          </p>
                        </div>
                        <span
                          className={`text-[11px] px-2 py-0.5 border rounded-[4px] font-medium ${
                            visit.status === 'Completed'
                              ? 'border-[#0F766E]/40 text-[#0F766E]'
                              : visit.status === 'Cancelled'
                              ? 'border-[#E5E2DC] text-[#52525B]'
                              : 'border-[#18181B]/30 text-[#18181B]'
                          }`}
                        >
                          {visit.status}
                        </span>
                      </div>

                      <p className="text-xs text-[#52525B]">
                        <strong className="text-[#18181B]">Chief Complaint:</strong>{' '}
                        {visit.chief_complaint} ({visit.visit_type})
                      </p>

                      {visit.diagnosis_name && (
                        <div className="flex items-start gap-2 text-xs bg-[#FAF8F5] border border-[#E5E2DC] p-2.5 rounded-[4px]">
                          <Stethoscope className="w-3.5 h-3.5 text-[#0F766E] mt-0.5 shrink-0" />
                          <div>
                            <span className="font-mono text-[#0F766E]">{visit.icd10_code}</span>{' '}
                            <span className="font-medium text-[#18181B]">{visit.diagnosis_name}</span>{' '}
                            <span className="text-[#52525B]">({visit.severity})</span>
                          </div>
                        </div>
                      )}

                      {visit.prescriptions.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#52525B]">
                            <Pill className="w-3 h-3 text-[#0F766E]" /> Prescriptions
                          </div>
                          <ul className="text-xs text-[#18181B] space-y-1 pl-4 list-disc">
                            {visit.prescriptions.map((pr) => (
                              <li key={pr.prescription_id}>
                                <span className="font-medium">{pr.medication_name}</span> —{' '}
                                {pr.dosage}, {pr.frequency} ({pr.duration_days} days)
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {visit.treatments.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#52525B]">
                            <FileText className="w-3 h-3 text-[#0F766E]" /> Procedures
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {visit.treatments.map((tr, idx) => (
                              <span
                                key={idx}
                                className="text-xs border border-[#E5E2DC] px-2 py-0.5 rounded-[4px] bg-[#FAF8F5]"
                              >
                                {tr.treatment_name} ({formatINR(tr.unit_price_charged)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {visit.bill_id && (
                        <div className="pt-2 border-t border-[#E5E2DC] flex items-center justify-between text-xs">
                          <span className="text-[#52525B]">
                            Invoice #{visit.bill_id} · {visit.payment_method}
                          </span>
                          <span className="font-mono font-medium text-[#18181B]">
                            {formatINR(visit.total_amount)} ({visit.payment_status})
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
