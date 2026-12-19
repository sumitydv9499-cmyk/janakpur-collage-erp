import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Eye, Pencil, Trash2, KeyRound } from 'lucide-react';
import { teacherApi, dashboardApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import TeacherFormModal from '../components/TeacherFormModal';
import SetCredentialsModal from '../components/SetCredentialsModal';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass, getInitials } from '../utils/formatters';

const PAGE_SIZE = 10;

export default function Teachers() {
  const toast = useToast();
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [viewingTeacher, setViewingTeacher] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [credTarget, setCredTarget] = useState(null);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.list({
        search: debouncedSearch,
        department,
        status,
      });
      setTeachers(res.data || []);
      setPage(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load teachers.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, status]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  useEffect(() => {
    dashboardApi
      .departments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTeacher) {
        await teacherApi.update(editingTeacher.id, payload);
        toast.success(`Updated faculty ${payload.fullName}.`);
      } else {
        await teacherApi.create(payload);
        toast.success(`Added faculty ${payload.fullName}.`);
      }
      setFormOpen(false);
      fetchTeachers();
    } catch (err) {
      const msg =
        err.response?.data?.details?.join(' ') ||
        err.response?.data?.message ||
        'Operation failed.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.remove(deleteTarget.id);
      toast.success(`Removed teacher ${deleteTarget.fullName}.`);
      setDeleteTarget(null);
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete teacher.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(teachers.length / PAGE_SIZE));
  const pagedTeachers = teachers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Management</h1>
          <p className="text-sm text-slate-500">
            Admin-only directory for managing university faculty and department assignments
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTeacher(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Teacher
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, subject..."
            aria-label="Search teachers"
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          aria-label="Filter teachers by department"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter teachers by status"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Employment Statuses</option>
          <option value="Active">Active</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading teachers..." />
        ) : pagedTeachers.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-700">No teachers found.</p>
          </div>
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Teachers directory" className="table-wrapper">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Faculty</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">ID</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Subject</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Qualification</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Joined</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedTeachers.map((tch) => (
                    <tr key={tch.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                            {getInitials(tch.fullName)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{tch.fullName}</p>
                            <p className="text-xs text-slate-500">{tch.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {tch.teacherId}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{tch.department}</td>
                      <td className="px-4 py-3 text-slate-700">{tch.subject}</td>
                      <td className="px-4 py-3 text-slate-600">{tch.qualification}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(tch.joiningDate)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                            tch.employmentStatus
                          )}`}
                        >
                          {tch.employmentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingTeacher(tch)}
                            aria-label={`View ${tch.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTeacher(tch);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${tch.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCredTarget(tch)}
                            title="Set / Reset Login Password"
                            aria-label={`Set login password for ${tch.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tch)}
                            aria-label={`Delete ${tch.fullName}`}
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
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={teachers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* View Teacher Modal */}
      <Modal
        isOpen={Boolean(viewingTeacher)}
        onClose={() => setViewingTeacher(null)}
        title={`Faculty Profile — ${viewingTeacher?.teacherId || ''}`}
        maxWidth="max-w-lg"
      >
        {viewingTeacher && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Full Name</dt>
              <dd className="font-semibold text-slate-900">{viewingTeacher.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Teacher ID</dt>
              <dd className="font-mono font-semibold text-indigo-700">{viewingTeacher.teacherId}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-slate-800">{viewingTeacher.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="text-slate-800">{viewingTeacher.phoneNumber}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Department</dt>
              <dd className="text-slate-800">{viewingTeacher.department}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Subject</dt>
              <dd className="text-slate-800">{viewingTeacher.subject}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Qualification</dt>
              <dd className="text-slate-800">{viewingTeacher.qualification}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Joining Date</dt>
              <dd className="text-slate-800">{formatDate(viewingTeacher.joiningDate)}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <TeacherFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={editingTeacher}
        departments={departments}
        submitting={submitting}
      />

      <SetCredentialsModal
        isOpen={Boolean(credTarget)}
        onClose={() => setCredTarget(null)}
        target={credTarget}
        role="teacher"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Teacher Record"
        message={`Are you sure you want to delete ${deleteTarget?.fullName} (${deleteTarget?.teacherId})?`}
        confirmText="Delete Teacher"
        loading={deleting}
      />
    </div>
  );
}
