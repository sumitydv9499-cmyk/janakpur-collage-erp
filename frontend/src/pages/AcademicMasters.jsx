import { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  BookOpen,
  Layers,
  CalendarRange,
  Users2,
  Plus,
  Pencil,
  Search,
  Power,
} from 'lucide-react';
import { academicApi, teacherApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatDate, getStatusBadgeClass } from '../utils/formatters';

const TABS = [
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'subjects', label: 'Subjects', icon: Layers },
  { id: 'semesters', label: 'Semesters', icon: CalendarRange },
  { id: 'batches', label: 'Batches & Sections', icon: Users2 },
];

export default function AcademicMasters() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [batches, setBatches] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, crsRes, subRes, semRes, batRes, tchRes] = await Promise.all([
        academicApi.departments(),
        academicApi.courses(),
        academicApi.subjects(),
        academicApi.semesters(),
        academicApi.batches(),
        teacherApi.list(),
      ]);
      setDepartments(deptRes.data || []);
      setCourses(crsRes.data || []);
      setSubjects(subRes.data || []);
      setSemesters(semRes.data || []);
      setBatches(batRes.data || []);
      setTeachers(tchRes.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load academic master data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingItem(null);
    const defaultDept = departments[0]?.name || 'Computer Science and Engineering';
    const defaultCourse = courses[0]?.name || 'B.Tech Computer Science';
    const defaultTeacher = teachers[0]?.teacherId || '';

    if (activeTab === 'departments') {
      setForm({ code: '', name: '', head: '', description: '', status: 'Active' });
    } else if (activeTab === 'courses') {
      setForm({
        code: '',
        name: '',
        department: defaultDept,
        durationYears: 4,
        totalSemesters: 8,
        courseType: 'Undergraduate',
        description: '',
        status: 'Active',
      });
    } else if (activeTab === 'subjects') {
      setForm({
        code: '',
        name: '',
        course: defaultCourse,
        department: defaultDept,
        semester: 1,
        creditHours: 4,
        subjectType: 'Theory',
        assignedTeacherId: defaultTeacher,
        status: 'Active',
      });
    } else if (activeTab === 'semesters') {
      setForm({
        name: '',
        semesterNumber: 1,
        academicYear: '2026-2027',
        startDate: '2026-08-10',
        endDate: '2026-12-20',
        examStartDate: '2026-12-05',
        examEndDate: '2026-12-18',
        status: 'Upcoming',
      });
    } else if (activeTab === 'batches') {
      setForm({
        name: '',
        admissionYear: 2026,
        department: defaultDept,
        course: defaultCourse,
        sectionName: 'Section A',
        classroom: 'Block A - Room 101',
        classTeacherId: defaultTeacher,
        capacity: 60,
        status: 'Active',
      });
    }
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    if (activeTab === 'batches') {
      const firstSec = item.sections?.[0] || {};
      setForm({
        ...item,
        sectionName: firstSec.name || 'Section A',
        classroom: firstSec.classroom || '',
        classTeacherId: firstSec.classTeacherId || '',
        capacity: firstSec.capacity || 60,
      });
    } else {
      setForm({ ...item });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (activeTab === 'departments') {
        if (editingItem) await academicApi.updateDepartment(editingItem.id, form);
        else await academicApi.createDepartment(form);
      } else if (activeTab === 'courses') {
        if (editingItem) await academicApi.updateCourse(editingItem.id, form);
        else await academicApi.createCourse(form);
      } else if (activeTab === 'subjects') {
        if (editingItem) await academicApi.updateSubject(editingItem.id, form);
        else await academicApi.createSubject(form);
      } else if (activeTab === 'semesters') {
        if (editingItem) await academicApi.updateSemester(editingItem.id, form);
        else await academicApi.createSemester(form);
      } else if (activeTab === 'batches') {
        const tch = teachers.find((t) => t.teacherId === form.classTeacherId);
        const payload = {
          name: form.name,
          admissionYear: Number(form.admissionYear),
          department: form.department,
          course: form.course,
          status: form.status || 'Active',
          sections: [
            {
              name: form.sectionName || 'Section A',
              classroom: form.classroom || 'TBD',
              classTeacherId: form.classTeacherId || '',
              classTeacherName: tch ? tch.fullName : 'Unassigned',
              capacity: Number(form.capacity) || 60,
            },
          ],
        };
        if (editingItem) await academicApi.updateBatch(editingItem.id, payload);
        else await academicApi.createBatch(payload);
      }
      toast.success(`${editingItem ? 'Updated' : 'Created'} successfully.`);
      setModalOpen(false);
      loadAll();
    } catch (err) {
      const msg =
        err.response?.data?.details?.join(' ') ||
        err.response?.data?.message ||
        'Save failed.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleDeptStatus = async (dept) => {
    try {
      const nextStatus = dept.status === 'Active' ? 'Inactive' : 'Active';
      await academicApi.updateDepartment(dept.id, { status: nextStatus });
      toast.success(`${dept.name} marked ${nextStatus}.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    }
  };

  const toggleSemesterStatus = async (sem) => {
    try {
      const nextStatus = sem.status === 'Active' ? 'Closed' : 'Active';
      await academicApi.updateSemester(sem.id, { status: nextStatus });
      toast.success(`${sem.name} marked ${nextStatus}.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    }
  };

  const term = search.trim().toLowerCase();
  const filteredDepts = departments.filter(
    (d) => !term || d.name.toLowerCase().includes(term) || d.code.toLowerCase().includes(term)
  );
  const filteredCourses = courses.filter(
    (c) => !term || c.name.toLowerCase().includes(term) || c.code.toLowerCase().includes(term)
  );
  const filteredSubjects = subjects.filter(
    (s) => !term || s.name.toLowerCase().includes(term) || s.code.toLowerCase().includes(term)
  );
  const filteredSemesters = semesters.filter(
    (s) => !term || s.name.toLowerCase().includes(term) || s.academicYear.toLowerCase().includes(term)
  );
  const filteredBatches = batches.filter(
    (b) => !term || b.name.toLowerCase().includes(term) || b.department.toLowerCase().includes(term)
  );

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Academic Master Management
          </h1>
          <p className="text-sm text-slate-500">
            Configure departments, courses, subjects, semesters, and academic batches
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add {TABS.find((t) => t.id === activeTab)?.label.replace(' & Sections', '')}
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearch('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading academic masters..." />
        ) : activeTab === 'departments' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Department Name</th>
                  <th className="px-4 py-3.5">HOD</th>
                  <th className="px-4 py-3.5">Stats</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDepts.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{d.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{d.name}</p>
                      <p className="text-xs text-slate-500 truncate max-w-md">{d.description}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{d.head}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {d.studentCount} Students · {d.teacherCount} Faculty · {d.courseCount} Courses
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(d.status)}`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(d)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        aria-label={`Edit ${d.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleDeptStatus(d)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        title={d.status === 'Active' ? 'Deactivate' : 'Activate'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'courses' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Course Name</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Enrolled</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{c.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.courseType}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{c.department}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.durationYears} yrs ({c.totalSemesters} Sems)
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{c.enrolledCount}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'subjects' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Subject Name</th>
                  <th className="px-4 py-3.5">Course / Sem</th>
                  <th className="px-4 py-3.5">Type &amp; Credits</th>
                  <th className="px-4 py-3.5">Assigned Teacher</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{s.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{s.course}</p>
                      <p className="text-xs text-slate-400">Semester {s.semester}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.subjectType} · {s.creditHours} Cr
                    </td>
                    <td className="px-4 py-3 text-slate-700">{s.assignedTeacherName}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        aria-label={`Edit ${s.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'semesters' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Semester</th>
                  <th className="px-4 py-3.5">Academic Year</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Students</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSemesters.map((sem) => (
                  <tr key={sem.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{sem.name}</td>
                    <td className="px-4 py-3 text-slate-600">{sem.academicYear}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(sem.startDate)} – {formatDate(sem.endDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{sem.studentCount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sem.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : sem.status === 'Upcoming'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {sem.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(sem)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        aria-label={`Edit ${sem.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSemesterStatus(sem)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        title={sem.status === 'Active' ? 'Close Semester' : 'Activate Semester'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                    </td>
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
                  <th className="px-4 py-3.5">Batch</th>
                  <th className="px-4 py-3.5">Department &amp; Course</th>
                  <th className="px-4 py-3.5">Sections &amp; Classrooms</th>
                  <th className="px-4 py-3.5">Students</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{b.name}</p>
                      <p className="text-xs font-mono text-indigo-700">{b.batchId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{b.department}</p>
                      <p className="text-xs text-slate-400">{b.course}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {(b.sections || []).map((sec) => (
                        <div key={sec.name}>
                          <strong>{sec.name}</strong> ({sec.classroom}) · {sec.classTeacherName}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{b.studentCount}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        aria-label={`Edit ${b.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${editingItem ? 'Edit' : 'Create'} ${TABS.find((t) => t.id === activeTab)?.label}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {activeTab === 'departments' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Code *</label>
                  <input required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="AI" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select value={form.status || 'Active'} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Head of Department *</label>
                <input required value={form.head || ''} onChange={(e) => setForm({ ...form, head: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
              </div>
            </>
          )}

          {activeTab === 'courses' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Code *</label>
                  <input required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MTCSE" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                  <select value={form.courseType || 'Undergraduate'} onChange={(e) => setForm({ ...form, courseType: e.target.value })} className={inputClass}>
                    <option value="Undergraduate">Undergraduate</option>
                    <option value="Postgraduate">Postgraduate</option>
                    <option value="Diploma">Diploma</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course Name *</label>
                <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                <select value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass}>
                  {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Years)</label>
                  <input type="number" min="1" max="6" value={form.durationYears || 4} onChange={(e) => setForm({ ...form, durationYears: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Semesters</label>
                  <input type="number" min="1" max="12" value={form.totalSemesters || 8} onChange={(e) => setForm({ ...form, totalSemesters: e.target.value })} className={inputClass} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'subjects' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Code *</label>
                  <input required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CS601" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                  <select value={form.subjectType || 'Theory'} onChange={(e) => setForm({ ...form, subjectType: e.target.value })} className={inputClass}>
                    <option value="Theory">Theory</option>
                    <option value="Practical">Practical</option>
                    <option value="Theory + Practical">Theory + Practical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Name *</label>
                <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <select value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass}>
                    {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                  <select value={form.course || ''} onChange={(e) => setForm({ ...form, course: e.target.value })} className={inputClass}>
                    {courses.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
                  <input type="number" min="1" max="12" value={form.semester || 1} onChange={(e) => setForm({ ...form, semester: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Credits</label>
                  <input type="number" min="1" max="10" value={form.creditHours || 4} onChange={(e) => setForm({ ...form, creditHours: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher</label>
                  <select value={form.assignedTeacherId || ''} onChange={(e) => setForm({ ...form, assignedTeacherId: e.target.value })} className={inputClass}>
                    {teachers.map((t) => <option key={t.teacherId} value={t.teacherId}>{t.fullName}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {activeTab === 'semesters' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Semester Name *</label>
                <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Semester 7 (Fall 2026)" className={inputClass} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Number</label>
                  <input type="number" min="1" max="12" value={form.semesterNumber || 1} onChange={(e) => setForm({ ...form, semesterNumber: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year *</label>
                  <input required value={form.academicYear || ''} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select value={form.status || 'Upcoming'} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Active">Active</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input type="date" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
                  <input type="date" required value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={inputClass} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'batches' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Name *</label>
                  <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="CSE Batch 2026–2030" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Year *</label>
                  <input type="number" required min="2000" max="2100" value={form.admissionYear || 2026} onChange={(e) => setForm({ ...form, admissionYear: e.target.value })} className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <select value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass}>
                    {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                  <select value={form.course || ''} onChange={(e) => setForm({ ...form, course: e.target.value })} className={inputClass}>
                    {courses.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Section</label>
                  <input value={form.sectionName || 'Section A'} onChange={(e) => setForm({ ...form, sectionName: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Classroom</label>
                  <input value={form.classroom || ''} onChange={(e) => setForm({ ...form, classroom: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class Teacher</label>
                  <select value={form.classTeacherId || ''} onChange={(e) => setForm({ ...form, classTeacherId: e.target.value })} className={inputClass}>
                    {teachers.map((t) => <option key={t.teacherId} value={t.teacherId}>{t.fullName}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
