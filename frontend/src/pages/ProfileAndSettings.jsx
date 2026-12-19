import { useEffect, useState, useRef } from 'react';
import { Shield, Database, Camera, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dashboardApi, attendanceApi, examApi, authApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass, getInitials } from '../utils/formatters';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const profile = user?.studentProfile || user?.teacherProfile;
  const avatarUrl = user?.profileImage || profile?.profileImage || '';

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber || '');
  const [address, setAddress] = useState(profile?.address || '');

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhoneNumber(profile?.phoneNumber || '');
    setAddress(profile?.address || '');
  }, [user, profile]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await authApi.uploadProfilePhoto({ fileName: file.name, base64Data });
      await refreshUser();
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload profile picture.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile({
        fullName: user?.role === 'admin' ? fullName : undefined,
        phoneNumber: user?.role !== 'admin' ? phoneNumber : undefined,
        address: user?.role === 'student' ? address : undefined,
      });
      await refreshUser();
      toast.success('Profile details saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">
          Complete account, personal, and institutional details
        </p>
      </div>

      {/* Header Card with Photo Upload */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white overflow-hidden border border-slate-200">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user?.fullName} className="h-full w-full object-cover" />
                ) : (
                  getInitials(user?.fullName || user?.email)
                )}
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                title="Upload Profile Picture"
                aria-label="Upload Profile Picture"
                className="absolute -bottom-2 -right-2 rounded-full bg-white border border-slate-200 p-1.5 text-indigo-600 shadow-sm hover:bg-indigo-50"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">{user?.fullName}</h2>
              <p className="text-sm text-slate-500">
                {user?.email} · <span className="capitalize font-semibold text-indigo-700">{user?.role}</span>
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Camera className="h-3.5 w-3.5 text-indigo-600" />
                {uploading ? 'Uploading...' : 'Upload / Change Photo'}
              </button>
            </div>
          </div>
        </div>

        {/* All Account & Institutional Data */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-200 pt-5 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Account Username</dt>
            <dd className="font-mono font-semibold text-slate-800">{user?.username || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Account ID</dt>
            <dd className="font-mono text-slate-800">{user?.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role</dt>
            <dd className="capitalize font-semibold text-indigo-700">{user?.role}</dd>
          </div>

          {profile && (
            <>
              <div>
                <dt className="text-xs text-slate-500">Institutional ID</dt>
                <dd className="font-mono font-semibold text-indigo-700">
                  {profile.studentId || profile.teacherId}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Department</dt>
                <dd className="font-medium text-slate-800">{profile.department}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                      profile.enrollmentStatus || profile.employmentStatus
                    )}`}
                  >
                    {profile.enrollmentStatus || profile.employmentStatus}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Gender</dt>
                <dd className="text-slate-800">{profile.gender || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone Number</dt>
                <dd className="text-slate-800">{profile.phoneNumber || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {profile.admissionDate ? 'Admission Date' : 'Joining Date'}
                </dt>
                <dd className="text-slate-800">
                  {formatDate(profile.admissionDate || profile.joiningDate)}
                </dd>
              </div>
            </>
          )}

          {user?.role === 'student' && profile && (
            <>
              <div>
                <dt className="text-xs text-slate-500">Date of Birth</dt>
                <dd className="text-slate-800">{formatDate(profile.dateOfBirth)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Course &amp; Semester</dt>
                <dd className="text-slate-800">
                  {profile.course} · Semester {profile.semester}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">GPA &amp; Attendance</dt>
                <dd className="font-semibold text-slate-800">
                  GPA {profile.gpa} · {profile.attendancePercentage}% Attendance
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs text-slate-500">Address</dt>
                <dd className="text-slate-800">{profile.address || '—'}</dd>
              </div>
            </>
          )}

          {user?.role === 'teacher' && profile && (
            <>
              <div>
                <dt className="text-xs text-slate-500">Assigned Subject</dt>
                <dd className="text-slate-800">{profile.subject}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Qualification</dt>
                <dd className="text-slate-800">{profile.qualification}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      {/* Update Profile Form */}
      <form onSubmit={handleSaveContact} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Update Profile Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {user?.role === 'admin' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {user?.role === 'student' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Digital Student ID Card */}
      {user?.role === 'student' && profile && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 text-white shadow-md max-w-md">
          <div className="flex items-center justify-between border-b border-white/20 pb-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">
                Janakpur Collage
              </p>
              <p className="text-sm font-bold">Digital Student ID Card</p>
            </div>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
              {profile.enrollmentStatus}
            </span>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white/20 text-lg font-bold overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profile.fullName} className="h-full w-full object-cover" />
              ) : (
                getInitials(profile.fullName)
              )}
            </div>
            <div className="space-y-1 text-sm">
              <p className="text-lg font-bold">{profile.fullName}</p>
              <p className="font-mono text-xs text-indigo-100">ID: {profile.studentId}</p>
              <p className="text-xs text-indigo-100">{profile.course}</p>
              <p className="text-xs text-indigo-200">
                {profile.department} · Semester {profile.semester}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">System Settings</h1>
        <p className="text-sm text-slate-500">Environment, security, and local JSON persistence overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-indigo-600">
            <Shield className="h-5 w-5" />
            <h2 className="text-base font-semibold text-slate-900">Authentication & RBAC</h2>
          </div>
          <p className="text-sm text-slate-600">
            Signed in as <strong>{user?.email}</strong> with role{' '}
            <strong className="uppercase">{user?.role}</strong>. All API endpoints enforce JWT verification and role-based authorization on the Express backend.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-emerald-600">
            <Database className="h-5 w-5" />
            <h2 className="text-base font-semibold text-slate-900">Local JSON Persistence</h2>
          </div>
          <p className="text-sm text-slate-600">
            Records are stored atomically in local JSON files under <code>backend/data/</code> (<code>students.json</code>, <code>teachers.json</code>, <code>users.json</code>, <code>departments.json</code>, <code>activity.json</code>) and persist across restarts.
          </p>
        </div>
      </div>
    </div>
  );
}

export function StudentAcademicsPage({ mode = 'academics' }) {
  const [data, setData] = useState(null);
  const [attendanceSessions, setAttendanceSessions] = useState([]);
  const [examResults, setExamResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    Promise.all([
      dashboardApi.student(),
      mode === 'attendance' ? attendanceApi.myHistory() : Promise.resolve({ data: { sessions: [] } }),
      mode === 'academics' ? examApi.myMarks() : Promise.resolve({ data: [] }),
    ])
      .then(([dashRes, attRes, examRes]) => {
        setData(dashRes.data);
        setAttendanceSessions(attRes.data?.sessions || []);
        setExamResults(examRes.data || []);
      })
      .catch((err) => {
        const msg = err.response?.data?.message || 'Failed to load student records.';
        setError(msg);
        toast.error(msg);
      })
      .finally(() => setLoading(false));
  }, [mode]);

  if (loading) return <LoadingSpinner label="Loading your records..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const { student } = data;
  const history = student.academicHistory || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {mode === 'attendance' ? 'Attendance Record' : 'Academic Records'}
        </h1>
        <p className="text-sm text-slate-500">
          {student.studentId} · {student.department} · Semester {student.semester}
        </p>
      </div>

      {mode === 'attendance' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Overall Attendance Rate</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {student.attendancePercentage}%
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                student.attendancePercentage >= 75
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {student.attendancePercentage >= 75 ? 'Good Standing' : 'Action Needed (<75%)'}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                student.attendancePercentage >= 75 ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, student.attendancePercentage)}%` }}
            />
          </div>

          {attendanceSessions.length > 0 && (
            <div className="pt-4 border-t border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Recent Class Attendance Log
              </h2>
              <div className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Date</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Subject</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Faculty</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceSessions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2.5 text-slate-700">{formatDate(s.date)}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-900">{s.subject}</td>
                        <td className="px-3 py-2.5 text-slate-500">{s.takenByName}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              s.status === 'Present'
                                ? 'bg-emerald-50 text-emerald-700'
                                : s.status === 'Late'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Semester academic history" className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3.5 font-semibold">Semester</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">Credits</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">Marks (%)</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((row) => (
                  <tr key={row.semester} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{row.semester}</td>
                    <td className="px-4 py-3 text-slate-600">{row.credits}</td>
                    <td className="px-4 py-3 text-slate-700">{row.marks}%</td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">{row.gpa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {examResults.length > 0 && (
            <div className="border-t border-slate-200 p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Published Examination Results
              </h2>
              <div className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Exam</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Subject</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Date</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Score</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {examResults.map((ex) => (
                      <tr key={ex.id}>
                        <td className="px-3 py-2.5 font-medium text-slate-900">
                          {ex.examName} <span className="text-xs text-slate-400">({ex.examType})</span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{ex.subject}</td>
                        <td className="px-3 py-2.5 text-slate-500">{formatDate(ex.examDate)}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">
                          {ex.marksObtained}/{ex.maxMarks} ({ex.percentage}%)
                        </td>
                        <td className="px-3 py-2.5 font-bold text-indigo-700">{ex.grade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
