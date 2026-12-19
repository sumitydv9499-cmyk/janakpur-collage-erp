import { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ClipboardList,
  Pencil,
  Trash2,
  Users,
  Save,
  GraduationCap,
  Briefcase,
} from 'lucide-react';
import { attendanceApi, dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, getInitials } from '../utils/formatters';

const STUDENT_STATUS_OPTIONS = [
  { value: 'Present', label: 'Present', activeClass: 'bg-emerald-600 text-white border-emerald-600', icon: CheckCircle2 },
  { value: 'Late', label: 'Late', activeClass: 'bg-amber-500 text-white border-amber-500', icon: Clock },
  { value: 'Absent', label: 'Absent', activeClass: 'bg-rose-600 text-white border-rose-600', icon: XCircle },
];

const TEACHER_STATUS_OPTIONS = [
  { value: 'Present', label: 'Present', activeClass: 'bg-emerald-600 text-white border-emerald-600', icon: CheckCircle2 },
  { value: 'Late', label: 'Late', activeClass: 'bg-amber-500 text-white border-amber-500', icon: Clock },
  { value: 'On Leave', label: 'On Leave', activeClass: 'bg-sky-600 text-white border-sky-600', icon: Briefcase },
  { value: 'Absent', label: 'Absent', activeClass: 'bg-rose-600 text-white border-rose-600', icon: XCircle },
];

