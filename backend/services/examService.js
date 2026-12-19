const { readJson, writeJson } = require('../utils/fileDb');
const { validateExamPayload } = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const EXAMS_FILE = 'exams.json';
const STUDENTS_FILE = 'students.json';
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function computeGrade(percentage, passed) {
  if (!passed) return 'F';
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  return 'D';
}

function buildExamRecords(rawRecords, maxMarks, passingMarks, studentMap) {
  return rawRecords.map((r) => {
    const marksObtained = Number(Number(r.marksObtained).toFixed(1));
    const percentage = Number(((marksObtained / maxMarks) * 100).toFixed(1));
    const passed = marksObtained >= passingMarks;
    return {
      studentId: r.studentId,
      fullName: r.fullName || studentMap.get(r.studentId) || r.studentId,
      marksObtained,
      percentage,
      grade: computeGrade(percentage, passed),
      passed,
      remarks: r.remarks ? String(r.remarks).trim() : '',
    };
  });
}

function computeExamSummary(records) {
  const total = records.length;
  const passed = records.filter((r) => r.passed).length;
  const failed = total - passed;
  const averageMarks =
    total > 0
      ? Number((records.reduce((s, r) => s + r.marksObtained, 0) / total).toFixed(1))
      : 0;
  const highestMarks =
    total > 0 ? Math.max(...records.map((r) => r.marksObtained)) : 0;

  return { total, passed, failed, averageMarks, highestMarks };
}

function isTeacherEditLocked(exam) {
  const elapsed = Date.now() - new Date(exam.createdAt).getTime();
  return elapsed > TWENTY_FOUR_HOURS_MS;
}

async function getExamRoster({ department, semester }) {
  const students = await readJson(STUDENTS_FILE);
  return students
    .filter((s) => {
      if (s.enrollmentStatus !== 'Active') return false;
      if (department && department !== 'All' && s.department !== department) return false;
      if (semester && semester !== 'All' && Number(s.semester) !== Number(semester)) return false;
      return true;
    })
    .sort((a, b) => a.studentId.localeCompare(b.studentId))
    .map((s) => ({
      id: s.id,
      studentId: s.studentId,
      fullName: s.fullName,
      department: s.department,
      semester: s.semester,
    }));
}

async function getExams(query = {}) {
  let exams = await readJson(EXAMS_FILE);
  const { department, semester, examType, search } = query;

  if (department && department !== 'All') {
    exams = exams.filter((e) => e.department === department);
  }
  if (semester && semester !== 'All') {
    exams = exams.filter((e) => Number(e.semester) === Number(semester));
  }
  if (examType && examType !== 'All') {
    exams = exams.filter((e) => e.examType === examType);
  }
  if (search) {
    const term = String(search).trim().toLowerCase();
    exams = exams.filter(
      (e) =>
        e.examName.toLowerCase().includes(term) ||
        e.subject.toLowerCase().includes(term) ||
        e.department.toLowerCase().includes(term)
    );
  }

  exams.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return exams.map((e) => ({
    ...e,
    teacherEditLocked: isTeacherEditLocked(e),
  }));
}

