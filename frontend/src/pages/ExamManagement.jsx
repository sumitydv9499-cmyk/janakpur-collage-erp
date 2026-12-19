import { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  PlusCircle,
  ClipboardList,
  Pencil,
  Trash2,
  Eye,
  Lock,
  Save,
  Award,
} from 'lucide-react';
import { examApi, dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, getInitials } from '../utils/formatters';

const EXAM_TYPES = ['Midterm', 'Final', 'Quiz', 'Practical'];

export default function ExamManagement() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState(isAdmin ? 'list' : 'enter'); // Admin opens Review/Edit Marks first; Teacher opens Enter Marks first
  const [departments, setDepartments] = useState([]);

  // Enter Marks State
  const [examName, setExamName] = useState('');
  const [examType, setExamType] = useState('Midterm');
  const [subject, setSubject] = useState('');
  const [department, setDepartment] = useState('Computer Science and Engineering');
  const [semester, setSemester] = useState(5);
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxMarks, setMaxMarks] = useState(100);
  const [passingMarks, setPassingMarks] = useState(40);
  const [roster, setRoster] = useState([]);
  const [marksMap, setMarksMap] = useState({});
  const [remarksMap, setRemarksMap] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // List State
  const [exams, setExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);
  const [filterDept, setFilterDept] = useState('All');
  const [filterSem, setFilterSem] = useState('All');
  const [filterType, setFilterType] = useState('All');

  // View / Edit Modals
  const [viewingExam, setViewingExam] = useState(null);
  const [editingExam, setEditingExam] = useState(null);
  const [editExamMeta, setEditExamMeta] = useState({ examName: '', maxMarks: 100, passingMarks: 40 });
  const [editMarksMap, setEditMarksMap] = useState({});
  const [editRemarksMap, setEditRemarksMap] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    dashboardApi
      .departments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const loadRoster = useCallback(async () => {
    setLoadingRoster(true);
    try {
      const res = await examApi.roster({ department, semester });
      const list = res.data || [];
      setRoster(list);
      const nextMarks = {};
      const nextRemarks = {};
      list.forEach((s) => {
        nextMarks[s.studentId] = '';
        nextRemarks[s.studentId] = '';
      });
      setMarksMap(nextMarks);
      setRemarksMap(nextRemarks);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load student roster.');
    } finally {
      setLoadingRoster(false);
    }
  }, [department, semester]);

  useEffect(() => {
    if (activeTab === 'enter') {
      loadRoster();
    }
  }, [activeTab, loadRoster]);

  const loadExams = useCallback(async () => {
    setLoadingExams(true);
    try {
      const res = await examApi.list({
        department: filterDept,
        semester: filterSem,
        examType: filterType,
      });
      setExams(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load examination records.');
    } finally {
      setLoadingExams(false);
    }
  }, [filterDept, filterSem, filterType]);

  useEffect(() => {
    if (activeTab === 'list') {
      loadExams();
    }
  }, [activeTab, loadExams]);

  const handleSubmitMarks = async (e) => {
    e.preventDefault();
    if (!examName.trim() || !subject.trim()) {
      toast.error('Exam Name and Subject are required.');
      return;
    }
    if (roster.length === 0) {
      toast.error('No active students in the selected class.');
      return;
    }
    const maxM = Number(maxMarks);
    const passM = Number(passingMarks);
    if (maxM <= 0 || passM < 0 || passM > maxM) {
      toast.error('Invalid Max Marks or Passing Marks.');
      return;
    }

    const records = [];
    for (const s of roster) {
      const val = marksMap[s.studentId];
      if (val === '' || val === undefined || Number.isNaN(Number(val))) {
        toast.error(`Please enter marks for ${s.fullName} (${s.studentId}).`);
        return;
      }
      const num = Number(val);
      if (num < 0 || num > maxM) {
        toast.error(`Marks for ${s.fullName} must be between 0 and ${maxM}.`);
        return;
      }
      records.push({
        studentId: s.studentId,
        fullName: s.fullName,
        marksObtained: num,
        remarks: remarksMap[s.studentId] || '',
      });
    }

    setSubmitting(true);
    try {
      await examApi.create({
        examName: examName.trim(),
        examType,
        subject: subject.trim(),
        department,
        semester: Number(semester),
        examDate,
        maxMarks: maxM,
        passingMarks: passM,
        records,
      });
      toast.success(`Saved ${examName.trim()} marks for ${subject.trim()}.`);
      setExamName('');
      setSubject('');
      setActiveTab('list');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save examination marks.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (exam) => {
    if (!isAdmin && exam.teacherEditLocked) {
      toast.error('Teachers cannot edit examination marks after 24 hours of entry.');
      return;
    }
    setEditingExam(exam);
    setEditExamMeta({
      examName: exam.examName,
      maxMarks: exam.maxMarks,
      passingMarks: exam.passingMarks,
    });
    const mMap = {};
    const rMap = {};
    exam.records.forEach((r) => {
      mMap[r.studentId] = r.marksObtained;
      rMap[r.studentId] = r.remarks || '';
    });
    setEditMarksMap(mMap);
    setEditRemarksMap(rMap);
  };

  const handleSaveEdit = async () => {
    if (!editingExam) return;
    const effectiveMax = isAdmin ? Number(editExamMeta.maxMarks) : editingExam.maxMarks;
    const effectivePass = isAdmin ? Number(editExamMeta.passingMarks) : editingExam.passingMarks;
    const records = [];
    for (const r of editingExam.records) {
      const val = Number(editMarksMap[r.studentId]);
      if (Number.isNaN(val) || val < 0 || val > effectiveMax) {
        toast.error(`Marks for ${r.fullName} must be between 0 and ${effectiveMax}.`);
        return;
      }
      records.push({
        studentId: r.studentId,
        fullName: r.fullName,
        marksObtained: val,
        remarks: editRemarksMap[r.studentId] || '',
      });
    }

    setSavingEdit(true);
    try {
      await examApi.update(editingExam.id, {
        examName: isAdmin ? editExamMeta.examName.trim() : editingExam.examName,
        examType: editingExam.examType,
        subject: editingExam.subject,
        department: editingExam.department,
        semester: editingExam.semester,
        examDate: editingExam.examDate,
        maxMarks: effectiveMax,
        passingMarks: effectivePass,
        records,
      });
      toast.success('Examination marks updated.');
      setEditingExam(null);
      loadExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update marks.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteExam = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await examApi.remove(deleteTarget.id);
      toast.success('Examination record deleted.');
      setDeleteTarget(null);
      loadExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete examination.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Examination &amp; Marks Management
          </h1>
          <p className="text-sm text-slate-500">
            Record exam marks and grades. Teachers may edit entries within 24 hours; Admins can edit anytime.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start">
          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'list'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="h-4 w-4" />
                Review &amp; Edit Marks
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('enter')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'enter'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                Create Exam
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('enter')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'enter'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                Enter Marks
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'list'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="h-4 w-4" />
                Exam Records
              </button>
            </>
          )}
        </div>
      </div>

      {activeTab === 'enter' ? (
        <form onSubmit={handleSubmitMarks} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Name *</label>
              <input
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g. Fall Midterm 2026"
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Type *</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Algorithms"
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Date *</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Marks *</label>
              <input
                type="number"
                min="1"
                max="1000"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Passing Marks *</label>
              <input
                type="number"
                min="0"
                max={maxMarks}
                value={passingMarks}
                onChange={(e) => setPassingMarks(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              <span>
                Students in roster: <strong>{roster.length}</strong>
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting || roster.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Submit Exam Marks'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {loadingRoster ? (
              <LoadingSpinner label="Loading class roster..." />
            ) : roster.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No active students found for {department}, Semester {semester}.
                </p>
              </div>
            ) : (
              <div tabIndex={0} role="region" aria-label="Enter student marks" className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Student</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Student ID</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">
                        Marks (/{maxMarks}) *
                      </th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Remarks (optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.map((stu) => (
                      <tr key={stu.studentId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                              {getInitials(stu.fullName)}
                            </div>
                            <span className="font-medium text-slate-900">{stu.fullName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                          {stu.studentId}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            max={maxMarks}
                            step="0.5"
                            required
                            value={marksMap[stu.studentId] ?? ''}
                            onChange={(e) =>
                              setMarksMap((prev) => ({ ...prev, [stu.studentId]: e.target.value }))
                            }
                            placeholder={`0 - ${maxMarks}`}
                            className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={remarksMap[stu.studentId] ?? ''}
                            onChange={(e) =>
                              setRemarksMap((prev) => ({
                                ...prev,
                                [stu.studentId]: e.target.value,
                              }))
                            }
                            placeholder="Optional note"
                            className="w-full max-w-xs rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              aria-label="Filter exams by department"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={filterSem}
              onChange={(e) => setFilterSem(e.target.value)}
              aria-label="Filter exams by semester"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="All">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              aria-label="Filter exams by type"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="All">All Exam Types</option>
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {loadingExams ? (
              <LoadingSpinner label="Loading examination records..." />
            ) : exams.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-slate-700">No examination records found.</p>
              </div>
            ) : (
              <div tabIndex={0} role="region" aria-label="Examination records" className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Exam</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Subject</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Dept / Sem</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Date</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Avg / Pass</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exams.map((exm) => {
                      const lockedForTeacher = !isAdmin && exm.teacherEditLocked;
                      return (
                        <tr key={exm.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{exm.examName}</p>
                            <p className="text-xs text-slate-500">{exm.examType}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{exm.subject}</td>
                          <td className="px-4 py-3 text-slate-600">
                            <p className="truncate max-w-[180px]" title={exm.department}>
                              {exm.department}
                            </p>
                            <p className="text-xs text-slate-400">Sem {exm.semester}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {formatDate(exm.examDate)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-semibold text-slate-800">
                              {exm.summary.averageMarks}/{exm.maxMarks}
                            </span>
                            <span className="text-xs text-slate-500 ml-1.5">
                              ({exm.summary.passed}/{exm.summary.total} pass)
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {exm.teacherEditLocked ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                <Lock className="h-3 w-3" />
                                Locked (&gt;24h)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                Editable (24h)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingExam(exm)}
                                aria-label={`View ${exm.examName}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={lockedForTeacher}
                                onClick={() => openEditModal(exm)}
                                title={
                                  lockedForTeacher
                                    ? 'Teachers cannot edit marks after 24 hours'
                                    : 'Edit marks'
                                }
                                aria-label={`Edit ${exm.examName}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 disabled:opacity-35 disabled:pointer-events-none"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(exm)}
                                  aria-label={`Delete ${exm.examName}`}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* View Exam Marks Modal */}
      <Modal
        isOpen={Boolean(viewingExam)}
        onClose={() => setViewingExam(null)}
        title={viewingExam ? `${viewingExam.examName} — ${viewingExam.subject}` : 'Exam Results'}
        maxWidth="max-w-3xl"
      >
        {viewingExam && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
              <span><strong>Type:</strong> {viewingExam.examType}</span>
              <span><strong>Date:</strong> {formatDate(viewingExam.examDate)}</span>
              <span><strong>Max:</strong> {viewingExam.maxMarks}</span>
              <span><strong>Passing:</strong> {viewingExam.passingMarks}</span>
              <span><strong>Entered By:</strong> {viewingExam.enteredByName}</span>
            </div>
            <div className="table-wrapper max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5">Student</th>
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">Marks</th>
                    <th className="px-3 py-2.5">Grade</th>
                    <th className="px-3 py-2.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewingExam.records.map((r) => (
                    <tr key={r.studentId}>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.fullName}</td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">{r.studentId}</td>
                      <td className="px-3 py-2 font-semibold">
                        {r.marksObtained} / {viewingExam.maxMarks} ({r.percentage}%)
                      </td>
                      <td className="px-3 py-2 font-bold text-indigo-700">{r.grade}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            r.passed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {r.passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Exam Marks Modal */}
      <Modal
        isOpen={Boolean(editingExam)}
        onClose={() => setEditingExam(null)}
        title={editingExam ? `Edit Marks — ${editingExam.examName}` : 'Edit Marks'}
        maxWidth="max-w-2xl"
      >
        {editingExam && (
          <div className="space-y-4">
            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3">
                <div>
                  <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                    Exam Name
                  </label>
                  <input
                    type="text"
                    value={editExamMeta.examName}
                    onChange={(e) =>
                      setEditExamMeta((prev) => ({ ...prev, examName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                    Max Marks
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editExamMeta.maxMarks}
                    onChange={(e) =>
                      setEditExamMeta((prev) => ({ ...prev, maxMarks: e.target.value }))
                    }
                    className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                    Passing Marks
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editExamMeta.passingMarks}
                    onChange={(e) =>
                      setEditExamMeta((prev) => ({ ...prev, passingMarks: e.target.value }))
                    }
                    className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {editingExam.records.map((r) => (
                <div key={r.studentId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{r.fullName}</p>
                    <p className="text-xs font-mono text-slate-500">{r.studentId}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max={isAdmin ? editExamMeta.maxMarks : editingExam.maxMarks}
                      step="0.5"
                      value={editMarksMap[r.studentId] ?? 0}
                      onChange={(e) =>
                        setEditMarksMap((prev) => ({ ...prev, [r.studentId]: e.target.value }))
                      }
                      className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"
                    />
                    <span className="text-xs text-slate-500">
                      / {isAdmin ? editExamMeta.maxMarks : editingExam.maxMarks}
                    </span>
                    {isAdmin && (
                      <input
                        type="text"
                        placeholder="Remarks"
                        value={editRemarksMap[r.studentId] ?? ''}
                        onChange={(e) =>
                          setEditRemarksMap((prev) => ({ ...prev, [r.studentId]: e.target.value }))
                        }
                        className="w-36 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Award className="h-4 w-4" />
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteExam}
        title="Delete Examination Record"
        message={`Are you sure you want to delete "${deleteTarget?.examName}" (${deleteTarget?.subject})?`}
        confirmText="Delete Exam"
        loading={deleting}
      />
    </div>
  );
}
