const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const RESULTS_FILE = 'results.json';
const STUDENTS_FILE = 'students.json';

const GRADE_POINT_MAP = {
  'O': 10,
  'A+': 9,
  'A': 8,
  'B+': 7,
  'B': 6,
  'C': 5,
  'D': 4,
  'F': 0,
};

function computeResultMetrics(subjects, cgpaOverride = null, cumulativeCreditsOverride = null) {
  let totalCredits = 0;
  let totalCreditPoints = 0;
  const unclear = [];

  const normalizedSubjects = subjects.map((s) => {
    const credit = Number(s.credit) || 0;
    const grade = String(s.grade || 'F').trim().toUpperCase();
    const gp =
      s.gradePoint !== undefined && s.gradePoint !== ''
        ? Number(s.gradePoint)
        : GRADE_POINT_MAP[grade] ?? 0;
    const passed = grade !== 'F' && gp > 0;
    const creditGradePoint = Number((credit * gp).toFixed(2));

    totalCredits += credit;
    totalCreditPoints += creditGradePoint;
    if (!passed) unclear.push(String(s.subjectCode || '').trim().toUpperCase());

    return {
      subjectCode: String(s.subjectCode || '').trim().toUpperCase(),
      subjectTitle: String(s.subjectTitle || '').trim().toUpperCase(),
      credit,
      grade,
      gradePoint: gp,
      creditGradePoint,
      passed,
    };
  });

  const sgpa = totalCredits > 0 ? Number((totalCreditPoints / totalCredits).toFixed(2)) : 0;
  const cgpa =
    cgpaOverride !== null && cgpaOverride !== '' && !Number.isNaN(Number(cgpaOverride))
      ? Number(Number(cgpaOverride).toFixed(2))
      : sgpa;
  const cumulativeCredits =
    cumulativeCreditsOverride !== null &&
    cumulativeCreditsOverride !== '' &&
    !Number.isNaN(Number(cumulativeCreditsOverride))
      ? Number(cumulativeCreditsOverride)
      : totalCredits;

  const equivalentPercentage = Number((cgpa * 10).toFixed(1));
  const resultStatus = unclear.length === 0 ? 'PASS' : unclear.length <= 2 ? 'ATKT' : 'FAIL';
  const division =
    resultStatus !== 'PASS'
      ? 'With Held'
      : cgpa >= 7.5
      ? 'First Division with Distinction'
      : cgpa >= 6.0
      ? 'First Division'
      : cgpa >= 5.0
      ? 'Second Division'
      : 'Pass';

  return {
    subjects: normalizedSubjects,
    totalCredits,
    totalCreditPoints: Number(totalCreditPoints.toFixed(2)),
    sgpa,
    cgpa,
    cumulativeCredits,
    equivalentPercentage,
    resultStatus,
    division,
    unclearSubjectCodes: unclear.join(', '),
  };
}

