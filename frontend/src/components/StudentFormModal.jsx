import { useState, useEffect } from 'react';
import Modal from './Modal';

const INITIAL_FORM = {
  studentId: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  gender: 'Male',
  dateOfBirth: '',
  address: '',
  department: 'Computer Science and Engineering',
  course: 'B.Tech Computer Science',
  semester: 1,
  admissionDate: new Date().toISOString().slice(0, 10),
  enrollmentStatus: 'Active',
  attendancePercentage: 85,
  gpa: 3.2,
  profileImage: '',
  loginPassword: '',
};

const COURSE_MAP = {
  'Computer Science and Engineering': 'B.Tech Computer Science',
  'Information Technology': 'B.Tech Information Technology',
  'Electronics and Communication': 'B.Tech Electronics & Comm.',
  'Mechanical Engineering': 'B.Tech Mechanical Engineering',
  'Civil Engineering': 'B.Tech Civil Engineering',
};

export default function StudentFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  departments = [],
  submitting = false,
  isAdmin = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          studentId: initialData.studentId || '',
          fullName: initialData.fullName || '',
          email: initialData.email || '',
          phoneNumber: initialData.phoneNumber || '',
          gender: initialData.gender || 'Male',
          dateOfBirth: initialData.dateOfBirth || '',
          address: initialData.address || '',
          department: initialData.department || departments[0]?.name || 'Computer Science and Engineering',
          course: initialData.course || '',
          semester: initialData.semester ?? 1,
          admissionDate: initialData.admissionDate || '',
          enrollmentStatus: initialData.enrollmentStatus || 'Active',
          attendancePercentage: initialData.attendancePercentage ?? 85,
          gpa: initialData.gpa ?? 3.2,
          profileImage: initialData.profileImage || '',
        });
      } else {
        const defaultDept = departments[0]?.name || 'Computer Science and Engineering';
        setForm({
          ...INITIAL_FORM,
          department: defaultDept,
          course: COURSE_MAP[defaultDept] || 'B.Tech',
        });
      }
      setErrors({});
    }
  }, [isOpen, initialData, departments]);

  const validate = () => {
    const next = {};
    if (!form.studentId.trim()) next.studentId = 'Student ID is required.';
    if (!form.fullName.trim() || form.fullName.trim().length < 2)
      next.fullName = 'Full Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Valid email is required.';
    if (!/^[+]?[\d\s()-]{7,20}$/.test(form.phoneNumber.trim()))
      next.phoneNumber = 'Valid phone number is required.';
    if (!form.dateOfBirth) next.dateOfBirth = 'Date of Birth is required.';
    if (!form.address.trim()) next.address = 'Address is required.';
    if (!form.department) next.department = 'Department is required.';
    if (!form.course.trim()) next.course = 'Course is required.';
    if (Number(form.semester) < 1 || Number(form.semester) > 8)
      next.semester = 'Semester must be 1–8.';
    if (!form.admissionDate) next.admissionDate = 'Admission Date is required.';
    if (Number(form.attendancePercentage) < 0 || Number(form.attendancePercentage) > 100)
      next.attendancePercentage = 'Attendance must be 0–100%.';
    if (Number(form.gpa) < 0 || Number(form.gpa) > 4)
      next.gpa = 'GPA must be 0.0–4.0.';
    if (!initialData && isAdmin && form.loginPassword && form.loginPassword.length < 6) {
      next.loginPassword = 'Login password must be at least 6 characters.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'department' && !initialData && COURSE_MAP[value]) {
        updated.course = COURSE_MAP[value];
      }
      return updated;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      semester: Number(form.semester),
      attendancePercentage: Number(form.attendancePercentage),
      gpa: Number(form.gpa),
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? `Edit Student — ${initialData.studentId}` : 'Add New Student'}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student ID *</label>
            <input
              type="text"
              value={form.studentId}
              onChange={(e) => handleChange('studentId', e.target.value)}
              placeholder="STU2026001"
              className={inputClass}
            />
            {errors.studentId && <p className="mt-1 text-xs text-rose-600">{errors.studentId}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder="Jane Doe"
              className={inputClass}
            />
            {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="jane.doe@sms.local"
              className={inputClass}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              value={form.phoneNumber}
              onChange={(e) => handleChange('phoneNumber', e.target.value)}
              placeholder="+1 (555) 301-1099"
              className={inputClass}
            />
            {errors.phoneNumber && <p className="mt-1 text-xs text-rose-600">{errors.phoneNumber}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
            <select
              value={form.gender}
              onChange={(e) => handleChange('gender', e.target.value)}
              className={inputClass}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => handleChange('dateOfBirth', e.target.value)}
              className={inputClass}
            />
            {errors.dateOfBirth && <p className="mt-1 text-xs text-rose-600">{errors.dateOfBirth}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="123 University Ave, Springfield"
              className={inputClass}
            />
            {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
            <select
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
              className={inputClass}
            >
              {(departments.length > 0
                ? departments.map((d) => d.name)
                : Object.keys(COURSE_MAP)
              ).map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Course *</label>
            <input
              type="text"
              value={form.course}
              onChange={(e) => handleChange('course', e.target.value)}
              placeholder="B.Tech Computer Science"
              className={inputClass}
            />
            {errors.course && <p className="mt-1 text-xs text-rose-600">{errors.course}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Semester *</label>
            <select
              value={form.semester}
              onChange={(e) => handleChange('semester', Number(e.target.value))}
              className={inputClass}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Date *</label>
            <input
              type="date"
              value={form.admissionDate}
              onChange={(e) => handleChange('admissionDate', e.target.value)}
              className={inputClass}
            />
            {errors.admissionDate && <p className="mt-1 text-xs text-rose-600">{errors.admissionDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Status *</label>
            <select
              value={form.enrollmentStatus}
              onChange={(e) => handleChange('enrollmentStatus', e.target.value)}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Attendance (%) *
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.attendancePercentage}
              onChange={(e) => handleChange('attendancePercentage', e.target.value)}
              className={inputClass}
            />
            {errors.attendancePercentage && (
              <p className="mt-1 text-xs text-rose-600">{errors.attendancePercentage}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GPA (0.0 – 4.0) *</label>
            <input
              type="number"
              min="0"
              max="4"
              step="0.01"
              value={form.gpa}
              onChange={(e) => handleChange('gpa', e.target.value)}
              className={inputClass}
            />
            {errors.gpa && <p className="mt-1 text-xs text-rose-600">{errors.gpa}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Profile Image URL (optional)
            </label>
            <input
              type="url"
              value={form.profileImage}
              onChange={(e) => handleChange('profileImage', e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          {!initialData && isAdmin && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Login Password (creates student portal login)
              </label>
              <input
                type="password"
                value={form.loginPassword || ''}
                onChange={(e) => handleChange('loginPassword', e.target.value)}
                placeholder="Min 6 characters (student can log in with Student ID or Email)"
                className={inputClass}
              />
              {errors.loginPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.loginPassword}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : initialData ? 'Update Student' : 'Create Student'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
