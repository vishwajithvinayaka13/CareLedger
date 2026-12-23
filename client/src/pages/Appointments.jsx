import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Search } from 'lucide-react';
import { apiFetch, formatINR } from '../api';

const STATUSES = ['All', 'Scheduled', 'Completed', 'Cancelled', 'No-Show'];

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [patientMode, setPatientMode] = useState('new'); // 'new' | 'existing'
  const [form, setForm] = useState({
    patient_id: '',
    patient_name: '',
    patient_phone: '',
    patient_gender: 'Male',
    patient_city: 'Bengaluru',
    doctor_id: '',
    room_id: '',
    appointment_date: '2026-12-24',
    slot_time: '10:00',
    duration_minutes: 30,
    visit_type: 'New',
    chief_complaint: '',
  });

  const [triggerError, setTriggerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAppointments = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status !== 'All') params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    params.set('limit', '60');

    apiFetch(`/appointments?${params.toString()}`)
      .then((res) => {
        setAppointments(res.appointments);
        setTotal(res.total);
      })
      .catch((err) => setTriggerError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    Promise.all([apiFetch('/doctors'), apiFetch('/patients?limit=150')]).then(([docRes, patRes]) => {
      setDoctors(docRes.doctors);
      setRooms(docRes.rooms);
      setPatients(patRes.patients);
      if (docRes.doctors[0]) {
        setForm((prev) => ({
          ...prev,
          doctor_id: String(docRes.doctors[0].doctor_id),
          patient_id: patRes.patients[0] ? String(patRes.patients[0].patient_id) : '',
          room_id: docRes.rooms[0] ? String(docRes.rooms[0].room_id) : '',
        }));
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadAppointments, 180);
    return () => clearTimeout(timer);
  }, [status, search]);

  const handleBook = async (e) => {
    e.preventDefault();
    setTriggerError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const payload =
        patientMode === 'new'
          ? {
              patient_name: form.patient_name,
              patient_phone: form.patient_phone,
              patient_gender: form.patient_gender,
              patient_city: form.patient_city,
              doctor_id: form.doctor_id,
              room_id: form.room_id,
              appointment_date: form.appointment_date,
              slot_time: form.slot_time,
              duration_minutes: form.duration_minutes,
              visit_type: form.visit_type,
              chief_complaint: form.chief_complaint,
            }
          : {
              patient_id: form.patient_id,
              doctor_id: form.doctor_id,
              room_id: form.room_id,
              appointment_date: form.appointment_date,
              slot_time: form.slot_time,
              duration_minutes: form.duration_minutes,
              visit_type: form.visit_type,
              chief_complaint: form.chief_complaint,
            };

      const res = await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSuccessMsg(
        `${res.message} (ID #${res.appointment?.appointment_id} · ${res.appointment?.patient_name} with ${res.appointment?.doctor_name})`
      );
      setForm((prev) => ({
        ...prev,
        patient_name: '',
        patient_phone: '',
        chief_complaint: '',
      }));
      loadAppointments();
      apiFetch('/patients?limit=150').then((patRes) => setPatients(patRes.patients));
    } catch (err) {
      setTriggerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    setTriggerError('');
    setSuccessMsg('');
    try {
      const res = await apiFetch(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setSuccessMsg(
        res.appointment?.bill_id
          ? `${res.message} Invoice #${res.appointment.bill_id} (${formatINR(
              res.appointment.total_amount
            )}) created.`
          : res.message
      );
      loadAppointments();
    } catch (err) {
      setTriggerError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Scheduling &amp; Transactional Integrity
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            Appointments Ledger
          </h1>
        </div>
        <button
          onClick={() => {
            setShowForm((s) => !s);
            setTriggerError('');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#0F766E] text-white rounded-[4px] hover:bg-[#0D625B] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Booking Form' : 'Book Appointment'}
        </button>
      </div>

      {/* MySQL Trigger / Procedure Alert Banners */}
      {triggerError && (
        <div className="bg-white border border-[#991B1B] rounded-[4px] p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-[#991B1B]">MySQL Constraint / Trigger Blocked Action</p>
            <p className="text-[#18181B] mt-0.5 font-mono text-xs">{triggerError}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="bg-white border border-[#0F766E] rounded-[4px] p-4 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
          <p className="text-sm text-[#18181B]">{successMsg}</p>
        </div>
      )}

      {/* Transactional Booking Form */}
      {showForm && (
        <form
          onSubmit={handleBook}
          className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DC] pb-3">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">Book New Appointment</h2>
              <p className="text-xs text-[#52525B]">
                Enter a new patient name or pick an existing patient record.
              </p>
            </div>
            <div className="inline-flex border border-[#E5E2DC] rounded-[4px] p-0.5 bg-[#FAF8F5]">
              <button
                type="button"
                onClick={() => setPatientMode('new')}
                className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors ${
                  patientMode === 'new'
                    ? 'bg-white text-[#18181B] border border-[#E5E2DC]'
                    : 'text-[#52525B]'
                }`}
              >
                New Patient
              </button>
              <button
                type="button"
                onClick={() => setPatientMode('existing')}
                className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors ${
                  patientMode === 'existing'
                    ? 'bg-white text-[#18181B] border border-[#E5E2DC]'
                    : 'text-[#52525B]'
                }`}
              >
                Existing Patient
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {patientMode === 'new' ? (
              <>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                    Patient Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.patient_name}
                    onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.patient_phone}
                    onChange={(e) => setForm({ ...form, patient_phone: e.target.value })}
                    placeholder="+91-98xxxxxxxx"
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                      Gender
                    </label>
                    <select
                      value={form.patient_gender}
                      onChange={(e) => setForm({ ...form, patient_gender: e.target.value })}
                      className="w-full px-2 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={form.patient_city}
                      onChange={(e) => setForm({ ...form, patient_city: e.target.value })}
                      placeholder="Bengaluru"
                      className="w-full px-2 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                  Patient
                </label>
                <select
                  required
                  value={form.patient_id}
                  onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
                >
                  {patients.map((p) => (
                    <option key={p.patient_id} value={p.patient_id}>
                      {p.full_name} ({p.mrn})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Doctor
              </label>
              <select
                required
                value={form.doctor_id}
                onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
              >
                {doctors.map((d) => (
                  <option key={d.doctor_id} value={d.doctor_id}>
                    {d.doctor_name} ({d.dept_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Room
              </label>
              <select
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
              >
                <option value="">Unassigned</option>
                {rooms.map((r) => (
                  <option key={r.room_id} value={r.room_id}>
                    {r.room_number} ({r.room_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Slot Time
              </label>
              <input
                type="time"
                required
                value={form.slot_time}
                onChange={(e) => setForm({ ...form, slot_time: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Visit Type &amp; Duration
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.visit_type}
                  onChange={(e) => setForm({ ...form, visit_type: e.target.value })}
                  className="px-2 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
                >
                  <option value="New">New</option>
                  <option value="Follow-Up">Follow-Up</option>
                  <option value="Emergency">Emergency</option>
                </select>
                <select
                  value={form.duration_minutes}
                  onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                  className="px-2 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Chief Complaint
              </label>
              <input
                type="text"
                required
                value={form.chief_complaint}
                onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })}
                placeholder="e.g., Follow-up blood pressure evaluation"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium bg-[#18181B] text-white rounded-[4px] hover:bg-[#0F766E] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}

      {/* Status Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors ${
                status === s
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#52525B] border-[#E5E2DC] hover:text-[#18181B]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, doctor, complaint..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
          />
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#52525B] bg-[#FAF8F5]">
              <th className="py-3 px-4 font-medium">Date &amp; Slot</th>
              <th className="py-3 px-4 font-medium">Patient</th>
              <th className="py-3 px-4 font-medium">Doctor &amp; Dept</th>
              <th className="py-3 px-4 font-medium">Complaint</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Bill</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2DC] text-sm">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#52525B]">
                  Loading appointments ({total})...
                </td>
              </tr>
            ) : appointments.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#52525B]">
                  No appointments found.
                </td>
              </tr>
            ) : (
              appointments.map((a) => (
                <tr key={a.appointment_id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                    <div className="text-[#18181B]">{a.appointment_date}</div>
                    <div className="text-[#52525B]">
                      {a.slot_time} ({a.duration_minutes}m)
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#18181B]">{a.patient_name}</div>
                    <div className="text-xs font-mono text-[#52525B]">{a.mrn}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-[#18181B]">{a.doctor_name}</div>
                    <div className="text-xs text-[#52525B]">
                      {a.dept_name} · {a.room_number || 'No Room'}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#52525B] max-w-xs truncate">
                    {a.chief_complaint}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[11px] px-2 py-0.5 border rounded-[4px] font-medium ${
                        a.status === 'Completed'
                          ? 'border-[#0F766E]/40 text-[#0F766E]'
                          : a.status === 'Scheduled'
                          ? 'border-[#18181B]/40 text-[#18181B]'
                          : 'border-[#E5E2DC] text-[#52525B]'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs">
                    {a.total_amount != null ? formatINR(a.total_amount) : '—'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                    {a.status === 'Scheduled' && (
                      <>
                        <button
                          onClick={() => handleStatusChange(a.appointment_id, 'Completed')}
                          className="px-2 py-1 text-[11px] border border-[#0F766E] text-[#0F766E] rounded-[4px] hover:bg-[#0F766E] hover:text-white transition-colors"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => handleStatusChange(a.appointment_id, 'Cancelled')}
                          className="px-2 py-1 text-[11px] border border-[#E5E2DC] text-[#52525B] rounded-[4px] hover:border-[#18181B] hover:text-[#18181B] transition-colors"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
