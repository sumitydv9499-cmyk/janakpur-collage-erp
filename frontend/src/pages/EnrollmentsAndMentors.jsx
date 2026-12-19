import { useState, useEffect, useCallback } from 'react';
import { ArrowUpRight, UserPlus, GraduationCap, Users } from 'lucide-react';
import { enrollmentApi, studentApi, teacherApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatDate } from '../utils/formatters';

export default function EnrollmentsAndMentors() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('enrollments');
  const [enrollments, setEnrollments] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteForm, setPromoteForm] = useState({ studentId: '', targetSemester: 6, academicYear: '2026-2027' });

  const [mentorOpen, setMentorOpen] = useState(false);
  const [mentorForm, setMentorForm] = useState({ studentId: '', teacherId: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [enrRes, mntRes, stuRes, tchRes] = await Promise.all([
        enrollmentApi.list(),
        enrollmentApi.mentors(),
        studentApi.list(),
        teacherApi.list(),
      ]);
      setEnrollments(enrRes.data || []);
      setMentors(mntRes.data || []);
      const stuList = stuRes.data || [];
      const tchList = tchRes.data || [];
      setStudents(stuList);
      setTeachers(tchList);
      if (stuList.length > 0 && !promoteForm.studentId) {
        setPromoteForm((p) => ({ ...p, studentId: stuList[0].studentId, targetSemester: Math.min(8, stuList[0].semester + 1) }));
        setMentorForm((m) => ({ ...m, studentId: stuList[0].studentId, teacherId: tchList[0]?.teacherId || '' }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load enrollment data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePromote = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await enrollmentApi.promote({
        studentId: promoteForm.studentId,
        targetSemester: Number(promoteForm.targetSemester),
        academicYear: promoteForm.academicYear,
      });
      toast.success(`Promoted ${promoteForm.studentId} to Semester ${promoteForm.targetSemester} (history preserved).`);
      setPromoteOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Promotion failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignMentor = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await enrollmentApi.assignMentor(mentorForm);
      toast.success('Mentor assigned successfully.');
      setMentorOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mentor assignment failed.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Enrollments, Promotions &amp; Mentors
          </h1>
          <p className="text-sm text-slate-500">
            Track historical semester enrollments, promote students, and assign faculty mentors
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPromoteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowUpRight className="h-4 w-4" />
            Promote Student
          </button>
          <button
            type="button"
            onClick={() => setMentorOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <UserPlus className="h-4 w-4" />
            Assign Mentor
          </button>
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setActiveTab('enrollments')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'enrollments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Enrollment History ({enrollments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mentors')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'mentors' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-4 w-4" />
          Mentor Assignments ({mentors.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading enrollment records..." />
        ) : activeTab === 'enrollments' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Course &amp; Dept</th>
                  <th className="px-4 py-3.5">Semester</th>
                  <th className="px-4 py-3.5">Academic Year</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Enrolled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{e.studentName}</p>
                      <p className="text-xs font-mono text-indigo-700">{e.studentId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{e.course}</p>
                      <p className="text-xs text-slate-400">{e.department}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">Sem {e.semester}</td>
                    <td className="px-4 py-3 text-slate-600">{e.academicYear}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          e.status === 'Enrolled'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(e.enrolledAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Assigned Mentor</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Notes</th>
                  <th className="px-4 py-3.5">Assigned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mentors.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{m.studentName}</p>
                      <p className="text-xs font-mono text-indigo-700">{m.studentId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{m.teacherName}</p>
                      <p className="text-xs font-mono text-slate-500">{m.teacherId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.department}</td>
                    <td className="px-4 py-3 text-slate-600">{m.notes || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(m.assignedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Promote Student Modal */}
      <Modal isOpen={promoteOpen} onClose={() => setPromoteOpen(false)} title="Promote Student" maxWidth="max-w-md">
        <form onSubmit={handlePromote} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student *</label>
            <select
              value={promoteForm.studentId}
              onChange={(e) => {
                const stu = students.find((s) => s.studentId === e.target.value);
                setPromoteForm({
                  ...promoteForm,
                  studentId: e.target.value,
                  targetSemester: stu ? Math.min(8, stu.semester + 1) : 2,
                });
              }}
              className={inputClass}
            >
              {students.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.studentId} — {s.fullName} (Current: Sem {s.semester})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Semester *</label>
              <input
                type="number"
                min="1"
                max="8"
                value={promoteForm.targetSemester}
                onChange={(e) => setPromoteForm({ ...promoteForm, targetSemester: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year</label>
              <input
                value={promoteForm.academicYear}
                onChange={(e) => setPromoteForm({ ...promoteForm, academicYear: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setPromoteOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {saving ? 'Promoting...' : 'Confirm Promotion'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Mentor Modal */}
      <Modal isOpen={mentorOpen} onClose={() => setMentorOpen(false)} title="Assign Faculty Mentor" maxWidth="max-w-md">
        <form onSubmit={handleAssignMentor} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student *</label>
            <select
              value={mentorForm.studentId}
              onChange={(e) => setMentorForm({ ...mentorForm, studentId: e.target.value })}
              className={inputClass}
            >
              {students.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.studentId} — {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Faculty Mentor *</label>
            <select
              value={mentorForm.teacherId}
              onChange={(e) => setMentorForm({ ...mentorForm, teacherId: e.target.value })}
              className={inputClass}
            >
              {teachers.map((t) => (
                <option key={t.teacherId} value={t.teacherId}>
                  {t.teacherId} — {t.fullName} ({t.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              value={mentorForm.notes}
              onChange={(e) => setMentorForm({ ...mentorForm, notes: e.target.value })}
              placeholder="Academic advisor notes"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setMentorOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {saving ? 'Assigning...' : 'Assign Mentor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