async function createExam(payload, actor) {
  const errors = validateExamPayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const exams = await readJson(EXAMS_FILE);
  const students = await readJson(STUDENTS_FILE);
  const studentMap = new Map(students.map((s) => [s.studentId, s.fullName]));

  const maxMarks = Number(payload.maxMarks);
  const passingMarks = Number(payload.passingMarks);
  const semester = Number(payload.semester);
  const normalizedName = payload.examName.trim();
  const normalizedSubject = payload.subject.trim();

  const duplicate = exams.find(
    (e) =>
      e.examDate === payload.examDate &&
      e.department === payload.department.trim() &&
      Number(e.semester) === semester &&
      e.subject.toLowerCase() === normalizedSubject.toLowerCase() &&
      e.examName.toLowerCase() === normalizedName.toLowerCase()
  );

  if (duplicate) {
    throw new AppError(
      `Examination "${normalizedName}" for ${normalizedSubject} (${payload.department}, Sem ${semester}) on ${payload.examDate} already exists.`,
      409
    );
  }

  const records = buildExamRecords(payload.records, maxMarks, passingMarks, studentMap);
  const now = new Date().toISOString();

  const newExam = {
    id: `exm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    examName: normalizedName,
    examType: payload.examType,
    subject: normalizedSubject,
    department: payload.department.trim(),
    semester,
    examDate: payload.examDate,
    maxMarks,
    passingMarks,
    enteredById: actor.id,
    enteredByName: actor.fullName,
    enteredByRole: actor.role,
    records,
    summary: computeExamSummary(records),
    createdAt: now,
    updatedAt: now,
  };

  exams.push(newExam);
  await writeJson(EXAMS_FILE, exams);

  await logActivity({
    action: 'CREATED',
    entityType: 'exam',
    entityId: newExam.id,
    entityName: `${newExam.examName} - ${newExam.subject}`,
    actor,
    details: `Entered ${newExam.examName} marks for ${newExam.subject} (${newExam.department}, Sem ${newExam.semester})`,
  });

  return { ...newExam, teacherEditLocked: false };
}

async function updateExam(id, payload, actor) {
  const errors = validateExamPayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const exams = await readJson(EXAMS_FILE);
  const index = exams.findIndex((e) => e.id === id);
  if (index === -1) {
    throw new AppError('Examination record not found.', 404);
  }

  const existing = exams[index];

  // Enforce 24-hour edit lock for Teachers (Admin can edit anytime)
  if (actor.role === 'teacher' && isTeacherEditLocked(existing)) {
    throw new AppError(
      'Edit window expired. Teachers cannot update examination marks after 24 hours of entry. Contact an Administrator.',
      403
    );
  }

  const students = await readJson(STUDENTS_FILE);
  const studentMap = new Map(students.map((s) => [s.studentId, s.fullName]));

  const maxMarks = Number(payload.maxMarks);
  const passingMarks = Number(payload.passingMarks);
  const records = buildExamRecords(payload.records, maxMarks, passingMarks, studentMap);

  const updatedExam = {
    ...existing,
    examName: payload.examName.trim(),
    examType: payload.examType,
    subject: payload.subject.trim(),
    department: payload.department.trim(),
    semester: Number(payload.semester),
    examDate: payload.examDate,
    maxMarks,
    passingMarks,
    records,
    summary: computeExamSummary(records),
    updatedAt: new Date().toISOString(),
  };

  exams[index] = updatedExam;
  await writeJson(EXAMS_FILE, exams);

  await logActivity({
    action: 'UPDATED',
    entityType: 'exam',
    entityId: updatedExam.id,
    entityName: `${updatedExam.examName} - ${updatedExam.subject}`,
    actor,
    details: `Updated ${updatedExam.examName} marks for ${updatedExam.subject}`,
  });

  return { ...updatedExam, teacherEditLocked: isTeacherEditLocked(updatedExam) };
}

async function deleteExam(id, actor) {
  const exams = await readJson(EXAMS_FILE);
  const index = exams.findIndex((e) => e.id === id);
  if (index === -1) {
    throw new AppError('Examination record not found.', 404);
  }

  const [removed] = exams.splice(index, 1);
  await writeJson(EXAMS_FILE, exams);

  await logActivity({
    action: 'DELETED',
    entityType: 'exam',
    entityId: removed.id,
    entityName: `${removed.examName} - ${removed.subject}`,
    actor,
    details: `Deleted examination ${removed.examName} (${removed.subject})`,
  });

  return removed;
}

async function getStudentExamMarks(currentUser) {
  const students = await readJson(STUDENTS_FILE);
  const student = students.find(
    (s) =>
      s.studentId === currentUser.studentId ||
      s.email.toLowerCase() === currentUser.email.toLowerCase()
  );

  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  const exams = await readJson(EXAMS_FILE);
  const results = [];

  for (const exam of exams) {
    const rec = exam.records?.find((r) => r.studentId === student.studentId);
    if (rec) {
      results.push({
        id: exam.id,
        examName: exam.examName,
        examType: exam.examType,
        subject: exam.subject,
        semester: exam.semester,
        examDate: exam.examDate,
        maxMarks: exam.maxMarks,
        passingMarks: exam.passingMarks,
        marksObtained: rec.marksObtained,
        percentage: rec.percentage,
        grade: rec.grade,
        passed: rec.passed,
        remarks: rec.remarks,
      });
    }
  }

  results.sort((a, b) => new Date(b.examDate) - new Date(a.examDate));
  return results;
}

module.exports = {
  getExamRoster,
  getExams,
  createExam,
  updateExam,
  deleteExam,
  getStudentExamMarks,
};
