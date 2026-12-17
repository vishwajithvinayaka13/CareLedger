import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch, formatINR } from '../api';

export default function Insights() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/insights')
      .then((res) => setInsights(res.insights))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-sm text-[#52525B]">Running analytical queries...</div>;
  }
  if (error) {
    return (
      <div className="border border-[#991B1B]/30 bg-white p-4 rounded-[4px] text-sm text-[#991B1B]">
        {error}
      </div>
    );
  }

  const byId = Object.fromEntries(insights.map((i) => [i.id, i]));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            9 Live Analytical Queries
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            Clinical &amp; Operational Insights
          </h1>
        </div>
        <p className="text-xs text-[#52525B]">
          CTEs · Window Functions · Subqueries · Aggregations
        </p>
      </div>

      {/* Row 1: Peak Hours + 3-Month Moving Avg */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {byId['peak-hours'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-serif text-[#18181B]">{byId['peak-hours'].title}</h2>
                <p className="text-xs text-[#52525B]">{byId['peak-hours'].description}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#0F766E]/30 text-[#0F766E] rounded-[4px] shrink-0">
                RANK()
              </span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byId['peak-hours'].data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EFECE6" />
                  <XAxis dataKey="time_label" tick={{ fontSize: 11, fill: '#52525B' }} axisLine={{ stroke: '#E5E2DC' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#52525B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFF', border: '1px solid #E5E2DC', borderRadius: '4px', fontSize: '12px' }} />
                  <Bar dataKey="appointment_count" name="Appointments" fill="#0F766E" barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {byId['moving-avg-volume'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-serif text-[#18181B]">
                  {byId['moving-avg-volume'].title}
                </h2>
                <p className="text-xs text-[#52525B]">{byId['moving-avg-volume'].description}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#0F766E]/30 text-[#0F766E] rounded-[4px] shrink-0">
                MOVING AVG
              </span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={byId['moving-avg-volume'].data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EFECE6" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#52525B' }} axisLine={{ stroke: '#E5E2DC' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#52525B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFF', border: '1px solid #E5E2DC', borderRadius: '4px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="total_appointments" name="Actual" stroke="#D6D3CD" strokeWidth={1.5} dot={false} />
                  <Line type="monotone" dataKey="moving_avg_3m" name="3M Moving Avg" stroke="#0F766E" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Row 2: MoM Revenue Growth + Dept Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {byId['mom-growth'] && (
          <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-serif text-[#18181B]">{byId['mom-growth'].title}</h2>
                <p className="text-xs text-[#52525B]">{byId['mom-growth'].description}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#0F766E]/30 text-[#0F766E] rounded-[4px]">
                LAG()
              </span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byId['mom-growth'].data} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EFECE6" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#52525B' }} axisLine={{ stroke: '#E5E2DC' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#52525B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFF', border: '1px solid #E5E2DC', borderRadius: '4px', fontSize: '12px' }} />
                  <Bar dataKey="monthly_revenue" name="Monthly Revenue (₹)" fill="#0F766E" barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {byId['dept-revenue'] && (
          <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-[4px] p-6 overflow-x-auto">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-serif text-[#18181B]">{byId['dept-revenue'].title}</h2>
                <p className="text-xs text-[#52525B]">{byId['dept-revenue'].description}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#0F766E]/30 text-[#0F766E] rounded-[4px]">
                Running SUM()
              </span>
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B] uppercase">
                  <th className="py-2 pr-2 font-medium">#</th>
                  <th className="py-2 pr-2 font-medium">Department</th>
                  <th className="py-2 pr-2 font-medium text-right">Revenue</th>
                  <th className="py-2 pr-2 font-medium text-right">Share</th>
                  <th className="py-2 font-medium text-right">Cumulative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['dept-revenue'].data.map((row) => (
                  <tr key={row.dept_name}>
                    <td className="py-2 pr-2 font-mono text-[#0F766E]">{row.revenue_rank}</td>
                    <td className="py-2 pr-2 font-medium text-[#18181B]">{row.dept_name}</td>
                    <td className="py-2 pr-2 text-right font-mono">{formatINR(row.total_revenue)}</td>
                    <td className="py-2 pr-2 text-right text-[#52525B]">{row.revenue_share_pct}%</td>
                    <td className="py-2 text-right font-mono text-[#52525B]">
                      {formatINR(row.cumulative_revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row 3: Top Diagnoses + No-Show by Dept/Age */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {byId['top-diagnoses'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 overflow-x-auto">
            <h2 className="text-xl font-serif text-[#18181B]">{byId['top-diagnoses'].title}</h2>
            <p className="text-xs text-[#52525B] mb-4">{byId['top-diagnoses'].description}</p>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B] uppercase">
                  <th className="py-2 pr-2 font-medium">ICD-10</th>
                  <th className="py-2 pr-2 font-medium">Diagnosis</th>
                  <th className="py-2 pr-2 font-medium text-right">Cases</th>
                  <th className="py-2 font-medium text-right">Avg Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['top-diagnoses'].data.map((row) => (
                  <tr key={row.icd10_code}>
                    <td className="py-2 pr-2 font-mono text-[#0F766E]">{row.icd10_code}</td>
                    <td className="py-2 pr-2 text-[#18181B]">{row.diagnosis_name}</td>
                    <td className="py-2 pr-2 text-right font-medium">{row.case_count}</td>
                    <td className="py-2 text-right font-mono">{formatINR(row.avg_bill_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {byId['noshow-by-dept-age'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 overflow-x-auto">
            <h2 className="text-xl font-serif text-[#18181B]">{byId['noshow-by-dept-age'].title}</h2>
            <p className="text-xs text-[#52525B] mb-4">{byId['noshow-by-dept-age'].description}</p>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B] uppercase">
                  <th className="py-2 pr-2 font-medium">Department</th>
                  <th className="py-2 pr-2 font-medium">Age Group</th>
                  <th className="py-2 pr-2 font-medium text-right">Visits</th>
                  <th className="py-2 font-medium text-right">No-Show %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['noshow-by-dept-age'].data.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-2 font-medium text-[#18181B]">{row.dept_name}</td>
                    <td className="py-2 pr-2 text-[#52525B]">{row.age_group}</td>
                    <td className="py-2 pr-2 text-right">{row.total_visits}</td>
                    <td className="py-2 text-right font-mono text-[#0F766E]">
                      {row.noshow_rate_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row 4: Above-Avg Doctors + Repeat Patients + Top Medications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {byId['above-avg-doctors'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 overflow-x-auto">
            <h2 className="text-lg font-serif text-[#18181B]">{byId['above-avg-doctors'].title}</h2>
            <p className="text-xs text-[#52525B] mb-3">{byId['above-avg-doctors'].concept}</p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B]">
                  <th className="py-1.5 font-medium">Doctor</th>
                  <th className="py-1.5 font-medium text-right">Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['above-avg-doctors'].data.slice(0, 8).map((d) => (
                  <tr key={d.doctor_id}>
                    <td className="py-1.5">
                      <div className="font-medium text-[#18181B]">{d.doctor_name}</div>
                      <div className="text-[11px] text-[#52525B]">{d.dept_name}</div>
                    </td>
                    <td className="py-1.5 text-right font-mono text-[#0F766E]">
                      {d.completed_visits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {byId['repeat-patients'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 overflow-x-auto">
            <h2 className="text-lg font-serif text-[#18181B]">{byId['repeat-patients'].title}</h2>
            <p className="text-xs text-[#52525B] mb-3">{byId['repeat-patients'].concept}</p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B]">
                  <th className="py-1.5 font-medium">Patient</th>
                  <th className="py-1.5 font-medium text-right">Visits</th>
                  <th className="py-1.5 font-medium text-right">Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['repeat-patients'].data.slice(0, 8).map((p) => (
                  <tr key={p.patient_id}>
                    <td className="py-1.5">
                      <div className="font-medium text-[#18181B]">{p.full_name}</div>
                      <div className="text-[11px] font-mono text-[#52525B]">{p.mrn}</div>
                    </td>
                    <td className="py-1.5 text-right font-medium">{p.total_visits}</td>
                    <td className="py-1.5 text-right font-mono">{formatINR(p.lifetime_spend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {byId['top-medications'] && (
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 overflow-x-auto">
            <h2 className="text-lg font-serif text-[#18181B]">{byId['top-medications'].title}</h2>
            <p className="text-xs text-[#52525B] mb-3">{byId['top-medications'].concept}</p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[#52525B]">
                  <th className="py-1.5 font-medium">Medication</th>
                  <th className="py-1.5 font-medium text-right">Rx Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {byId['top-medications'].data.slice(0, 8).map((m, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5">
                      <div className="font-medium text-[#18181B]">{m.medication_name}</div>
                      <div className="text-[11px] text-[#52525B]">{m.dept_name}</div>
                    </td>
                    <td className="py-1.5 text-right font-mono text-[#0F766E]">
                      {m.prescription_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
