import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Award,
  Building2,
  BadgeCheck,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { dashboardApi, noticeApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { getInitials, getStatusBadgeClass, formatDate, formatRelativeTime } from '../utils/formatters';

const ATTENDANCE_COLORS = ['#10b981', '#e2e8f0'];

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    async function load() {
      try {
        const [res, ntcRes] = await Promise.all([
          dashboardApi.student(),
          noticeApi.list().catch(() => ({ data: [] })),
        ]);
        setData(res.data);
        setNotices((ntcRes.data || []).slice(0, 3));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load student dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your academic dashboard..." />;
  if (!data) return null;

  const { student, charts } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
        <p className="text-sm text-slate-500">
          Your personal academic overview, semester grades, and attendance analytics
        </p>
      </div>

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
              {getInitials(student.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900">{student.fullName}</h2>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                    student.enrollmentStatus
                  )}`}
                >
                  {student.enrollmentStatus}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                <span className="font-mono font-semibold text-indigo-700">{student.studentId}</span>
                {' · '}
                {student.email}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Admitted {formatDate(student.admissionDate)} · {student.course}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2">
              <p className="text-slate-500">Dept Avg GPA</p>
              <p className="font-bold text-slate-800 text-sm">{charts.benchmark.deptAvgGpa}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2">
              <p className="text-slate-500">Dept Avg Attendance</p>
              <p className="font-bold text-slate-800 text-sm">
                {charts.benchmark.deptAvgAttendance}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Department"
          value={student.department.split(' ')[0]}
          subtitle={student.department}
          icon={Building2}
          accent="indigo"
        />
        <StatCard
          title="Current Semester"
          value={`Semester ${student.semester}`}
          subtitle={student.course}
          icon={BookOpen}
          accent="sky"
        />
        <StatCard
          title="Attendance"
          value={`${student.attendancePercentage}%`}
          subtitle={
            student.attendancePercentage >= 75
              ? 'Meets 75% requirement'
              : 'Below 75% threshold'
          }
          icon={CalendarCheck}
          accent={student.attendancePercentage >= 75 ? 'emerald' : 'rose'}
        />
        <StatCard
          title="Cumulative GPA"
          value={student.gpa}
          subtitle="Out of 4.00 scale"
          icon={Award}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Academic Performance</h2>
          <p className="text-xs text-slate-500 mb-4">Semester-by-semester GPA progression</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.academicPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 4]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="gpa"
                  name="GPA"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Semester-wise Marks</h2>
          <p className="text-xs text-slate-500 mb-4">Percentage score per completed semester</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.semesterMarks}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="marks" name="Marks (%)" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Attendance Overview</h2>
          <p className="text-xs text-slate-500 mb-4">Present vs Absent ratio</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.attendanceOverview}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {charts.attendanceOverview.map((entry, idx) => (
                    <Cell key={entry.name} fill={ATTENDANCE_COLORS[idx % ATTENDANCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => `${val}%`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Latest Notices */}
      {notices.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4.5 w-4.5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Latest News &amp; Notices</h2>
            </div>
            <Link
              to="/notices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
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

      {/* Read-Only Notice */}
      <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <BadgeCheck className="h-4 w-4 text-sky-600 shrink-0" />
        <span>
          Your student account has read-only access. Contact your department advisor or administrator if any academic record needs correction.
        </span>
      </div>
    </div>
  );
}
