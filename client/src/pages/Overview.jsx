import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../api';
import CountUp from '../components/CountUp';

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/overview')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-sm text-[#52525B]">Loading overview...</div>;
  }
  if (error) {
    return (
      <div className="border border-[#991B1B]/30 bg-white p-4 rounded-[4px] text-sm text-[#991B1B]">
        Failed to load overview: {error}
      </div>
    );
  }

  const { kpis, monthlyTrend, busiestDepartments } = data;

  return (
    <div className="space-y-10">
      {/* Minimal Header */}
      <div className="border-b border-[#E5E2DC] pb-5">
        <h1 className="text-4xl font-serif text-[#18181B]">Overview</h1>
        <p className="text-sm text-[#52525B] mt-1">
          A clear snapshot of patients, appointments, and department activity.
        </p>
      </div>

      {/* Clean 4-Card KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <span className="text-xs uppercase tracking-wider text-[#52525B]">Total Revenue</span>
          <div className="text-3xl font-serif text-[#18181B] mt-3">
            <CountUp value={kpis.total_revenue} prefix="₹" />
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <span className="text-xs uppercase tracking-wider text-[#52525B]">Patients</span>
          <div className="text-3xl font-serif text-[#18181B] mt-3">
            <CountUp value={kpis.total_patients} />
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <span className="text-xs uppercase tracking-wider text-[#52525B]">Appointments</span>
          <div className="text-3xl font-serif text-[#18181B] mt-3">
            <CountUp value={kpis.total_appointments} />
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <span className="text-xs uppercase tracking-wider text-[#52525B]">No-Show Rate</span>
          <div className="text-3xl font-serif text-[#0F766E] mt-3">
            <CountUp value={kpis.noshow_rate_pct} decimals={1} suffix="%" />
          </div>
        </div>
      </div>

      {/* Two Spacious Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <h2 className="text-xl font-serif text-[#18181B] mb-6">Monthly Appointments</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#EFECE6" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#52525B' }}
                  axisLine={{ stroke: '#E5E2DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#52525B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E2DC',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke="#0F766E"
                  strokeWidth={2}
                  fill="#0F766E"
                  fillOpacity={0.07}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#18181B"
                  strokeWidth={1.5}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <h2 className="text-xl font-serif text-[#18181B] mb-6">By Department</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={busiestDepartments}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} stroke="#EFECE6" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#52525B' }}
                  axisLine={{ stroke: '#E5E2DC' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="dept_code"
                  width={48}
                  tick={{ fontSize: 11, fill: '#18181B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E2DC',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="total_appointments"
                  name="Appointments"
                  fill="#0F766E"
                  radius={[0, 3, 3, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
