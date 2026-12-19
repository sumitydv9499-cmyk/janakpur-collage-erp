import { useState, useEffect } from 'react';
import Modal from './Modal';

const INITIAL_FORM = {
  teacherId: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  gender: 'Male',
  department: 'Computer Science and Engineering',
  subject: '',
  qualification: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentStatus: 'Active',
  loginPassword: '',
};

export default function TeacherFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  departments = [],
  submitting = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          teacherId: initialData.teacherId || '',
          fullName: initialData.fullName || '',
          email: initialData.email || '',
          phoneNumber: initialData.phoneNumber || '',
          gender: initialData.gender || 'Male',
          department:
            initialData.department || departments[0]?.name || 'Computer Science and Engineering',
          subject: initialData.subject || '',
          qualification: initialData.qualification || '',
          joiningDate: initialData.joiningDate || '',
          employmentStatus: initialData.employmentStatus || 'Active',
        });
      } else {
        setForm({
          ...INITIAL_FORM,
          department: departments[0]?.name || 'Computer Science and Engineering',
        });
      }
      setErrors({});
    }
  }, [isOpen, initialData, departments]);

  const validate = () => {
    const next = {};
    if (!form.teacherId.trim()) next.teacherId = 'Teacher ID is required.';
    if (!form.fullName.trim() || form.fullName.trim().length < 2)
      next.fullName = 'Full Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Valid email is required.';
    if (!/^[+]?[\d\s()-]{7,20}$/.test(form.phoneNumber.trim()))
      next.phoneNumber = 'Valid phone number is required.';
    if (!form.subject.trim()) next.subject = 'Subject is required.';
    if (!form.qualification.trim()) next.qualification = 'Qualification is required.';
    if (!form.joiningDate) next.joiningDate = 'Joining Date is required.';
    if (!initialData && form.loginPassword && form.loginPassword.length < 6) {
      next.loginPassword = 'Login password must be at least 6 characters.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? `Edit Teacher — ${initialData.teacherId}` : 'Add New Teacher'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher ID *</label>
            <input
              type="text"
              value={form.teacherId}
              onChange={(e) => handleChange('teacherId', e.target.value)}
              placeholder="TCH1006"
              className={inputClass}
            />
            {errors.teacherId && <p className="mt-1 text-xs text-rose-600">{errors.teacherId}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder="Dr. Alan Turing"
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
              placeholder="alan.turing@sms.local"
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
              placeholder="+1 (555) 210-4409"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
            <select
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
              className={inputClass}
            >
              {(departments.length > 0
                ? departments.map((d) => d.name)
                : [
                    'Computer Science and Engineering',
                    'Information Technology',
                    'Electronics and Communication',
                    'Mechanical Engineering',
                    'Civil Engineering',
                  ]
              ).map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => handleChange('subject', e.target.value)}
              placeholder="Theory of Computation"
              className={inputClass}
            />
            {errors.subject && <p className="mt-1 text-xs text-rose-600">{errors.subject}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Qualification *</label>
            <input
              type="text"
              value={form.qualification}
              onChange={(e) => handleChange('qualification', e.target.value)}
              placeholder="Ph.D. in Computer Science"
              className={inputClass}
            />
            {errors.qualification && (
              <p className="mt-1 text-xs text-rose-600">{errors.qualification}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Joining Date *</label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e) => handleChange('joiningDate', e.target.value)}
              className={inputClass}
            />
            {errors.joiningDate && <p className="mt-1 text-xs text-rose-600">{errors.joiningDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Employment Status *
            </label>
            <select
              value={form.employmentStatus}
              onChange={(e) => handleChange('employmentStatus', e.target.value)}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {!initialData && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Login Password (creates teacher portal login)
              </label>
              <input
                type="password"
                value={form.loginPassword || ''}
                onChange={(e) => handleChange('loginPassword', e.target.value)}
                placeholder="Min 6 characters (teacher can log in with Teacher ID or Email)"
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
            {submitting ? 'Saving...' : initialData ? 'Update Teacher' : 'Create Teacher'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
