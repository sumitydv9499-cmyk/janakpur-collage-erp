import { useState, useEffect, useCallback } from 'react';
import { Calendar, CheckCircle2, XCircle, Plus, Trash2, ClipboardCheck } from 'lucide-react';
import { calendarApi, approvalApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatDate, formatRelativeTime } from '../utils/formatters';

export function AcademicCalendarPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', eventType: 'Holiday', startDate: '', endDate: '', description: '' });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await calendarApi.list();
      setEvents(res.data || []);
    } catch {
      toast.error('Failed to load academic calendar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await calendarApi.create(form);
      toast.success('Calendar event added.');
      setModalOpen(false);
      setForm({ title: '', eventType: 'Holiday', startDate: '', endDate: '', description: '' });
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add event.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await calendarApi.remove(id);
      toast.success('Event removed.');
      loadEvents();
    } catch {
      toast.error('Delete failed.');
    }
  };

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic Calendar &amp; Holidays</h1>
          <p className="text-sm text-slate-500">University holidays, examination dates, and institutional events</p>
        </div>
        {isAdmin && (
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            <Plus className="h-4 w-4" />
            Add Event / Holiday
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading calendar..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div key={ev.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${ev.eventType === 'Holiday' ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                  {ev.eventType}
                </span>
                <h2 className="text-base font-bold text-slate-900">{ev.title}</h2>
                <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(ev.startDate)}{ev.endDate && ev.endDate !== ev.startDate ? ` – ${formatDate(ev.endDate)}` : ''}
                </p>
                {ev.description && <p className="text-sm text-slate-600">{ev.description}</p>}
              </div>
              {isAdmin && (
                <button type="button" onClick={() => handleDelete(ev.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete event">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Calendar Event" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
            <select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })} className={inputClass}>
              <option value="Holiday">Holiday</option>
              <option value="Examination">Examination</option>
              <option value="Event">Event</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
              <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ApprovalsCenterPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [reqForm, setReqForm] = useState({ requestType: 'Document Request', details: '' });

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await approvalApi.list();
      setRequests(res.data || []);
    } catch {
      toast.error('Failed to load approval requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await approvalApi.submit(reqForm);
      toast.success('Request submitted for review.');
      setSubmitOpen(false);
      setReqForm({ requestType: 'Document Request', details: '' });
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    }
  };

  const handleReview = async (id, status) => {
    try {
      await approvalApi.review(id, { status, remarks: `${status} by ${user.fullName}` });
      toast.success(`Request ${status.toLowerCase()}.`);
      loadRequests();
    } catch {
      toast.error('Review failed.');
    }
  };

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdmin ? 'Approval Center' : 'My Academic Requests'}
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Review student document, profile correction, attendance, and rechecking requests'
              : 'Submit academic, document, or correction requests and track approval status'}
          </p>
        </div>
        {!isAdmin && (
          <button type="button" onClick={() => setSubmitOpen(true)} className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            <Plus className="h-4 w-4" />
            New Request
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading requests..." />
        ) : requests.length === 0 ? (
          <div className="py-16 text-center">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">No requests found.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {r.requestType}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : r.status === 'Rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {r.status}
                    </span>
                    <span className="text-xs text-slate-400">{formatRelativeTime(r.createdAt)}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{r.details}</p>
                  <p className="text-xs text-slate-500">
                    Requester: {r.requesterName} ({r.studentId})
                    {r.reviewedBy ? ` · Reviewed by ${r.reviewedBy}` : ''}
                  </p>
                </div>

                {isAdmin && r.status === 'Pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReview(r.id, 'Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview(r.id, 'Rejected')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit Academic Request" maxWidth="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Request Type</label>
            <select value={reqForm.requestType} onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })} className={inputClass}>
              <option value="Document Request">Document Request</option>
              <option value="Profile Correction">Profile Correction</option>
              <option value="Attendance Correction">Attendance Correction</option>
              <option value="Result Rechecking">Result Rechecking</option>
              <option value="General">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details *</label>
            <textarea rows={3} required value={reqForm.details} onChange={(e) => setReqForm({ ...reqForm, details: e.target.value })} className={inputClass} />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setSubmitOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Submit</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
