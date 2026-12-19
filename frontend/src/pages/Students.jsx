import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
  Filter,
  KeyRound,
} from 'lucide-react';
import { studentApi, dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StudentFormModal from '../components/StudentFormModal';
import SetCredentialsModal from '../components/SetCredentialsModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass, getInitials } from '../utils/formatters';

const PAGE_SIZE = 10;

export default function Students() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [department, setDepartment] = useState('All');
  const [semester, setSemester] = useState('All');
  const [status, setStatus] = useState('All');
  const [sortBy, setSortBy] = useState('studentId');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [credTarget, setCredTarget] = useState(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.list({
        search: debouncedSearch,
        department,
        semester,
        status,
        sortBy,
        sortOrder,
      });
      setStudents(res.data || []);
      setPage(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, semester, status, sortBy, sortOrder]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    dashboardApi
      .departments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (stu) => {
    setEditingStudent(stu);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editingStudent) {
        await studentApi.update(editingStudent.id, payload);
        toast.success(`Updated student ${payload.fullName}.`);
      } else {
        await studentApi.create(payload);
        toast.success(`Added student ${payload.fullName}.`);
      }
      setFormOpen(false);
      fetchStudents();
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
      await studentApi.remove(deleteTarget.id);
      toast.success(`Deleted student ${deleteTarget.fullName}.`);
      setDeleteTarget(null);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete student.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const pagedStudents = students.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Management</h1>
          <p className="text-sm text-slate-500">
            Search, filter, enroll, and manage student academic records
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, Student ID, or email..."
              aria-label="Search students"
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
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
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            aria-label="Filter by semester"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Graduated">Graduated</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5" />
            <span>
              Showing <strong className="text-slate-700">{students.length}</strong> matching students
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort students by"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <option value="studentId">Student ID</option>
              <option value="fullName">Name</option>
              <option value="admissionDate">Admission Date</option>
              <option value="gpa">GPA</option>
              <option value="attendancePercentage">Attendance</option>
            </select>
            <button
              type="button"
              onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {sortOrder === 'asc' ? 'Asc ↑' : 'Desc ↓'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading students..." />
        ) : pagedStudents.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-700">No students match your filters.</p>
            <p className="mt-1 text-xs text-slate-500">Try adjusting your search or filter criteria.</p>
          </div>
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Students directory" className="table-wrapper">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Student</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">ID</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Department</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Sem</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Attendance</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">GPA</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Admission</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedStudents.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {getInitials(stu.fullName)}
                          </div>
                          <div>
                            <Link
                              to={`/students/${stu.id}`}
                              className="font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {stu.fullName}
                            </Link>
                            <p className="text-xs text-slate-500">{stu.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {stu.studentId}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate" title={stu.department}>
                        {stu.department}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">Sem {stu.semester}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            stu.attendancePercentage >= 75 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {stu.attendancePercentage}%
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                        {stu.gpa}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(stu.admissionDate)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                            stu.enrollmentStatus
                          )}`}
                        >
                          {stu.enrollmentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/students/${stu.id}`}
                            aria-label={`View ${stu.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(stu)}
                            aria-label={`Edit ${stu.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => setCredTarget(stu)}
                                title="Set / Reset Login Password"
                                aria-label={`Set login password for ${stu.fullName}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                              >
                                <KeyRound className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(stu)}
                                aria-label={`Delete ${stu.fullName}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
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
              totalItems={students.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <StudentFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={editingStudent}
        departments={departments}
        submitting={submitting}
        isAdmin={isAdmin}
      />

      <SetCredentialsModal
        isOpen={Boolean(credTarget)}
        onClose={() => setCredTarget(null)}
        target={credTarget}
        role="student"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Student Record"
        message={`Are you sure you want to permanently remove ${deleteTarget?.fullName} (${deleteTarget?.studentId})? This action cannot be undone.`}
        confirmText="Delete Student"
        loading={deleting}
      />
    </div>
  );
}
