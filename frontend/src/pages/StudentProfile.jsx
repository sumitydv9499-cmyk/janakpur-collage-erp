import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building2,
  BookOpen,
  Award,
  CalendarCheck,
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
import { studentApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getInitials, getStatusBadgeClass } from '../utils/formatters';

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await studentApi.get(id);
        setStudent(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to load student profile.');
        navigate(-1);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading student profile..." />;
  if (!student) return null;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Profile Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
              {getInitials(student.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">{student.fullName}</h1>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                    student.enrollmentStatus
                  )}`}
                >
                  {student.enrollmentStatus}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                <span className="font-mono font-semibold text-indigo-700">{student.studentId}</span>
                {' · '}
                {student.department}
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-center">
              <p className="text-xs font-medium text-indigo-700">GPA</p>
              <p className="text-xl font-bold text-indigo-900">{student.gpa}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-center">
              <p className="text-xs font-medium text-emerald-700">Attendance</p>
              <p className="text-xl font-bold text-emerald-900">{student.attendancePercentage}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Personal Information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="font-medium text-slate-800">{student.email}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd className="font-medium text-slate-800">{student.phoneNumber}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Date of Birth / Gender</dt>
                <dd className="font-medium text-slate-800">
                  {formatDate(student.dateOfBirth)} · {student.gender}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Address</dt>
                <dd className="font-medium text-slate-800">{student.address}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Academic Details</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Building2 className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Department</dt>
                <dd className="font-medium text-slate-800">{student.department}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BookOpen className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Course & Semester</dt>
                <dd className="font-medium text-slate-800">
                  {student.course} · Semester {student.semester}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarCheck className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Admission Date</dt>
                <dd className="font-medium text-slate-800">{formatDate(student.admissionDate)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Award className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-xs text-slate-500">Standing</dt>
                <dd className="font-medium text-slate-800">
                  GPA {student.gpa} / 4.00 · Attendance {student.attendancePercentage}%
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Semester Marks</h2>
          <p className="text-xs text-slate-500 mb-4">Historical academic trajectory</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={student.academicHistory || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="marks" name="Marks (%)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
