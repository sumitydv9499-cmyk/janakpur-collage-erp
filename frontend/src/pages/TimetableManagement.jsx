import { useState, useEffect, useCallback } from 'react';
import { CalendarDays, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { timetableApi, academicApi, teacherApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetableManagement() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [entries, setEntries] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDay, setFilterDay] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '10:00',
    classroom: 'Block A - Room 301',
    subjectName: '',
    teacherId: '',
    department: 'Computer Science and Engineering',
    semester: 5,
    section: 'Section A',
    published: true,
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const ttRes = await timetableApi.list({ dayOfWeek: filterDay });
      setEntries(ttRes.data || []);
      if (isAdmin) {
        const [deptRes, tchRes] = await Promise.all([
          academicApi.departments(),
          teacherApi.list(),
        ]);
        const dList = deptRes.data || [];
        const tList = tchRes.data || [];
        setDepartments(dList);
        setTeachers(tList);
        if (tList.length > 0 && !form.teacherId) {
          setForm((f) => ({
            ...f,
            teacherId: tList[0].teacherId,
            department: dList[0]?.name || f.department,
          }));
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load timetable.');
    } finally {
      setLoading(false);
    }
  }, [filterDay, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const tch = teachers.find((t) => t.teacherId === form.teacherId);
      await timetableApi.create({
        ...form,
        period: Number(form.period),
        semester: Number(form.semester),
        teacherName: tch ? tch.fullName : form.teacherId,
      });
      toast.success('Timetable slot created.');
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Conflict or validation error.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (entry) => {
    try {
      await timetableApi.togglePublish(entry.id, !entry.published);
      toast.success(`Slot ${entry.published ? 'unpublished' : 'published'}.`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await timetableApi.remove(id);
      toast.success('Timetable slot removed.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Timetable &amp; Class Schedule
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Schedule classes with automatic teacher, room, and section conflict detection'
              : 'Your published weekly class schedule'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filterDay}
            onChange={(e) => setFilterDay(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="All">All Days</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Class Slot
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading timetable..." />
        ) : entries.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">No timetable slots found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Day &amp; Period</th>
                  <th className="px-4 py-3.5">Time</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Class / Room</th>
                  <th className="px-4 py-3.5">Faculty</th>
                  {isAdmin && <th className="px-4 py-3.5">Status</th>}
                  {isAdmin && <th className="px-4 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {e.dayOfWeek} · P{e.period}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {e.startTime} – {e.endTime}
                    </td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">{e.subjectName}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{e.department} (Sem {e.semester} · {e.section})</p>
                      <p className="text-xs text-slate-400">{e.classroom}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{e.teacherName}</td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            e.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {e.published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                    )}
                    {isAdmin && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(e)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title={e.published ? 'Unpublish' : 'Publish'}
                        >
                          {e.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(e.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete slot"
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Timetable Slot" maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Day</label>
              <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })} className={inputClass}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Period</label>
              <input type="number" min="1" max="10" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start</label>
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End</label>
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Name *</label>
              <input required value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} placeholder="Operating Systems" className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Classroom *</label>
              <input required value={form.classroom} onChange={(e) => setForm({ ...form, classroom: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass}>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <input type="number" min="1" max="8" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher</label>
              <select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} className={inputClass}>
                {teachers.map((t) => <option key={t.teacherId} value={t.teacherId}>{t.fullName}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {saving ? 'Saving...' : 'Schedule Slot'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
