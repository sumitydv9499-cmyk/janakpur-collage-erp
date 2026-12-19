import { useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  Building2,
  UserCheck,
  UserX,
  Activity,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { dashboardApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatRelativeTime } from '../utils/formatters';

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await dashboardApi.admin();
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin analytics..." />;
  if (!data) return null;

  const { summary, charts, recentActivity } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time university overview, enrollment analytics, and system activity
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-2xs"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Students"
          value={summary.totalStudents}
          subtitle={`Avg GPA ${summary.averageGpa}`}
          icon={GraduationCap}
          accent="indigo"
        />
        <StatCard
          title="Total Teachers"
          value={summary.totalTeachers}
          subtitle="Faculty members"
          icon={Users}
          accent="violet"
        />
        <StatCard
          title="Departments"
          value={summary.totalDepartments}
          subtitle="Academic divisions"
          icon={Building2}
          accent="sky"
        />
        <StatCard
          title="Active Students"
          value={summary.activeStudents}
          subtitle="Currently enrolled"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Inactive / Other"
          value={summary.inactiveStudents}
          subtitle="Inactive, Graduated, Suspended"
          icon={UserX}
          accent="amber"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Students by Department</h2>
          <p className="text-xs text-slate-500 mb-4">Headcount distribution across departments</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.studentsByDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value) => [value, 'Students']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.department || ''}
                />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Students by Semester</h2>
          <p className="text-xs text-slate-500 mb-4">Distribution from Semester 1 to 8</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.studentsBySemester}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Gender Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Student demographic breakdown</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.genderDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {charts.genderDistribution.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Enrollment Status</h2>
          <p className="text-xs text-slate-500 mb-4">Active vs non-active status</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={3}
                  label
                >
                  {charts.statusDistribution.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[(index + 1) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Enrollment Trends</h2>
          <p className="text-xs text-slate-500 mb-4">Cumulative admissions over time</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.enrollmentTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  name="Total Enrolled"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Recent System Activity</h2>
        </div>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500">No recent activity recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentActivity.map((act) => {
              const badge =
                act.action === 'CREATED'
                  ? 'bg-emerald-50 text-emerald-700'
                  : act.action === 'UPDATED'
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-rose-50 text-rose-700';

              return (
                <li key={act.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start sm:items-center gap-3">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${badge}`}>
                      {act.action}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{act.details}</p>
                      <p className="text-xs text-slate-500">
                        By {act.actorName} ({act.actorRole})
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">
                    {formatRelativeTime(act.timestamp)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
