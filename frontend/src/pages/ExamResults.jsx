import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Printer,
  Download,
} from 'lucide-react';
import { resultApi, studentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { getInitials } from '../utils/formatters';

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];

const EMPTY_SUBJECT = { subjectCode: '', subjectTitle: '', credit: 4, grade: 'A' };

export default function ExamResults() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Marksheet Viewer
  const [viewingResult, setViewingResult] = useState(null);

  // Admin Create/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    semester: 5,
    className: '',
    examTitle: '',
    fatherName: '',
    motherName: '',
    cgpa: '',
    cumulativeCredits: '',
    published: true,
    subjects: [{ ...EMPTY_SUBJECT }],
  });
  const [saving, setSaving] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await resultApi.list();
      setResults(res.data || []);
      if (isAdmin) {
        const stuRes = await studentApi.list();
        setStudents(stuRes.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load examination results.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingResult(null);
    const firstStu = students[0];
    setForm({
      studentId: firstStu?.studentId || '',
      semester: firstStu?.semester || 5,
      className: firstStu
        ? `${firstStu.course} (${firstStu.department}) SEM ${firstStu.semester}`
        : '',
      examTitle: firstStu
        ? `${firstStu.course} (${firstStu.department}) SEM ${firstStu.semester} EXAMINATION 2026-27`
        : '',
      fatherName: '',
      motherName: '',
      cgpa: '',
      cumulativeCredits: '',
      published: true,
      subjects: [{ ...EMPTY_SUBJECT }],
    });
    setFormOpen(true);
  };

  const openEditModal = (res) => {
    setEditingResult(res);
    setForm({
      studentId: res.studentId,
      semester: res.semester,
      className: res.className,
      examTitle: res.examTitle,
      fatherName: res.fatherName === '—' ? '' : res.fatherName || '',
      motherName: res.motherName === '—' ? '' : res.motherName || '',
      cgpa: res.cgpa ?? '',
      cumulativeCredits: res.cumulativeCredits ?? '',
      published: res.published,
      subjects: res.subjects.map((s) => ({
        subjectCode: s.subjectCode,
        subjectTitle: s.subjectTitle,
        credit: s.credit,
        grade: s.grade,
      })),
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        semester: Number(form.semester),
        subjects: form.subjects.map((s) => ({
          ...s,
          credit: Number(s.credit),
        })),
      };
      if (editingResult) {
        await resultApi.update(editingResult.id, payload);
        toast.success('Examination result updated.');
      } else {
        await resultApi.create(payload);
        toast.success('Examination result created.');
      }
      setFormOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save examination result.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item) => {
    try {
      await resultApi.togglePublish(item.id, !item.published);
      toast.success(`Result ${item.published ? 'unpublished' : 'published'}.`);
      loadAll();
    } catch {
      toast.error('Failed to update publication status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resultApi.remove(deleteTarget.id);
      toast.success('Examination result deleted.');
      setDeleteTarget(null);
      loadAll();
    } catch {
      toast.error('Failed to delete result.');
    } finally {
      setDeleting(false);
    }
  };

  const updateSubjectRow = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.subjects];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, subjects: next };
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Header matching Screenshot 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sky-600">
          <GraduationCap className="h-6 w-6" />
          <h1 className="text-xl font-semibold text-sky-600">Examination Results</h1>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Result
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Back
          </button>
        </div>
      </div>

      {/* Results Table matching Screenshot 1 */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading examination results..." />
        ) : results.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            No published examination results available yet.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-sky-50/80 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold border-r border-slate-200 w-14">Sr</th>
                  {isAdmin && (
                    <th className="px-3.5 py-2.5 font-semibold border-r border-slate-200">Student</th>
                  )}
                  <th className="px-3.5 py-2.5 font-semibold border-r border-slate-200">Class</th>
                  <th className="px-3.5 py-2.5 font-semibold border-r border-slate-200">Exam Title</th>
                  {isAdmin && (
                    <th className="px-3.5 py-2.5 font-semibold border-r border-slate-200">Status</th>
                  )}
                  <th className="px-3.5 py-2.5 font-semibold text-center">Attachments</th>
                  {isAdmin && (
                    <th className="px-3.5 py-2.5 font-semibold text-right border-l border-slate-200">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {results.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2.5 border-r border-slate-200 text-slate-700">
                      {idx + 1}
                    </td>
                    {isAdmin && (
                      <td className="px-3.5 py-2.5 border-r border-slate-200">
                        <p className="font-semibold text-slate-900">{r.studentName}</p>
                        <p className="text-xs font-mono text-indigo-700">{r.studentId}</p>
                      </td>
                    )}
                    <td className="px-3.5 py-2.5 border-r border-slate-200 text-slate-700">
                      {r.className}
                    </td>
                    <td className="px-3.5 py-2.5 border-r border-slate-200 text-slate-700">
                      {r.examTitle}
                    </td>
                    {isAdmin && (
                      <td className="px-3.5 py-2.5 border-r border-slate-200 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.published
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {r.published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                    )}
                    <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingResult(r)}
                        className="inline-flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 font-medium"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Result
                      </button>
                    </td>
                    {isAdmin && (
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap border-l border-slate-200">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(r)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title={r.published ? 'Unpublish' : 'Publish'}
                        >
                          {r.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                          aria-label="Edit result"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete result"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Provisional Statement of Grades/Marks Modal (Screenshot 2) */}
      <Modal
        isOpen={Boolean(viewingResult)}
        onClose={() => setViewingResult(null)}
        title="Provisional Statement of Grades / Marks"
        maxWidth="max-w-4xl"
      >
        {viewingResult && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
            </div>

            <div id="printable-marksheet" className="border border-slate-300 bg-white p-6 text-slate-900 space-y-4">
              {/* University Header */}
              <div className="text-center space-y-1">
                <div className="flex items-center justify-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white">
                    <GraduationCap className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Janakpur Collage</h2>
                    <p className="text-xs font-semibold text-slate-700">
                      Academic Campus, Sector-17, University Expressway
                    </p>
                  </div>
                </div>
                <p className="text-sm font-bold uppercase pt-2">
                  PROVISIONAL STATEMENT OF GRADES/MARKS
                </p>
                <p className="text-xs font-bold uppercase">{viewingResult.examTitle}</p>
              </div>

              {/* Student Details Table + Photo */}
              <table className="w-full border-collapse border border-slate-400 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold w-48">NAME :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 uppercase font-medium">
                      {viewingResult.studentName}
                    </td>
                    <td rowSpan={7} className="border border-slate-300 p-2 w-28 text-center align-middle">
                      <div className="mx-auto flex h-24 w-20 items-center justify-center rounded border border-slate-300 bg-slate-100 text-lg font-bold text-indigo-700">
                        {getInitials(viewingResult.studentName)}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      FATHER&apos;S/HUSBAND NAME :
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{viewingResult.fatherName}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">MOTHER NAME :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{viewingResult.motherName}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">ENROLLMENT NO. :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-mono">{viewingResult.enrollmentNo}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">ROLL NO. :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-mono">{viewingResult.rollNo}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">COURSE :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{viewingResult.course}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      BRANCH/SPECIALIZATION :
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{viewingResult.branch}</td>
                  </tr>
                </tbody>
              </table>

              {/* Subject Grades Table */}
              <table className="w-full border-collapse border border-slate-800 text-xs">
                <thead>
                  <tr className="bg-slate-50 text-center font-bold">
                    <th className="border border-slate-800 px-2 py-2">Subject Code</th>
                    <th className="border border-slate-800 px-2 py-2 text-left">Subject Title</th>
                    <th className="border border-slate-800 px-2 py-2">Credit (C)</th>
                    <th className="border border-slate-800 px-2 py-2">Grade</th>
                    <th className="border border-slate-800 px-2 py-2">Grade Point (GP)</th>
                    <th className="border border-slate-800 px-2 py-2">Credit Grade Point (C x GP)</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingResult.subjects.map((sub, i) => (
                    <tr key={`${sub.subjectCode}-${i}`}>
                      <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">
                        {sub.subjectCode}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5">{sub.subjectTitle}</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">
                        {Number(sub.credit).toFixed(2)}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">
                        {sub.grade}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">
                        {Number(sub.gradePoint).toFixed(2)}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">
                        {Number(sub.creditGradePoint).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* SGPA / CGPA Summary */}
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">ΣC :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-bold">{viewingResult.totalCredits}</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">ΣC×GP :</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-bold">{viewingResult.totalCreditPoints}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-semibold">RESULT :</td>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-bold">{viewingResult.resultStatus}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      ΣC×GP / ΣC = Semester Grade Point Average (SGPA) :
                    </td>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-bold">{viewingResult.sgpa}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-semibold">CGPA :</td>
                    <td colSpan={2} className="border border-slate-300 px-2.5 py-1.5 font-bold">{viewingResult.cgpa}</td>
                  </tr>
                </tbody>
              </table>

              <p className="text-xs italic">
                Unclear Subject Code : <span className="font-semibold not-italic">{viewingResult.unclearSubjectCodes || 'None'}</span>
              </p>

              {/* Overall Credits & Division Box */}
              <table className="w-full border-collapse border border-slate-300 text-xs text-center">
                <thead>
                  <tr className="bg-slate-50 font-semibold">
                    <th className="border border-slate-300 px-2 py-2">TOTAL CREDITS</th>
                    <th className="border border-slate-300 px-2 py-2">CGPA</th>
                    <th className="border border-slate-300 px-2 py-2">EQUIVALENT PERCENTAGE</th>
                    <th className="border border-slate-300 px-2 py-2">FINAL RESULT</th>
                    <th className="border border-slate-300 px-2 py-2">DIVISION</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-2 py-2 font-semibold">{viewingResult.cumulativeCredits}</td>
                    <td className="border border-slate-300 px-2 py-2 font-semibold">{viewingResult.cgpa}</td>
                    <td className="border border-slate-300 px-2 py-2 font-semibold">{viewingResult.equivalentPercentage}</td>
                    <td className="border border-slate-300 px-2 py-2 font-semibold">{viewingResult.resultStatus}</td>
                    <td className="border border-slate-300 px-2 py-2 font-semibold">{viewingResult.division}</td>
                  </tr>
                </tbody>
              </table>

              {/* Instructions Footer */}
              <div className="pt-2 space-y-1 text-[11px] text-slate-700 leading-relaxed">
                <p className="text-center font-bold text-xs uppercase pb-1">INSTRUCTION TO THE STUDENTS</p>
                <p>1. University does not own responsibility for any inadvertent printing error; records of the Examination Section are final.</p>
                <p>2. In case of any discrepancy in Enrollment No., Name, Course, Branch, or Subject Title, submit an application to the Examination Section within 7 working days.</p>
                <p>3. Students can apply for scrutiny/rechecking within 15 days of declaration of result.</p>
                <p>4. Fail / ATKT candidates should contact the Registrar / CoE Office for supplementary examination registration.</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Admin Create / Edit Result Modal */}
      {isAdmin && (
        <Modal
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          title={editingResult ? 'Edit Examination Result' : 'Add Examination Result'}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  disabled={Boolean(editingResult)}
                  value={form.studentId}
                  onChange={(e) => {
                    const stu = students.find((s) => s.studentId === e.target.value);
                    setForm({
                      ...form,
                      studentId: e.target.value,
                      semester: stu?.semester || form.semester,
                      className: stu ? `${stu.course} (${stu.department}) SEM ${stu.semester}` : form.className,
                    });
                  }}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Semester *</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  required
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.published ? 'true' : 'false'}
                  onChange={(e) => setForm({ ...form, published: e.target.value === 'true' })}
                  className={inputClass}
                >
                  <option value="true">Published (Visible to Student)</option>
                  <option value="false">Draft (Admin Only)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Class *</label>
                <input
                  required
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  placeholder="B.Tech (Computer Science & Engineering) V SEM"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Title *</label>
                <input
                  required
                  value={form.examTitle}
                  onChange={(e) => setForm({ ...form, examTitle: e.target.value })}
                  placeholder="B.Tech V SEM EXAMINATION 2026-27"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Father&apos;s Name</label>
                <input
                  value={form.fatherName}
                  onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mother&apos;s Name</label>
                <input
                  value={form.motherName}
                  onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Subject Grades *</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      subjects: [...prev.subjects, { ...EMPTY_SUBJECT }],
                    }))
                  }
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  + Add Subject
                </button>
              </div>
              {form.subjects.map((sub, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    required
                    placeholder="Code"
                    value={sub.subjectCode}
                    onChange={(e) => updateSubjectRow(idx, 'subjectCode', e.target.value)}
                    className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    required
                    placeholder="Subject Title"
                    value={sub.subjectTitle}
                    onChange={(e) => updateSubjectRow(idx, 'subjectTitle', e.target.value)}
                    className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    placeholder="Credit"
                    value={sub.credit}
                    onChange={(e) => updateSubjectRow(idx, 'credit', e.target.value)}
                    className="col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={sub.grade}
                    onChange={(e) => updateSubjectRow(idx, 'grade', e.target.value)}
                    className="col-span-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {saving ? 'Saving...' : 'Save Result'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Examination Result"
        message={`Are you sure you want to delete "${deleteTarget?.examTitle}"?`}
        confirmText="Delete Result"
        loading={deleting}
      />
    </div>
  );
}
