import { useState, useEffect, useCallback } from 'react';
import { CreditCard, Plus, Receipt, DollarSign } from 'lucide-react';
import { feeApi, studentApi, academicApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatDate } from '../utils/formatters';

export default function FeeManagement() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('invoices');
  const [studentFees, setStudentFees] = useState([]);
  const [structures, setStructures] = useState([]);
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [structModal, setStructModal] = useState(false);
  const [structForm, setStructForm] = useState({ course: '', semester: 5, title: '', amount: 2500, dueDate: '2026-12-31' });

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ studentId: '', feeStructureId: '' });

  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Offline Cash');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sfRes, stRes, payRes] = await Promise.all([
        feeApi.studentFees(),
        feeApi.structures(),
        feeApi.payments(),
      ]);
      setStudentFees(sfRes.data || []);
      const sList = stRes.data || [];
      setStructures(sList);
      setPayments(payRes.data || []);

      if (isAdmin) {
        const [stuRes, crsRes] = await Promise.all([studentApi.list(), academicApi.courses()]);
        const stuList = stuRes.data || [];
        const crsList = crsRes.data || [];
        setStudents(stuList);
        setCourses(crsList);
        if (crsList.length > 0 && !structForm.course) {
          setStructForm((f) => ({ ...f, course: crsList[0].name }));
        }
        if (stuList.length > 0 && sList.length > 0 && !assignForm.studentId) {
          setAssignForm({ studentId: stuList[0].studentId, feeStructureId: sList[0].id });
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load fee records.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateStructure = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await feeApi.createStructure(structForm);
      toast.success('Fee structure created.');
      setStructModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create fee structure.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignFee = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await feeApi.assign(assignForm);
      toast.success('Fee assigned to student.');
      setAssignModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign fee.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    try {
      await feeApi.pay({
        studentFeeId: payTarget.id,
        amount: Number(payAmount),
        method: payMethod,
      });
      toast.success('Payment recorded and receipt generated.');
      setPayTarget(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdmin ? 'Fee Management' : 'My Fees & Receipts'}
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Manage fee structures, student dues, offline payments, and receipts'
              : 'View your semester fee invoices, pending dues, and payment receipts'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStructModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Fee Structure
            </button>
            <button
              type="button"
              onClick={() => setAssignModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Assign Fee
            </button>
          </div>
        )}
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'invoices' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          Fee Invoices ({studentFees.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium ${
            activeTab === 'payments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Receipt className="h-4 w-4" />
          Payment Receipts ({payments.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading fee records..." />
        ) : activeTab === 'invoices' ? (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Fee Title</th>
                  <th className="px-4 py-3.5">Total Due</th>
                  <th className="px-4 py-3.5">Paid</th>
                  <th className="px-4 py-3.5">Balance</th>
                  <th className="px-4 py-3.5">Status</th>
                  {isAdmin && <th className="px-4 py-3.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentFees.map((f) => {
                  const balance = Math.max(0, f.amountDue - f.amountPaid);
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{f.studentName}</p>
                        <p className="text-xs font-mono text-indigo-700">{f.studentId}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{f.title} (Sem {f.semester})</td>
                      <td className="px-4 py-3 font-medium">${f.amountDue}</td>
                      <td className="px-4 py-3 text-emerald-700 font-semibold">${f.amountPaid}</td>
                      <td className="px-4 py-3 text-rose-600 font-semibold">${balance}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            f.status === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : f.status === 'Partial'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {f.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          {balance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayTarget(f);
                                setPayAmount(String(balance));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <DollarSign className="h-3.5 w-3.5" />
                              Record Payment
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Receipt #</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Fee Title</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{p.receiptNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.studentName}</p>
                      <p className="text-xs font-mono text-slate-500">{p.studentId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.title}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">${p.amount}</td>
                    <td className="px-4 py-3 text-slate-600">{p.method}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Structure Modal */}
      <Modal isOpen={structModal} onClose={() => setStructModal(false)} title="Create Fee Structure" maxWidth="max-w-md">
        <form onSubmit={handleCreateStructure} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
            <select value={structForm.course} onChange={(e) => setStructForm({ ...structForm, course: e.target.value })} className={inputClass}>
              {courses.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Title *</label>
            <input required value={structForm.title} onChange={(e) => setStructForm({ ...structForm, title: e.target.value })} placeholder="Exam & Library Fee" className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <input type="number" min="1" max="8" value={structForm.semester} onChange={(e) => setStructForm({ ...structForm, semester: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount ($) *</label>
              <input type="number" min="1" required value={structForm.amount} onChange={(e) => setStructForm({ ...structForm, amount: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setStructModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Create</button>
          </div>
        </form>
      </Modal>

      {/* Assign Fee Modal */}
      <Modal isOpen={assignModal} onClose={() => setAssignModal(false)} title="Assign Fee to Student" maxWidth="max-w-md">
        <form onSubmit={handleAssignFee} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student</label>
            <select value={assignForm.studentId} onChange={(e) => setAssignForm({ ...assignForm, studentId: e.target.value })} className={inputClass}>
              {students.map((s) => <option key={s.studentId} value={s.studentId}>{s.studentId} — {s.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Structure</label>
            <select value={assignForm.feeStructureId} onChange={(e) => setAssignForm({ ...assignForm, feeStructureId: e.target.value })} className={inputClass}>
              {structures.map((st) => <option key={st.id} value={st.id}>{st.title} (${st.amount})</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setAssignModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Assign</button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={Boolean(payTarget)} onClose={() => setPayTarget(null)} title={`Record Payment — ${payTarget?.studentId || ''}`} maxWidth="max-w-md">
        {payTarget && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <p className="text-sm text-slate-600">
              Recording payment for <strong>{payTarget.title}</strong> ({payTarget.studentName}).
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount ($)</label>
              <input type="number" min="1" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={inputClass}>
                <option value="Offline Cash">Offline Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card / POS">Card / POS</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => setPayTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Save Payment</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