async function listResults(query = {}, currentUser) {
  let results = await readJson(RESULTS_FILE);

  if (currentUser.role === 'student') {
    const students = await readJson(STUDENTS_FILE);
    const stu = students.find(
      (s) =>
        s.studentId === currentUser.studentId ||
        s.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    const targetId = stu?.studentId || currentUser.studentId;
    results = results.filter((r) => r.published === true && r.studentId === targetId);
  } else {
    if (query.studentId) {
      results = results.filter((r) => r.studentId === query.studentId);
    }
    if (query.semester && query.semester !== 'All') {
      results = results.filter((r) => Number(r.semester) === Number(query.semester));
    }
  }

  results.sort((a, b) => Number(b.semester) - Number(a.semester) || new Date(b.createdAt) - new Date(a.createdAt));
  return results;
}

async function getResultById(id, currentUser) {
  const results = await readJson(RESULTS_FILE);
  const item = results.find((r) => r.id === id);
  if (!item) throw new AppError('Examination result not found.', 404);

  if (currentUser.role === 'student') {
    if (!item.published || item.studentId !== currentUser.studentId) {
      throw new AppError('Access denied.', 403);
    }
  }
  return item;
}

async function createResult(payload, actor) {
  const { studentId, className, examTitle, semester, subjects } = payload;
  if (!studentId || !className || !examTitle || !semester || !Array.isArray(subjects) || subjects.length === 0) {
    throw new AppError('Student ID, className, examTitle, semester, and at least one subject are required.', 400);
  }

  const [students, results] = await Promise.all([
    readJson(STUDENTS_FILE),
    readJson(RESULTS_FILE),
  ]);

  const student = students.find((s) => s.studentId === studentId);
  if (!student) throw new AppError('Student not found.', 404);

  const metrics = computeResultMetrics(subjects, payload.cgpa, payload.cumulativeCredits);
  const now = new Date().toISOString();

  const item = {
    id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId: student.studentId,
    studentName: student.fullName,
    fatherName: payload.fatherName || '—',
    motherName: payload.motherName || '—',
    enrollmentNo: payload.enrollmentNo || student.id.toUpperCase(),
    rollNo: payload.rollNo || student.studentId,
    course: payload.course || student.course,
    branch: payload.branch || `${student.course} (${student.department})`,
    semester: Number(semester),
    className: className.trim(),
    examTitle: examTitle.trim(),
    published: payload.published !== undefined ? Boolean(payload.published) : true,
    ...metrics,
    createdAt: now,
    updatedAt: now,
  };

  results.unshift(item);
  await writeJson(RESULTS_FILE, results);

  await logActivity({
    action: 'CREATED',
    entityType: 'exam_result',
    entityId: item.id,
    entityName: `${item.studentId} - Sem ${item.semester}`,
    actor,
    details: `Created examination result "${item.examTitle}" for ${item.studentName} (SGPA: ${item.sgpa})`,
  });

  return item;
}

async function updateResult(id, payload, actor) {
  const results = await readJson(RESULTS_FILE);
  const idx = results.findIndex((r) => r.id === id);
  if (idx === -1) throw new AppError('Examination result not found.', 404);

  const existing = results[idx];
  const subjects = Array.isArray(payload.subjects) && payload.subjects.length > 0
    ? payload.subjects
    : existing.subjects;

  const metrics = computeResultMetrics(
    subjects,
    payload.cgpa !== undefined ? payload.cgpa : existing.cgpa,
    payload.cumulativeCredits !== undefined ? payload.cumulativeCredits : existing.cumulativeCredits
  );

  const updated = {
    ...existing,
    fatherName: payload.fatherName !== undefined ? payload.fatherName : existing.fatherName,
    motherName: payload.motherName !== undefined ? payload.motherName : existing.motherName,
    className: payload.className !== undefined ? payload.className.trim() : existing.className,
    examTitle: payload.examTitle !== undefined ? payload.examTitle.trim() : existing.examTitle,
    semester: payload.semester !== undefined ? Number(payload.semester) : existing.semester,
    published: payload.published !== undefined ? Boolean(payload.published) : existing.published,
    ...metrics,
    updatedAt: new Date().toISOString(),
  };

  results[idx] = updated;
  await writeJson(RESULTS_FILE, results);

  await logActivity({
    action: 'UPDATED',
    entityType: 'exam_result',
    entityId: updated.id,
    entityName: `${updated.studentId} - Sem ${updated.semester}`,
    actor,
    details: `Updated examination result for ${updated.studentName} (SGPA: ${updated.sgpa})`,
  });

  return updated;
}

async function togglePublishResult(id, published, actor) {
  const results = await readJson(RESULTS_FILE);
  const idx = results.findIndex((r) => r.id === id);
  if (idx === -1) throw new AppError('Examination result not found.', 404);

  results[idx].published = Boolean(published);
  results[idx].updatedAt = new Date().toISOString();
  await writeJson(RESULTS_FILE, results);

  await logActivity({
    action: 'UPDATED',
    entityType: 'exam_result',
    entityId: id,
    entityName: results[idx].examTitle,
    actor,
    details: `${results[idx].published ? 'Published' : 'Unpublished'} result for ${results[idx].studentId}`,
  });

  return results[idx];
}

async function deleteResult(id, actor) {
  const results = await readJson(RESULTS_FILE);
  const idx = results.findIndex((r) => r.id === id);
  if (idx === -1) throw new AppError('Examination result not found.', 404);

  const [removed] = results.splice(idx, 1);
  await writeJson(RESULTS_FILE, results);

  await logActivity({
    action: 'DELETED',
    entityType: 'exam_result',
    entityId: id,
    entityName: removed.examTitle,
    actor,
    details: `Deleted examination result for ${removed.studentId}`,
  });

  return removed;
}

module.exports = {
  listResults,
  getResultById,
  createResult,
  updateResult,
  togglePublishResult,
  deleteResult,
};
