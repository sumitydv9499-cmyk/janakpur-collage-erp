import { useEffect, useState } from 'react';
import { Download, BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { dashboardApi, studentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Reports() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res =
          user?.role === 'admin' ? await dashboardApi.admin() : await dashboardApi.teacher();
        setStats(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load reports.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.role]);

  const handleExportCsv = async () => {
    try {
      const res = await studentApi.list();
      const rows = res.data || [];
      const headers = [
        'Student ID',
        'Full Name',
        'Email',
        'Department',
        'Course',
        'Semester',
        'GPA',
        'Attendance (%)',
        'Status',
        'Admission Date',
      ];
      const csvLines = [
        headers.join(','),
        ...rows.map((s) =>
          [
            s.studentId,
            `"${s.fullName}"`,
            s.email,
            `"${s.department}"`,
            `"${s.course}"`,
            s.semester,
            s.gpa,
            s.attendancePercentage,
            s.enrollmentStatus,
            s.admissionDate,
          ].join(',')
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `sms-students-report-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Exported student report CSV.');
    } catch {
      toast.error('Failed to export CSV.');
    }
  };

  if (loading) return <LoadingSpinner label="Generating academic reports..." />;
  if (!stats) return null;

  const deptStats = stats.charts?.studentsByDepartment || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic Reports</h1>
          <p className="text-sm text-slate-500">
            Departmental GPA, attendance benchmarks, and CSV data export
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          <Download className="h-4 w-4" />
          Export Students CSV
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Departmental Average Attendance & GPA
          </h2>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 4]}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <Tooltip
                labelFormatter={(_, payload) => payload?.[0]?.payload?.department || ''}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="avgAttendance"
                name="Avg Attendance (%)"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="avgGpa"
                name="Avg GPA"
                fill="#4f46e5"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Departmental summary" className="table-wrapper">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Code</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Total Students</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Average GPA</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Average Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptStats.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{d.department}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                    {d.shortName}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{d.count}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{d.avgGpa}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">{d.avgAttendance}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
