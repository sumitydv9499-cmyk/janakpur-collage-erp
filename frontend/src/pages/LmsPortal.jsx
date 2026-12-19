import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  FileText,
  Upload,
  Download,
  Plus,
  CheckCircle2,
  Trash2,
  Send,
  Award,
} from 'lucide-react';
import { lmsApi, academicApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatDate } from '../utils/formatters';

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function LmsPortal() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const [activeTab, setActiveTab] = useState('assignments');
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Material Upload Modal
  const [matModal, setMatModal] = useState(false);
  const [matForm, setMatForm] = useState({
    title: '',
    subject: '',
    department: 'Computer Science and Engineering',
    semester: 5,
    description: '',
    file: null,
  });

  // Create Assignment Modal
  const [asgModal, setAsgModal] = useState(false);
  const [asgForm, setAsgForm] = useState({
    title: '',
    subject: '',
    department: 'Computer Science and Engineering',
    semester: 5,
    dueDate: '',
    maxMarks: 100,
    description: '',
  });

  // Student Submit Assignment Modal
  const [submitTarget, setSubmitTarget] = useState(null);
  const [submitNotes, setSubmitNotes] = useState('');
  const [submitFile, setSubmitFile] = useState(null);

  // Staff View & Evaluate Submissions Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [evalMarks, setEvalMarks] = useState({});
  const [evalFeedback, setEvalFeedback] = useState({});
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [matRes, asgRes] = await Promise.all([
        lmsApi.materials(),
        lmsApi.assignments(),
      ]);
      setMaterials(matRes.data || []);
      setAssignments(asgRes.data || []);
      if (isStaff) {
        const dRes = await academicApi.departments();
        setDepartments(dRes.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load LMS data.');
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let filePayload = {};
      if (matForm.file) {
        const base64Data = await readFileAsBase64(matForm.file);
        filePayload = { fileName: matForm.file.name, base64Data };
      }
      await lmsApi.createMaterial({
        title: matForm.title,
        subject: matForm.subject,
        department: matForm.department,
        semester: Number(matForm.semester),
        description: matForm.description,
        ...filePayload,
      });
      toast.success('Course material uploaded.');
      setMatModal(false);
      setMatForm({ ...matForm, title: '', subject: '', description: '', file: null });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await lmsApi.createAssignment({
        ...asgForm,
        semester: Number(asgForm.semester),
        maxMarks: Number(asgForm.maxMarks),
      });
      toast.success('Assignment created.');
      setAsgModal(false);
      setAsgForm({ ...asgForm, title: '', subject: '', dueDate: '', description: '' });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assignment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!submitTarget) return;
    setSaving(true);
    try {
      let filePayload = {};
      if (submitFile) {
        const base64Data = await readFileAsBase64(submitFile);
        filePayload = { fileName: submitFile.name, base64Data };
      }
      await lmsApi.submitAssignment(submitTarget.id, {
        notes: submitNotes,
        ...filePayload,
      });
      toast.success('Assignment submitted successfully.');
      setSubmitTarget(null);
      setSubmitNotes('');
      setSubmitFile(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSaving(false);
    }
  };

  const openReviewModal = async (asg) => {
    setReviewTarget(asg);
    try {
      const res = await lmsApi.submissions(asg.id);
      const list = res.data || [];
      setSubmissions(list);
      const m = {};
      const f = {};
      list.forEach((s) => {
        m[s.id] = s.marks ?? '';
        f[s.id] = s.feedback ?? '';
      });
      setEvalMarks(m);
      setEvalFeedback(f);
    } catch {
      toast.error('Failed to load submissions.');
    }
  };

  const handleEvaluate = async (submissionId) => {
    try {
      await lmsApi.evaluateSubmission(submissionId, {
        marks: Number(evalMarks[submissionId]),
        feedback: evalFeedback[submissionId] || '',
      });
      toast.success('Submission evaluated.');
      openReviewModal(reviewTarget);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Evaluation failed.');
    }
  };

  const handleDownloadMaterial = async (mat) => {
    try {
      const token = localStorage.getItem('sms_token');
      const res = await fetch(`/api/lms/materials/${mat.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = mat.fileName || 'material';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Unable to download file.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            LMS &amp; Assignments
          </h1>
          <p className="text-sm text-slate-500">
            {isStaff
              ? 'Share study materials, create assignments, and evaluate student submissions'
              : 'Access course materials, submit assignments, and view grades & feedback'}
          </p>
        </div>

        {isStaff && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAsgModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Assignment
            </button>
            <button
              type="button"
              onClick={() => setMatModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Upload Material
            </button>
          </div>
        )}
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setActiveTab('assignments')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'assignments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="h-4 w-4" />
          Assignments ({assignments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'materials' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Course Materials ({materials.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading LMS portal..." />
      ) : activeTab === 'assignments' ? (
        <div className="grid grid-cols-1 gap-4">
          {assignments.map((a) => {
            const sub = a.mySubmission;
            const status = sub ? sub.status : 'Pending';
            const badge =
              status === 'Evaluated'
                ? 'bg-emerald-50 text-emerald-700'
                : status === 'Submitted'
                ? 'bg-sky-50 text-sky-700'
                : status === 'Late'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-slate-100 text-slate-600';

            return (
              <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {a.subject}
                    </span>
                    <span className="text-xs text-slate-500">
                      {a.department} · Sem {a.semester}
                    </span>
                    {isStudent && (
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
                        {status}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{a.title}</h2>
                  {a.description && <p className="text-sm text-slate-600">{a.description}</p>}
                  <p className="text-xs text-slate-400">
                    Due: {formatDate(a.dueDate)} · Max Marks: {a.maxMarks} · By {a.createdByName}
                  </p>
                  {sub?.status === 'Evaluated' && (
                    <p className="text-xs font-semibold text-emerald-700">
                      Score: {sub.marks}/{a.maxMarks} {sub.feedback ? `· Feedback: "${sub.feedback}"` : ''}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {isStudent && sub?.status !== 'Evaluated' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitTarget(a);
                        setSubmitNotes(sub?.notes || '');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      <Send className="h-4 w-4" />
                      {sub ? 'Update Submission' : 'Submit Assignment'}
                    </button>
                  )}
                  {isStaff && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(a)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                      Submissions ({a.submissionCount || 0})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                  {m.subject} · Sem {m.semester}
                </span>
                <h2 className="text-base font-bold text-slate-900">{m.title}</h2>
                {m.description && <p className="text-sm text-slate-600">{m.description}</p>}
                <p className="text-xs text-slate-400">
                  Uploaded by {m.uploadedByName} · {formatDate(m.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {m.filePath && (
                  <button
                    type="button"
                    onClick={() => handleDownloadMaterial(m)}
                    className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                    title="Download attachment"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                )}
                {isStaff && (user?.role === 'admin' || m.uploadedById === user?.id) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await lmsApi.deleteMaterial(m.id);
                      toast.success('Material deleted.');
                      loadAll();
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete material"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Material Modal */}
      <Modal isOpen={matModal} onClose={() => setMatModal(false)} title="Upload Course Material" maxWidth="max-w-lg">
        <form onSubmit={handleUploadMaterial} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input required value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
              <input required value={matForm.subject} onChange={(e) => setMatForm({ ...matForm, subject: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <input type="number" min="1" max="8" value={matForm.semester} onChange={(e) => setMatForm({ ...matForm, semester: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <select value={matForm.department} onChange={(e) => setMatForm({ ...matForm, department: e.target.value })} className={inputClass}>
              {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={matForm.description} onChange={(e) => setMatForm({ ...matForm, description: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Attachment (PDF/Doc/Image, max 5 MB)</label>
            <input type="file" onChange={(e) => setMatForm({ ...matForm, file: e.target.files?.[0] || null })} className="text-xs text-slate-600" />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setMatModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Upload</button>
          </div>
        </form>
      </Modal>

      {/* Create Assignment Modal */}
      <Modal isOpen={asgModal} onClose={() => setAsgModal(false)} title="Create Assignment" maxWidth="max-w-lg">
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Title *</label>
            <input required value={asgForm.title} onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
              <input required value={asgForm.subject} onChange={(e) => setAsgForm({ ...asgForm, subject: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select value={asgForm.department} onChange={(e) => setAsgForm({ ...asgForm, department: e.target.value })} className={inputClass}>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <input type="number" min="1" max="8" value={asgForm.semester} onChange={(e) => setAsgForm({ ...asgForm, semester: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date *</label>
              <input type="date" required value={asgForm.dueDate} onChange={(e) => setAsgForm({ ...asgForm, dueDate: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Marks</label>
              <input type="number" min="1" value={asgForm.maxMarks} onChange={(e) => setAsgForm({ ...asgForm, maxMarks: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions</label>
            <textarea rows={3} value={asgForm.description} onChange={(e) => setAsgForm({ ...asgForm, description: e.target.value })} className={inputClass} />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setAsgModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Create</button>
          </div>
        </form>
      </Modal>

      {/* Student Submit Modal */}
      <Modal isOpen={Boolean(submitTarget)} onClose={() => setSubmitTarget(null)} title={`Submit — ${submitTarget?.title || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleStudentSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Submission Notes / Answer</label>
            <textarea rows={4} value={submitNotes} onChange={(e) => setSubmitNotes(e.target.value)} placeholder="Write your response or summary..." className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Attach File (optional, max 5 MB)</label>
            <input type="file" onChange={(e) => setSubmitFile(e.target.files?.[0] || null)} className="text-xs text-slate-600" />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setSubmitTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Submit</button>
          </div>
        </form>
      </Modal>

      {/* Staff Evaluate Submissions Modal */}
      <Modal isOpen={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title={`Submissions — ${reviewTarget?.title || ''}`} maxWidth="max-w-2xl">
        {submissions.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No student submissions yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto space-y-3">
            {submissions.map((s) => (
              <div key={s.id} className="pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">
                    {s.studentName} <span className="font-mono text-xs text-indigo-700">({s.studentId})</span>
                  </p>
                  <span className="text-xs font-semibold text-slate-500">{s.status}</span>
                </div>
                {s.notes && <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg">{s.notes}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max={reviewTarget?.maxMarks || 100}
                    placeholder="Marks"
                    value={evalMarks[s.id] ?? ''}
                    onChange={(e) => setEvalMarks({ ...evalMarks, [s.id]: e.target.value })}
                    className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Feedback"
                    value={evalFeedback[s.id] ?? ''}
                    onChange={(e) => setEvalFeedback({ ...evalFeedback, [s.id]: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleEvaluate(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Grade
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
