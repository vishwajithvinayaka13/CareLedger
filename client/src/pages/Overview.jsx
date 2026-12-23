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
import {
  Users,
  CalendarCheck,
  Stethoscope,
  AlertCircle,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import CountUp from '../components/CountUp';

const STATUS_COLORS = {
  Completed: '#0F766E',
  Scheduled: '#18181B',
  Cancelled: '#A1A1AA',
  'No-Show': '#D6D3CD',
};

export default function Overview({ user, onNavigate }) {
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

  const { kpis, monthlyTrend, busiestDepartments, statusBreakdown } = data;
  const totalForBar =
    statusBreakdown.reduce((sum, item) => sum + Number(item.count || 0), 0) || 1;
  const completionRate =
    kpis.total_appointments > 0
      ? ((kpis.completed_appointments / kpis.total_appointments) * 100).toFixed(1)
      : '0.0';
  const firstName = user?.full_name
    ? user.full_name.replace(/^Dr\.\s*/, '').split(' ')[0]
    : 'there';

  return (
    <div className="space-y-8">
      {/* Header with Greeting & Quick Actions */}
      <div className="border-b border-[#E5E2DC] pb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Welcome back, {firstName}
          </p>
          <h1 className="text-4xl font-serif text-[#18181B] mt-1">
            Hospital Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate && onNavigate('appointments')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium bg-[#0F766E] text-white rounded-[4px] hover:bg-[#0D625B] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Book Appointment
          </button>
          <button
            onClick={() => onNavigate && onNavigate('patients')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium bg-white border border-[#E5E2DC] text-[#18181B] rounded-[4px] hover:border-[#18181B] transition-colors"
          >
            View Patients
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editorial Asymmetric KPI Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Hero Revenue Card */}
        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] border-t-2 border-t-[#0F766E] rounded-[4px] p-7 flex flex-col justify-between">
          <div>
            <span className="text-xs uppercase tracking-[0.14em] text-[#52525B]">
              Total Billed Revenue
            </span>
            <div className="text-5xl font-serif text-[#18181B] mt-4">
              <CountUp value={kpis.total_revenue} prefix="₹" />
            </div>
            <p className="text-xs text-[#52525B] mt-2">
              Generated from {Number(kpis.completed_appointments).toLocaleString('en-IN')} completed consultations &amp; procedures
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-[#E5E2DC] space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
                  Avg Bill / Visit
                </span>
                <p className="text-xl font-serif text-[#18181B] mt-0.5">
                  {formatINR(kpis.avg_bill_amount)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#52525B]">
                  Upcoming Scheduled
                </span>
                <p className="text-xl font-serif text-[#0F766E] mt-0.5">
                  <CountUp value={kpis.scheduled_appointments} />
                </p>
              </div>
            </div>

            {/* Proportional Status Bar */}
            <div>
              <div className="h-2 w-full rounded-[4px] overflow-hidden flex bg-[#F2EFEA]">
                {statusBreakdown.map((item) => {
                  const pct = (item.count / totalForBar) * 100;
                  return (
                    <div
                      key={item.status}
                      title={`${item.status}: ${item.count}`}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: STATUS_COLORS[item.status] || '#A1A1AA',
                      }}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-[#52525B]">
                {statusBreakdown.map((item) => (
                  <span key={item.status} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: STATUS_COLORS[item.status] || '#A1A1AA' }}
                    />
                    {item.status} ({item.count})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right 2x2 KPI Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-wider">Patients</span>
              <Users className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-4xl font-serif text-[#18181B] mt-4">
              <CountUp value={kpis.total_patients} />
            </div>
            <p className="text-xs text-[#52525B] mt-2">Registered patient profiles</p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-wider">Appointments</span>
              <CalendarCheck className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-4xl font-serif text-[#18181B] mt-4">
              <CountUp value={kpis.total_appointments} />
            </div>
            <p className="text-xs text-[#52525B] mt-2">
              {completionRate}% completed overall
            </p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-wider">Active Doctors</span>
              <Stethoscope className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-4xl font-serif text-[#18181B] mt-4">
              <CountUp value={kpis.active_doctors} />
            </div>
            <p className="text-xs text-[#52525B] mt-2">Across 8 departments</p>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="text-xs uppercase tracking-wider">No-Show Rate</span>
              <AlertCircle className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="text-4xl font-serif text-[#0F766E] mt-4">
              <CountUp value={kpis.noshow_rate_pct} decimals={1} suffix="%" />
            </div>
            <p className="text-xs text-[#52525B] mt-2">Missed without cancellation</p>
          </div>
        </div>
      </div>

      {/* Full-Width Monthly Appointments Chart */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-serif text-[#18181B]">Monthly Appointments</h2>
            <p className="text-xs text-[#52525B]">Total scheduled volume vs. completed visits</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#0F766E] inline-block" /> Total
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#18181B] inline-block" /> Completed
            </span>
          </div>
        </div>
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

      {/* Bottom 2-Column Row: By Department + Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">By Department</h2>
              <p className="text-xs text-[#52525B]">Appointment volume across hospital units</p>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('doctors')}
              className="text-xs text-[#0F766E] hover:underline"
            >
              View doctors
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={busiestDepartments}
                layout="vertical"
                margin={{ top: 0, right: 18, left: 8, bottom: 0 }}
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

        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-[4px] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-serif text-[#18181B]">Status Breakdown</h2>
            <p className="text-xs text-[#52525B] mb-6">
              Distribution of all recorded appointments
            </p>
            <div className="space-y-4">
              {statusBreakdown.map((item) => {
                const pct = ((item.count / totalForBar) * 100).toFixed(1);
                return (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#18181B]">{item.status}</span>
                      <span className="font-mono text-[#52525B]">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#F2EFEA] rounded-[4px] overflow-hidden">
                      <div
                        className="h-full rounded-[4px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: STATUS_COLORS[item.status] || '#A1A1AA',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onNavigate && onNavigate('insights')}
            className="mt-6 pt-4 border-t border-[#E5E2DC] inline-flex items-center justify-between text-xs text-[#0F766E] hover:underline"
          >
            <span>Explore detailed analytics in Insights</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
