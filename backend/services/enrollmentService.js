const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const ENROLLMENTS_FILE = 'enrollments.json';
const MENTORS_FILE = 'mentor_assignments.json';
const STUDENTS_FILE = 'students.json';
const TEACHERS_FILE = 'teachers.json';

async function listEnrollments(query = {}) {
  let enrollments = await readJson(ENROLLMENTS_FILE);
  if (query.studentId) {
    enrollments = enrollments.filter((e) => e.studentId === query.studentId);
  }
  if (query.department && query.department !== 'All') {
    enrollments = enrollments.filter((e) => e.department === query.department);
  }
  if (query.semester && query.semester !== 'All') {
    enrollments = enrollments.filter((e) => Number(e.semester) === Number(query.semester));
  }
  enrollments.sort((a, b) => new Date(b.enrolledAt) - new Date(a.enrolledAt));
  return enrollments;
}

async function enrollStudent(payload, actor) {
  const { studentId, course, department, semester, academicYear = '2026-2027', batch = '', section = 'Section A' } = payload;
  if (!studentId || !course || !department || !semester) {
    throw new AppError('Student ID, course, department, and semester are required.', 400);
  }

  const [students, enrollments] = await Promise.all([
    readJson(STUDENTS_FILE),
    readJson(ENROLLMENTS_FILE),
  ]);

  const studentIdx = students.findIndex((s) => s.studentId === studentId);
  if (studentIdx === -1) throw new AppError('Student not found.', 404);

  const semNum = Number(semester);
  const duplicate = enrollments.find(
    (e) => e.studentId === studentId && Number(e.semester) === semNum && e.academicYear === academicYear
  );
  if (duplicate) {
    throw new AppError(`Student ${studentId} is already enrolled in Semester ${semNum} (${academicYear}).`, 409);
  }

  const entry = {
    id: `enr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    studentName: students[studentIdx].fullName,
    course,
    department,
    semester: semNum,
    academicYear,
    batch,
    section,
    status: 'Enrolled',
    enrolledAt: new Date().toISOString(),
  };

  enrollments.push(entry);
  await writeJson(ENROLLMENTS_FILE, enrollments);

  students[studentIdx].semester = semNum;
  students[studentIdx].course = course;
  students[studentIdx].department = department;
  students[studentIdx].updatedAt = new Date().toISOString();
  await writeJson(STUDENTS_FILE, students);

  await logActivity({
    action: 'CREATED',
    entityType: 'enrollment',
    entityId: entry.id,
    entityName: `${studentId} -> Sem ${semNum}`,
    actor,
    details: `Enrolled ${students[studentIdx].fullName} (${studentId}) into ${course}, Sem ${semNum}`,
  });

  return entry;
}

/**
 * Promotes a student to the next semester while preserving historical enrollment records.
 */
async function promoteStudent(payload, actor) {
  const { studentId, targetSemester, academicYear = '2026-2027', section = 'Section A' } = payload;
  if (!studentId || !targetSemester) {
    throw new AppError('Student ID and targetSemester are required.', 400);
  }

  const [students, enrollments] = await Promise.all([
    readJson(STUDENTS_FILE),
    readJson(ENROLLMENTS_FILE),
  ]);

  const studentIdx = students.findIndex((s) => s.studentId === studentId);
  if (studentIdx === -1) throw new AppError('Student not found.', 404);

  const student = students[studentIdx];
  const nextSem = Number(targetSemester);
  if (!Number.isInteger(nextSem) || nextSem < 1 || nextSem > 8) {
    throw new AppError('Target semester must be between 1 and 8.', 400);
  }

  // Mark previous active enrollments as Completed without overwriting them
  enrollments.forEach((e) => {
    if (e.studentId === studentId && e.status === 'Enrolled') {
      e.status = 'Completed';
      e.completedAt = new Date().toISOString();
    }
  });

  const newEnrollment = {
    id: `enr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    studentName: student.fullName,
    course: student.course,
    department: student.department,
    semester: nextSem,
    academicYear,
    section,
    status: 'Enrolled',
    enrolledAt: new Date().toISOString(),
  };

  enrollments.push(newEnrollment);
  await writeJson(ENROLLMENTS_FILE, enrollments);

  student.semester = nextSem;
  student.updatedAt = new Date().toISOString();
  await writeJson(STUDENTS_FILE, students);

  await logActivity({
    action: 'UPDATED',
    entityType: 'promotion',
    entityId: studentId,
    entityName: student.fullName,
    actor,
    details: `Promoted ${student.fullName} (${studentId}) to Semester ${nextSem}`,
  });

  return { student, enrollment: newEnrollment };
}

async function listMentors(currentUser) {
  let mentors = await readJson(MENTORS_FILE);
  if (currentUser.role === 'teacher') {
    mentors = mentors.filter((m) => m.teacherId === currentUser.teacherId);
  } else if (currentUser.role === 'student') {
    mentors = mentors.filter((m) => m.studentId === currentUser.studentId);
  }
  return mentors;
}

async function assignMentor(payload, actor) {
  const { teacherId, studentId, notes = '' } = payload;
  if (!teacherId || !studentId) {
    throw new AppError('Teacher ID and Student ID are required.', 400);
  }

  const [teachers, students, mentors] = await Promise.all([
    readJson(TEACHERS_FILE),
    readJson(STUDENTS_FILE),
    readJson(MENTORS_FILE),
  ]);

  const teacher = teachers.find((t) => t.teacherId === teacherId);
  const student = students.find((s) => s.studentId === studentId);
  if (!teacher) throw new AppError('Teacher not found.', 404);
  if (!student) throw new AppError('Student not found.', 404);

  const existingIdx = mentors.findIndex((m) => m.studentId === studentId);
  const entry = {
    id: existingIdx !== -1 ? mentors[existingIdx].id : `mnt_${Date.now()}`,
    teacherId: teacher.teacherId,
    teacherName: teacher.fullName,
    teacherEmail: teacher.email,
    studentId: student.studentId,
    studentName: student.fullName,
    department: student.department,
    notes,
    assignedAt: new Date().toISOString(),
  };

  if (existingIdx !== -1) mentors[existingIdx] = entry;
  else mentors.push(entry);

  await writeJson(MENTORS_FILE, mentors);

  await logActivity({
    action: 'UPDATED',
    entityType: 'mentor',
    entityId: studentId,
    entityName: `${teacher.fullName} -> ${student.fullName}`,
    actor,
    details: `Assigned ${teacher.fullName} as mentor for ${student.fullName} (${studentId})`,
  });

  return entry;
}

module.exports = {
  listEnrollments,
  enrollStudent,
  promoteStudent,
  listMentors,
  assignMentor,
};