export default function AttendanceManagement() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [targetType, setTargetType] = useState('students');
  const [activeTab, setActiveTab] = useState('take');
  const [departments, setDepartments] = useState([]);

  // Student Take Attendance State
  const [department, setDepartment] = useState('Computer Science and Engineering');
  const [semester, setSemester] = useState(5);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [subject, setSubject] = useState('');
  const [roster, setRoster] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Teacher Take Attendance State (Admin only)
  const [teacherDept, setTeacherDept] = useState('All');
  const [teacherDate, setTeacherDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [teacherRoster, setTeacherRoster] = useState([]);
  const [teacherAttMap, setTeacherAttMap] = useState({});
  const [loadingTeacherRoster, setLoadingTeacherRoster] = useState(false);
  const [submittingTeacher, setSubmittingTeacher] = useState(false);

  // History State
  const [sessions, setSessions] = useState([]);
  const [teacherSessions, setTeacherSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [filterDept, setFilterDept] = useState('All');
  const [filterSem, setFilterSem] = useState('All');
  const [filterDate, setFilterDate] = useState('');

  // Edit Session Modal State
  const [editingSession, setEditingSession] = useState(null);
  const [editingType, setEditingType] = useState('students');
  const [editMap, setEditMap] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteType, setDeleteType] = useState('students');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    dashboardApi
      .departments()
      .then((res) => {
        const list = res.data || [];
        setDepartments(list);
        if (list.length > 0 && !department) {
          setDepartment(list[0].name);
        }
      })
      .catch(() => {});
  }, []);

  const loadRoster = useCallback(async () => {
    setLoadingRoster(true);
    try {
      const res = await attendanceApi.roster({ department, semester });
      const students = res.data || [];
      setRoster(students);
      const initialMap = {};
      students.forEach((s) => {
        initialMap[s.studentId] = 'Present';
      });
      setAttendanceMap(initialMap);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load class roster.');
    } finally {
      setLoadingRoster(false);
    }
  }, [department, semester]);

  const loadTeacherRoster = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingTeacherRoster(true);
    try {
      const res = await attendanceApi.teacherRoster({ department: teacherDept });
      const list = res.data || [];
      setTeacherRoster(list);
      const initialMap = {};
      list.forEach((t) => {
        initialMap[t.teacherId] = t.employmentStatus === 'On Leave' ? 'On Leave' : 'Present';
      });
      setTeacherAttMap(initialMap);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load faculty roster.');
    } finally {
      setLoadingTeacherRoster(false);
    }
  }, [isAdmin, teacherDept]);

  useEffect(() => {
    if (activeTab === 'take' && targetType === 'students') {
      loadRoster();
    } else if (activeTab === 'take' && targetType === 'teachers' && isAdmin) {
      loadTeacherRoster();
    }
  }, [activeTab, targetType, isAdmin, loadRoster, loadTeacherRoster]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      if (targetType === 'students') {
        const res = await attendanceApi.list({
          department: filterDept,
          semester: filterSem,
          date: filterDate || undefined,
        });
        setSessions(res.data || []);
      } else if (isAdmin) {
        const res = await attendanceApi.listTeacherSessions({
          department: filterDept,
          date: filterDate || undefined,
        });
        setTeacherSessions(res.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load attendance history.');
    } finally {
      setLoadingSessions(false);
    }
  }, [targetType, isAdmin, filterDept, filterSem, filterDate]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadSessions();
    }
  }, [activeTab, loadSessions]);

  const markAllStudents = (status) => {
    const next = {};
    roster.forEach((s) => {
      next[s.studentId] = status;
    });
    setAttendanceMap(next);
  };

  const markAllTeachers = (status) => {
    const next = {};
    teacherRoster.forEach((t) => {
      next[t.teacherId] = status;
    });
    setTeacherAttMap(next);
  };

  const handleSubmitStudentAttendance = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      toast.error('Please enter the subject / course name for this class.');
      return;
    }
    if (roster.length === 0) {
      toast.error('No active students found in the selected class.');
      return;
    }

    setSubmitting(true);
    try {
      const records = roster.map((s) => ({
        studentId: s.studentId,
        fullName: s.fullName,
        status: attendanceMap[s.studentId] || 'Present',
      }));
      await attendanceApi.create({
        date,
        department,
        semester: Number(semester),
        subject: subject.trim(),
        records,
      });
      toast.success(`Student attendance saved for ${subject.trim()} (${records.length} students).`);
      setSubject('');
      setActiveTab('history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTeacherAttendance = async (e) => {
    e.preventDefault();
    if (teacherRoster.length === 0) {
      toast.error('No teachers found for the selected department.');
      return;
    }

    setSubmittingTeacher(true);
    try {
      const records = teacherRoster.map((t) => ({
        teacherId: t.teacherId,
        fullName: t.fullName,
        subject: t.subject,
        status: teacherAttMap[t.teacherId] || 'Present',
      }));
      await attendanceApi.createTeacherSession({
        date: teacherDate,
        department: teacherDept,
        records,
      });
      toast.success(`Faculty attendance saved for ${teacherDept} (${records.length} teachers).`);
      setActiveTab('history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save teacher attendance.');
    } finally {
      setSubmittingTeacher(false);
    }
  };

  const openEditModal = (session, type) => {
    setEditingType(type);
    setEditingSession(session);
    const map = {};
    session.records.forEach((r) => {
      const key = type === 'students' ? r.studentId : r.teacherId;
      map[key] = r.status;
    });
    setEditMap(map);
  };

  const handleSaveEdit = async () => {
    if (!editingSession) return;
    setSavingEdit(true);
    try {
      if (editingType === 'students') {
        const records = editingSession.records.map((r) => ({
          studentId: r.studentId,
          fullName: r.fullName,
          status: editMap[r.studentId] || r.status,
        }));
        await attendanceApi.update(editingSession.id, {
          date: editingSession.date,
          department: editingSession.department,
          semester: editingSession.semester,
          subject: editingSession.subject,
          records,
        });
      } else {
        const records = editingSession.records.map((r) => ({
          teacherId: r.teacherId,
          fullName: r.fullName,
          subject: r.subject,
          status: editMap[r.teacherId] || r.status,
        }));
        await attendanceApi.updateTeacherSession(editingSession.id, {
          date: editingSession.date,
          department: editingSession.department,
          records,
        });
      }
      toast.success('Attendance session updated.');
      setEditingSession(null);
      loadSessions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update session.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSession = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteType === 'students') {
        await attendanceApi.remove(deleteTarget.id);
      } else {
        await attendanceApi.removeTeacherSession(deleteTarget.id);
      }
      toast.success('Attendance session deleted.');
      setDeleteTarget(null);
      loadSessions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete session.');
    } finally {
      setDeleting(false);
    }
  };

  const liveStudentCounts = roster.reduce(
    (acc, s) => {
      const st = attendanceMap[s.studentId] || 'Present';
      acc[st] = (acc[st] || 0) + 1;
      return acc;
    },
    { Present: 0, Late: 0, Absent: 0 }
  );

  const liveTeacherCounts = teacherRoster.reduce(
    (acc, t) => {
      const st = teacherAttMap[t.teacherId] || 'Present';
      acc[st] = (acc[st] || 0) + 1;
      return acc;
    },
    { Present: 0, Late: 0, 'On Leave': 0, Absent: 0 }
  );

  const editStatusOptions =
    editingType === 'students' ? STUDENT_STATUS_OPTIONS : TEACHER_STATUS_OPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Management
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Take and edit student class attendance or faculty attendance'
              : 'Take live online class attendance and edit session records'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setTargetType('students')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  targetType === 'students'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Students
              </button>
              <button
                type="button"
                onClick={() => setTargetType('teachers')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  targetType === 'teachers'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-4 w-4" />
                Teachers
              </button>
            </div>
          )}

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('take')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'take'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarCheck className="h-4 w-4" />
              Take Attendance
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Session History
            </button>
          </div>
        </div>
      </div>

      {/* STUDENT ATTENDANCE - TAKE */}
      {targetType === 'students' && activeTab === 'take' && (
        <form onSubmit={handleSubmitStudentAttendance} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Class Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Distributed Systems"
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Users className="h-4 w-4 text-indigo-600" />
                Roster: <strong>{roster.length}</strong>
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Present: {liveStudentCounts.Present}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                Late: {liveStudentCounts.Late}
              </span>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Absent: {liveStudentCounts.Absent}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markAllStudents('Present')}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAllStudents('Absent')}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Mark All Absent
              </button>
              <button
                type="submit"
                disabled={submitting || roster.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {submitting ? 'Saving...' : 'Submit Attendance'}
              </button>
            </div>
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
              <div tabIndex={0} role="region" aria-label="Class attendance roll call" className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Student</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Student ID</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Current %</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-right">Mark Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.map((stu) => {
                      const current = attendanceMap[stu.studentId] || 'Present';
                      return (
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
                          <td className="px-4 py-3 text-slate-600">{stu.attendancePercentage}%</td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {STUDENT_STATUS_OPTIONS.map((opt) => {
                                const Icon = opt.icon;
                                const isActive = current === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      setAttendanceMap((prev) => ({
                                        ...prev,
                                        [stu.studentId]: opt.value,
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                      isActive
                                        ? opt.activeClass
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                    {opt.label}
                                  </button>
                                );
                              })}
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
        </form>
      )}

      {/* TEACHER ATTENDANCE - TAKE (ADMIN ONLY) */}
      {isAdmin && targetType === 'teachers' && activeTab === 'take' && (
        <form onSubmit={handleSubmitTeacherAttendance} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={teacherDept}
                onChange={(e) => setTeacherDept(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={teacherDate}
                onChange={(e) => setTeacherDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Users className="h-4 w-4 text-indigo-600" />
                Faculty: <strong>{teacherRoster.length}</strong>
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Present: {liveTeacherCounts.Present}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                Late: {liveTeacherCounts.Late}
              </span>
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                On Leave: {liveTeacherCounts['On Leave']}
              </span>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Absent: {liveTeacherCounts.Absent}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markAllTeachers('Present')}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAllTeachers('Absent')}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Mark All Absent
              </button>
              <button
                type="submit"
                disabled={submittingTeacher || teacherRoster.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {submittingTeacher ? 'Saving...' : 'Submit Faculty Attendance'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {loadingTeacherRoster ? (
              <LoadingSpinner label="Loading faculty roster..." />
            ) : teacherRoster.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-slate-700">No faculty found.</p>
              </div>
            ) : (
              <div tabIndex={0} role="region" aria-label="Faculty attendance roll call" className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Faculty</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Teacher ID</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Subject</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-right">Mark Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teacherRoster.map((tch) => {
                      const current = teacherAttMap[tch.teacherId] || 'Present';
                      return (
                        <tr key={tch.teacherId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                                {getInitials(tch.fullName)}
                              </div>
                              <span className="font-medium text-slate-900">{tch.fullName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                            {tch.teacherId}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{tch.department}</td>
                          <td className="px-4 py-3 text-slate-600">{tch.subject}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {TEACHER_STATUS_OPTIONS.map((opt) => {
                                const Icon = opt.icon;
                                const isActive = current === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      setTeacherAttMap((prev) => ({
                                        ...prev,
                                        [tch.teacherId]: opt.value,
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                      isActive
                                        ? opt.activeClass
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                    {opt.label}
                                  </button>
                                );
                              })}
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
        </form>
      )}

      {/* HISTORY TAB (STUDENTS OR TEACHERS) */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              aria-label="Filter sessions by department"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            {targetType === 'students' && (
              <select
                value={filterSem}
                onChange={(e) => setFilterSem(e.target.value)}
                aria-label="Filter sessions by semester"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="All">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            )}

            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              aria-label="Filter sessions by date"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {loadingSessions ? (
              <LoadingSpinner label="Loading attendance sessions..." />
            ) : targetType === 'students' ? (
              sessions.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="text-sm font-medium text-slate-700">No student attendance sessions recorded yet.</p>
                </div>
              ) : (
                <div tabIndex={0} role="region" aria-label="Student attendance session history" className="table-wrapper">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Date</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Subject</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Sem</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Summary</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Taken By</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sessions.map((sess) => (
                        <tr key={sess.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                            {formatDate(sess.date)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{sess.subject}</td>
                          <td className="px-4 py-3 text-slate-600">{sess.department}</td>
                          <td className="px-4 py-3 text-slate-600">Sem {sess.semester}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="text-xs font-semibold text-emerald-700">{sess.summary.present} P</span>
                            {' · '}
                            <span className="text-xs font-semibold text-amber-600">{sess.summary.late} L</span>
                            {' · '}
                            <span className="text-xs font-semibold text-rose-600">{sess.summary.absent} A</span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{sess.takenByName}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(sess, 'students')}
                                aria-label={`Edit attendance for ${sess.subject}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteType('students');
                                    setDeleteTarget(sess);
                                  }}
                                  aria-label={`Delete attendance for ${sess.subject}`}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : teacherSessions.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-slate-700">No faculty attendance sessions recorded yet.</p>
              </div>
            ) : (
              <div tabIndex={0} role="region" aria-label="Teacher attendance session history" className="table-wrapper">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Date</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Summary</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Recorded By</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teacherSessions.map((sess) => (
                      <tr key={sess.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                          {formatDate(sess.date)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{sess.department}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-xs font-semibold text-emerald-700">{sess.summary.present} P</span>
                          {' · '}
                          <span className="text-xs font-semibold text-amber-600">{sess.summary.late} L</span>
                          {' · '}
                          <span className="text-xs font-semibold text-sky-600">{sess.summary.onLeave} Leave</span>
                          {' · '}
                          <span className="text-xs font-semibold text-rose-600">{sess.summary.absent} A</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{sess.takenByName}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(sess, 'teachers')}
                              aria-label={`Edit teacher attendance for ${sess.department}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteType('teachers');
                                setDeleteTarget(sess);
                              }}
                              aria-label={`Delete teacher attendance for ${sess.department}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Session Modal */}
      <Modal
        isOpen={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        title={
          editingSession
            ? editingType === 'students'
              ? `Edit Student Attendance — ${editingSession.subject} (${formatDate(editingSession.date)})`
              : `Edit Faculty Attendance — ${editingSession.department} (${formatDate(editingSession.date)})`
            : 'Edit Attendance'
        }
        maxWidth="max-w-2xl"
      >
        {editingSession && (
          <div className="space-y-4">
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {editingSession.records.map((rec) => {
                const key = editingType === 'students' ? rec.studentId : rec.teacherId;
                return (
                  <div key={key} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{rec.fullName}</p>
                      <p className="text-xs font-mono text-slate-500">{key}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {editStatusOptions.map((opt) => {
                        const active = (editMap[key] || rec.status) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setEditMap((prev) => ({ ...prev, [key]: opt.value }))}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              active
                                ? opt.activeClass
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteSession}
        title="Delete Attendance Session"
        message={`Are you sure you want to delete this attendance record (${deleteTarget?.date})?`}
        confirmText="Delete Session"
        loading={deleting}
      />
    </div>
  );
}
