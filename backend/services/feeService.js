const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const STRUCTURES_FILE = 'fee_structures.json';
const STUDENT_FEES_FILE = 'student_fees.json';
const PAYMENTS_FILE = 'payments.json';

async function listFeeStructures() {
  return readJson(STRUCTURES_FILE);
}

async function createFeeStructure(payload, actor) {
  const { course, semester, title, amount, dueDate } = payload;
  if (!course || !semester || !title || !amount || Number(amount) <= 0) {
    throw new AppError('Course, semester, title, and positive amount are required.', 400);
  }

  const structures = await readJson(STRUCTURES_FILE);
  const item = {
    id: `fee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    course: course.trim(),
    semester: Number(semester),
    title: title.trim(),
    amount: Number(Number(amount).toFixed(2)),
    dueDate: dueDate || '',
    createdAt: new Date().toISOString(),
  };

  structures.push(item);
  await writeJson(STRUCTURES_FILE, structures);

  await logActivity({
    action: 'CREATED',
    entityType: 'fee_structure',
    entityId: item.id,
    entityName: item.title,
    actor,
    details: `Created fee structure "${item.title}" ($${item.amount}) for ${item.course} Sem ${item.semester}`,
  });

  return item;
}

async function listStudentFees(query = {}, currentUser) {
  let fees = await readJson(STUDENT_FEES_FILE);
  if (currentUser.role === 'student') {
    fees = fees.filter((f) => f.studentId === currentUser.studentId);
  } else if (query.studentId) {
    fees = fees.filter((f) => f.studentId === query.studentId);
  }
  if (query.status && query.status !== 'All') {
    fees = fees.filter((f) => f.status === query.status);
  }
  fees.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return fees;
}

async function assignFeeToStudent(payload, actor) {
  const { studentId, feeStructureId } = payload;
  if (!studentId || !feeStructureId) {
    throw new AppError('Student ID and Fee Structure ID are required.', 400);
  }

  const [students, structures, fees] = await Promise.all([
    readJson('students.json'),
    readJson(STRUCTURES_FILE),
    readJson(STUDENT_FEES_FILE),
  ]);

  const student = students.find((s) => s.studentId === studentId);
  const structure = structures.find((f) => f.id === feeStructureId);
  if (!student) throw new AppError('Student not found.', 404);
  if (!structure) throw new AppError('Fee structure not found.', 404);

  if (fees.some((f) => f.studentId === studentId && f.feeStructureId === feeStructureId)) {
    throw new AppError(`Fee "${structure.title}" is already assigned to ${studentId}.`, 409);
  }

  const entry = {
    id: `sfee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    studentName: student.fullName,
    department: student.department,
    feeStructureId,
    title: structure.title,
    semester: structure.semester,
    amountDue: structure.amount,
    amountPaid: 0,
    dueDate: structure.dueDate,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  fees.push(entry);
  await writeJson(STUDENT_FEES_FILE, fees);

  await logActivity({
    action: 'CREATED',
    entityType: 'student_fee',
    entityId: entry.id,
    entityName: `${studentId} - ${structure.title}`,
    actor,
    details: `Assigned fee "${structure.title}" ($${structure.amount}) to ${student.fullName} (${studentId})`,
  });

  return entry;
}

async function recordPayment(payload, actor) {
  const { studentFeeId, amount, method = 'Offline' } = payload;
  const payAmount = Number(amount);
  if (!studentFeeId || Number.isNaN(payAmount) || payAmount <= 0) {
    throw new AppError('Valid studentFeeId and positive payment amount are required.', 400);
  }

  const [fees, payments] = await Promise.all([
    readJson(STUDENT_FEES_FILE),
    readJson(PAYMENTS_FILE),
  ]);

  const idx = fees.findIndex((f) => f.id === studentFeeId);
  if (idx === -1) throw new AppError('Student fee record not found.', 404);

  const fee = fees[idx];
  const remaining = Number((fee.amountDue - fee.amountPaid).toFixed(2));
  if (payAmount > remaining) {
    throw new AppError(`Payment ($${payAmount}) exceeds remaining balance ($${remaining}).`, 400);
  }

  fee.amountPaid = Number((fee.amountPaid + payAmount).toFixed(2));
  fee.status = fee.amountPaid >= fee.amountDue ? 'Paid' : 'Partial';
  await writeJson(STUDENT_FEES_FILE, fees);

  const receipt = {
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    receiptNumber: `RCP-${Date.now().toString().slice(-6)}`,
    studentFeeId,
    studentId: fee.studentId,
    studentName: fee.studentName,
    title: fee.title,
    amount: payAmount,
    method,
    recordedBy: actor.fullName,
    paidAt: new Date().toISOString(),
  };

  payments.unshift(receipt);
  await writeJson(PAYMENTS_FILE, payments);

  await logActivity({
    action: 'CREATED',
    entityType: 'payment',
    entityId: receipt.receiptNumber,
    entityName: `${fee.studentName} ($${payAmount})`,
    actor,
    details: `Recorded ${method} fee payment ${receipt.receiptNumber} of $${payAmount} for ${fee.studentId}`,
  });

  return { fee, receipt };
}

async function listPayments(currentUser) {
  const payments = await readJson(PAYMENTS_FILE);
  if (currentUser.role === 'student') {
    return payments.filter((p) => p.studentId === currentUser.studentId);
  }
  return payments;
}

module.exports = {
  listFeeStructures,
  createFeeStructure,
  listStudentFees,
  assignFeeToStudent,
  recordPayment,
  listPayments,
};
