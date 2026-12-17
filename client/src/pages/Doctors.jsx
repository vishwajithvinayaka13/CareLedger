import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch, formatINR } from '../api';
import CountUp from '../components/CountUp';

export default function Doctors() {
  const [data, setData] = useState(null);
  const [deptId, setDeptId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = deptId ? `?department_id=${deptId}` : '';
    apiFetch(`/doctors${q}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [deptId]);

  if (loading && !data) {
    return <div className="py-16 text-sm text-[#52525B]">Loading doctor workload...</div>;
  }
  if (error) {
    return (
      <div className="border border-[#991B1B]/30 bg-white p-4 rounded-[4px] text-sm text-[#991B1B]">
        {error}
      </div>
    );
  }

  const { doctors, summary, departments } = data;
  const chartData = doctors.slice(0, 12).map((d) => ({
    name: d.doctor_name.replace(/^Dr\.\s*/, '').split(' ').slice(-1)[0],
    completed: d.completed_count,
    other: d.total_appointments - d.completed_count,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Medical Staff Analytics
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            Doctors &amp; Workload Distribution
          </h1>
        </div>
        <select
          value={deptId}
          onChange={(e) => setDeptId(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept.department_id} value={dept.department_id}>
              {dept.dept_name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#52525B]">Active Doctors</span>
          <div className="text-3xl font-serif text-[#18181B] mt-1">
            <CountUp value={summary.total_doctors} />
          </div>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
            Avg Patient Load
          </span>
          <div className="text-3xl font-serif text-[#18181B] mt-1">
            <CountUp value={summary.avg_appointments_per_doctor} decimals={1} />
          </div>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
            Avg Completion Rate
          </span>
          <div className="text-3xl font-serif text-[#0F766E] mt-1">
            <CountUp value={summary.avg_completion_rate} decimals={1} suffix="%" />
          </div>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
            Avg Revenue / Doctor
          </span>
          <div className="text-3xl font-serif text-[#18181B] mt-1">
            <CountUp value={summary.avg_revenue_per_doctor} prefix="₹" />
          </div>
        </div>
      </div>

      {/* Workload Chart */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-serif text-[#18181B]">Top 12 Specialists by Volume</h2>
            <p className="text-xs text-[#52525B]">Completed vs. non-completed appointments</p>
          </div>
          <span className="text-[11px] font-mono text-[#52525B]">vw_doctor_workload</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#EFECE6" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#52525B' }}
                axisLine={{ stroke: '#E5E2DC' }}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: '#52525B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E2DC',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="completed" name="Completed" stackId="a" fill="#0F766E" barSize={22} />
              <Bar dataKey="other" name="Scheduled / Cancelled / No-Show" stackId="a" fill="#D6D3CD" barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#52525B] bg-[#FAF8F5]">
              <th className="py-3 px-4 font-medium">Specialist</th>
              <th className="py-3 px-4 font-medium">Department</th>
              <th className="py-3 px-4 font-medium text-right">Fee</th>
              <th className="py-3 px-4 font-medium text-right">Total Visits</th>
              <th className="py-3 px-4 font-medium text-right">Completed</th>
              <th className="py-3 px-4 font-medium text-right">Completion %</th>
              <th className="py-3 px-4 font-medium text-right">Revenue Generated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2DC] text-sm">
            {doctors.map((d) => (
              <tr key={d.doctor_id} className="hover:bg-[#FAF8F5]">
                <td className="py-3 px-4">
                  <div className="font-medium text-[#18181B]">{d.doctor_name}</div>
                  <div className="text-xs text-[#52525B]">
                    {d.specialization} · {d.years_experience} yrs exp
                  </div>
                </td>
                <td className="py-3 px-4 text-[#52525B]">{d.dept_name}</td>
                <td className="py-3 px-4 text-right font-mono text-xs">
                  {formatINR(d.consultation_fee)}
                </td>
                <td className="py-3 px-4 text-right">{d.total_appointments}</td>
                <td className="py-3 px-4 text-right font-medium text-[#0F766E]">
                  {d.completed_count}
                </td>
                <td className="py-3 px-4 text-right font-mono text-xs">
                  {d.completion_rate_pct ?? 0}%
                </td>
                <td className="py-3 px-4 text-right font-mono text-xs font-medium">
                  {formatINR(d.total_revenue_generated)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
