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
import { Activity, Users, CalendarCheck, AlertCircle } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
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
    return <div className="py-16 text-sm text-[#52525B]">Loading hospital telemetry...</div>;
  }
  if (error) {
    return (
      <div className="border border-[#991B1B]/30 bg-white p-4 rounded-[4px] text-sm text-[#991B1B]">
        Failed to load overview: {error}
      </div>
    );
  }

  const { kpis, monthlyTrend, busiestDepartments, statusBreakdown } = data;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Clinical Operations Ledger
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            Hospital Overview
          </h1>
        </div>
        <p className="text-xs text-[#52525B]">
          15-Month Rolling Window · Live MySQL 8 Aggregation
        </p>
      </div>

      {/* Asymmetric KPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Feature Card (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.12em] text-[#52525B]">
                Gross Billed Revenue
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 border border-[#0F766E]/30 text-[#0F766E] rounded-[4px]">
                3NF Billing
              </span>
            </div>
            <div className="text-4xl sm:text-5xl font-serif text-[#18181B] mt-4">
              <CountUp value={kpis.total_revenue} prefix="₹" />
            </div>
            <p className="text-xs text-[#52525B] mt-2">
              Across {Number(kpis.completed_appointments).toLocaleString('en-IN')} completed consultations &amp; procedures
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E5E2DC] grid grid-cols-2 gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
                Avg Bill / Visit
              </span>
              <p className="text-lg font-medium text-[#18181B] mt-0.5">
                {formatINR(kpis.avg_bill_amount)}
              </p>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
                Upcoming Scheduled
              </span>
              <p className="text-lg font-medium text-[#0F766E] mt-0.5">
                <CountUp value={kpis.scheduled_appointments} />
              </p>
            </div>
          </div>
        </div>

        {/* Right 2x2 Asymmetric Grid (7 cols) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-[0.12em]">Registered Patients</span>
              <Users className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-3xl font-serif text-[#18181B] mt-3">
              <CountUp value={kpis.total_patients} />
            </div>
            <p className="text-xs text-[#52525B] mt-1">Unique MRN profiles</p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-[0.12em]">Total Appointments</span>
              <CalendarCheck className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-3xl font-serif text-[#18181B] mt-3">
              <CountUp value={kpis.total_appointments} />
            </div>
            <p className="text-xs text-[#52525B] mt-1">Past 15 months + scheduled</p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-[0.12em]">Active Specialists</span>
              <Activity className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-3xl font-serif text-[#18181B] mt-3">
              <CountUp value={kpis.active_doctors} />
            </div>
            <p className="text-xs text-[#52525B] mt-1">Across 8 clinical departments</p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-[0.12em]">No-Show Rate</span>
              <AlertCircle className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-3xl font-serif text-[#18181B] mt-3">
              <CountUp value={kpis.noshow_rate_pct} decimals={1} suffix="%" />
            </div>
            <p className="text-xs text-[#52525B] mt-1">Missed without prior cancellation</p>
          </div>
        </div>
      </div>

      {/* Charts Row (Asymmetric 7 : 5 split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Appointments Trend */}
        <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">Appointments Trend</h2>
              <p className="text-xs text-[#52525B]">Monthly total vs. completed consultations</p>
            </div>
            <span className="text-[11px] font-mono text-[#52525B]">GROUP BY YYYY-MM</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                  fillOpacity={0.08}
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

        {/* Busiest Departments */}
        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">Busiest Departments</h2>
              <p className="text-xs text-[#52525B]">Total appointment volume by unit</p>
            </div>
            <span className="text-[11px] font-mono text-[#52525B]">vw_department_summary</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={busiestDepartments}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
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
                  tick={{ fontSize: 11, fill: '#18181B', fontWeight: 500 }}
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

      {/* Status Breakdown Strip */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs uppercase tracking-[0.12em] text-[#52525B]">
            Appointment Outcome Distribution
          </span>
          <div className="flex flex-wrap gap-6">
            {statusBreakdown.map((item) => (
              <div key={item.status} className="flex items-baseline gap-2">
                <span className="text-xs text-[#52525B]">{item.status}</span>
                <span className="text-base font-medium text-[#18181B]">
                  {Number(item.count).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
