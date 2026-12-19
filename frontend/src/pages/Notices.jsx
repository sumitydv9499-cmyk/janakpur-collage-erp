import { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Pencil,
  Trash2,
  Calendar,
  User,
} from 'lucide-react';
import { noticeApi, dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatRelativeTime } from '../utils/formatters';

const CATEGORIES = ['General', 'Examination', 'Academic', 'Holiday', 'Event'];
const PRIORITIES = ['Normal', 'Important', 'Urgent'];

export default function Notices() {
  const { user } = useAuth();
  const toast = useToast();
  const canPublish = user?.role === 'admin' || user?.role === 'teacher';
  const isAdmin = user?.role === 'admin';

  const [notices, setNotices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'General',
    priority: 'Normal',
    targetRole: 'All',
    department: 'All',
  });
  const [saving, setSaving] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await noticeApi.list({ category, search });
      setNotices(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load notices.');
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  useEffect(() => {
    dashboardApi
      .departments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingNotice(null);
    setForm({
      title: '',
      content: '',
      category: 'General',
      priority: 'Normal',
      targetRole: isAdmin ? 'All' : 'student',
      department: 'All',
    });
    setModalOpen(true);
  };

  const openEditModal = (notice) => {
    setEditingNotice(notice);
    setForm({
      title: notice.title,
      content: notice.content,
      category: notice.category,
      priority: notice.priority,
      targetRole: notice.targetRole,
      department: notice.department || 'All',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingNotice) {
        await noticeApi.update(editingNotice.id, form);
        toast.success('Notice updated successfully.');
      } else {
        await noticeApi.create(form);
        toast.success('Notice published successfully.');
      }
      setModalOpen(false);
      loadNotices();
    } catch (err) {
      const msg =
        err.response?.data?.details?.join(' ') ||
        err.response?.data?.message ||
        'Failed to save notice.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await noticeApi.remove(deleteTarget.id);
      toast.success('Notice deleted.');
      setDeleteTarget(null);
      loadNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete notice.');
    } finally {
      setDeleting(false);
    }
  };

  const priorityBadge = (p) => {
    if (p === 'Urgent') return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20';
    if (p === 'Important') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20';
    return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            News &amp; Notice Board
          </h1>
          <p className="text-sm text-slate-500">
            {canPublish
              ? 'Publish and manage university news, circulars, and class announcements'
              : 'Stay updated with university circulars, exam schedules, and class notices'}
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Publish Notice
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search news & notices..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Notices Feed */}
      {loading ? (
        <LoadingSpinner label="Loading notices..." />
      ) : notices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-2xs">
          <Megaphone className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-700">No notices found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {notices.map((n) => {
            const canModify = isAdmin || (user?.role === 'teacher' && n.authorId === user?.id);
            return (
              <article
                key={n.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-sm transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadge(n.priority)}`}>
                        {n.priority}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {n.category}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 capitalize">
                        Audience: {n.targetRole === 'All' ? 'Everyone' : `${n.targetRole}s`}
                      </span>
                      {n.department && n.department !== 'All' && (
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                          {n.department}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">{n.title}</h2>
                    <p className="text-sm text-slate-600 whitespace-pre-line">{n.content}</p>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {n.authorName} ({n.authorRole})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                  </div>

                  {canModify && (
                    <div className="flex items-center gap-1 self-start">
                      <button
                        type="button"
                        onClick={() => openEditModal(n)}
                        aria-label={`Edit ${n.title}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(n)}
                        aria-label={`Delete ${n.title}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Notice Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNotice ? 'Edit Notice' : 'Publish News / Notice'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Midterm Exam Schedule Updated"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={inputClass}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Audience
              </label>
              <select
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className={inputClass}
              >
                <option value="All">All (Teachers &amp; Students)</option>
                {isAdmin && <option value="teacher">Teachers Only</option>}
                <option value="student">Students Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputClass}
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Content *
            </label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write the full announcement details..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Publishing...' : editingNotice ? 'Update Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Notice"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete Notice"
        loading={deleting}
      />
    </div>
  );
}
