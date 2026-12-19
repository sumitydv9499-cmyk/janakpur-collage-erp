import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  UserCheck,
  CalendarCheck,
  Award,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { dashboardApi, noticeApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatRelativeTime, getStatusBadgeClass } from '../utils/formatters';

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [res, ntcRes] = await Promise.all([
        dashboardApi.teacher(),
        noticeApi.list().catch(() => ({ data: [] })),
      ]);
      setData(res.data);
      setNotices((ntcRes.data || []).slice(0, 3));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load teacher dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner label="Loading teacher dashboard..." />;
  if (!data) return null;

  const { summary, charts, recentStudents } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Dashboard</h1>
          <p className="text-sm text-slate-500">
            Student academic performance, attendance metrics, and recent updates
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-2xs"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={summary.totalStudents}
          subtitle="Across all departments"
          icon={GraduationCap}
          accent="indigo"
        />
        <StatCard
          title="Active Students"
          value={summary.activeStudents}
          subtitle="Currently attending"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Average Attendance"
          value={`${summary.averageAttendance}%`}
          subtitle="Overall attendance rate"
          icon={CalendarCheck}
          accent="sky"
        />
        <StatCard
          title="Average GPA"
          value={summary.averageGpa}
          subtitle="Out of 4.00 scale"
          icon={Award}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Students by Semester</h2>
          <p className="text-xs text-slate-500 mb-4">Enrollment across Semesters 1–8</p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.studentsBySemester}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Students by Department</h2>
          <p className="text-xs text-slate-500 mb-4">Departmental headcount</p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.studentsByDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.department || ''}
                />
                <Bar dataKey="count" name="Students" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Attendance Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Students grouped by attendance bracket</p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.attendanceDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Academic Performance</h2>
          <p className="text-xs text-slate-500 mb-4">GPA tier distribution across students</p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.academicPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="tier" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.tier} (${payload[0].payload.label})`
                      : ''
                  }
                />
                <Bar dataKey="count" name="Students" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Latest Notices */}
      {notices.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Latest News &amp; Notices</h2>
            <Link
              to="/notices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage / Publish
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {notices.map((n) => (
              <div key={n.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-500 line-clamp-1">{n.content}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {formatRelativeTime(n.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recently Added / Updated Students */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recently Added & Updated Students
          </h2>
          <Link
            to="/students"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Manage Students
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="table-wrapper">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Student ID</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Semester</th>
                <th className="px-4 py-3 font-semibold">GPA</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentStudents.map((stu) => (
                <tr key={stu.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                    {stu.studentId}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <Link to={`/students/${stu.id}`} className="hover:text-indigo-600">
                      {stu.fullName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{stu.department}</td>
                  <td className="px-4 py-3 text-slate-600">Sem {stu.semester}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{stu.gpa}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        stu.enrollmentStatus
                      )}`}
                    >
                      {stu.enrollmentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatRelativeTime(stu.updatedAt || stu.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
