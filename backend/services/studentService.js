const { readJson, writeJson } = require('../utils/fileDb');
const { validateStudentPayload } = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');
const { adminSetUserCredentials } = require('./authService');

const STUDENTS_FILE = 'students.json';

function buildDefaultAcademicHistory(semester, gpa) {
  const semCount = Math.max(1, Math.min(8, Number(semester) || 1));
  const baseGpa = Number(gpa) || 3.2;
  const history = [];
  for (let i = 1; i <= semCount; i += 1) {
    const offset = ((i % 3) - 1) * 0.12;
    const semGpa = Number(Math.max(1.8, Math.min(4.0, baseGpa + offset)).toFixed(2));
    const marks = Math.round((semGpa / 4.0) * 100);
    history.push({
      semester: `Sem ${i}`,
      gpa: semGpa,
      marks,
      credits: 20,
    });
  }
  return history;
}

async function getStudents(query = {}, currentUser) {
  let students = await readJson(STUDENTS_FILE);

  // Students can only view their own record
  if (currentUser.role === 'student') {
    students = students.filter(
      (s) =>
        s.studentId === currentUser.studentId ||
        s.email.toLowerCase() === currentUser.email.toLowerCase()
    );
  }

  const { search, department, semester, status, sortBy = 'studentId', sortOrder = 'asc' } = query;

  if (search) {
    const term = String(search).trim().toLowerCase();
    students = students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(term) ||
        s.studentId.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term) ||
        s.course.toLowerCase().includes(term)
    );
  }

  if (department && department !== 'All') {
    students = students.filter((s) => s.department === department);
  }

  if (semester && semester !== 'All') {
    students = students.filter((s) => Number(s.semester) === Number(semester));
  }

  if (status && status !== 'All') {
    students = students.filter((s) => s.enrollmentStatus === status);
  }

  const direction = sortOrder === 'desc' ? -1 : 1;
  students.sort((a, b) => {
    if (sortBy === 'fullName' || sortBy === 'name') {
      return a.fullName.localeCompare(b.fullName) * direction;
    }
    if (sortBy === 'admissionDate') {
      return (new Date(a.admissionDate) - new Date(b.admissionDate)) * direction;
    }
    if (sortBy === 'gpa') {
      return (Number(a.gpa) - Number(b.gpa)) * direction;
    }
    if (sortBy === 'attendancePercentage') {
      return (Number(a.attendancePercentage) - Number(b.attendancePercentage)) * direction;
    }
    return a.studentId.localeCompare(b.studentId) * direction;
  });

  return students;
}

async function getStudentById(id, currentUser) {
  const students = await readJson(STUDENTS_FILE);
  const student = students.find((s) => s.id === id || s.studentId === id);

  if (!student) {
    throw new AppError('Student record not found.', 404);
  }

  // Enforce student-level ownership check
  if (
    currentUser.role === 'student' &&
    student.studentId !== currentUser.studentId &&
    student.email.toLowerCase() !== currentUser.email.toLowerCase()
  ) {
    throw new AppError('Access denied. You can only view your own student profile.', 403);
  }

  return student;
}

async function createStudent(payload, actor) {
  const errors = validateStudentPayload(payload, false);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const students = await readJson(STUDENTS_FILE);
  const normalizedId = payload.studentId.trim().toUpperCase();
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (students.some((s) => s.studentId.toUpperCase() === normalizedId)) {
    throw new AppError(`Student ID "${normalizedId}" already exists.`, 409);
  }
  if (students.some((s) => s.email.toLowerCase() === normalizedEmail)) {
    throw new AppError(`A student with email "${normalizedEmail}" already exists.`, 409);
  }
  if (
    actor?.role === 'admin' &&
    payload.loginPassword !== undefined &&
    String(payload.loginPassword).trim() !== '' &&
    String(payload.loginPassword).length < 6
  ) {
    throw new AppError('Login password must be at least 6 characters long.', 400);
  }

  const now = new Date().toISOString();
  const semester = Number(payload.semester);
  const gpa = Number(Number(payload.gpa).toFixed(2));
  const attendancePercentage = Number(Number(payload.attendancePercentage).toFixed(1));

  const newStudent = {
    id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId: normalizedId,
    fullName: payload.fullName.trim(),
    email: normalizedEmail,
    phoneNumber: payload.phoneNumber.trim(),
    gender: payload.gender,
    dateOfBirth: payload.dateOfBirth,
    address: payload.address.trim(),
    department: payload.department.trim(),
    course: payload.course.trim(),
    semester,
    admissionDate: payload.admissionDate,
    enrollmentStatus: payload.enrollmentStatus,
    attendancePercentage,
    gpa,
    profileImage: payload.profileImage ? payload.profileImage.trim() : '',
    academicHistory:
      Array.isArray(payload.academicHistory) && payload.academicHistory.length > 0
        ? payload.academicHistory
        : buildDefaultAcademicHistory(semester, gpa),
    createdAt: now,
    updatedAt: now,
  };

  students.push(newStudent);
  await writeJson(STUDENTS_FILE, students);

  if (
    actor?.role === 'admin' &&
    payload.loginPassword &&
    String(payload.loginPassword).trim().length >= 6
  ) {
    await adminSetUserCredentials({
      role: 'student',
      entityId: newStudent.studentId,
      email: newStudent.email,
      fullName: newStudent.fullName,
      password: String(payload.loginPassword),
    });
  }

  await logActivity({
    action: 'CREATED',
    entityType: 'student',
    entityId: newStudent.studentId,
    entityName: newStudent.fullName,
    actor,
    details: `Enrolled ${newStudent.fullName} (${newStudent.studentId}) in ${newStudent.department}`,
  });

  return newStudent;
}

async function updateStudent(id, payload, actor) {
  const errors = validateStudentPayload(payload, true);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const students = await readJson(STUDENTS_FILE);
  const index = students.findIndex((s) => s.id === id || s.studentId === id);

  if (index === -1) {
    throw new AppError('Student record not found.', 404);
  }

  const existing = students[index];
  const nextStudentId = payload.studentId
    ? payload.studentId.trim().toUpperCase()
    : existing.studentId;
  const nextEmail = payload.email ? payload.email.trim().toLowerCase() : existing.email;

  if (
    students.some(
      (s, i) => i !== index && s.studentId.toUpperCase() === nextStudentId
    )
  ) {
    throw new AppError(`Student ID "${nextStudentId}" already exists.`, 409);
  }
  if (
    students.some(
      (s, i) => i !== index && s.email.toLowerCase() === nextEmail
    )
  ) {
    throw new AppError(`A student with email "${nextEmail}" already exists.`, 409);
  }

  const nextSemester =
    payload.semester !== undefined ? Number(payload.semester) : existing.semester;
  const nextGpa =
    payload.gpa !== undefined ? Number(Number(payload.gpa).toFixed(2)) : existing.gpa;

  const updatedStudent = {
    ...existing,
    studentId: nextStudentId,
    fullName: payload.fullName !== undefined ? payload.fullName.trim() : existing.fullName,
    email: nextEmail,
    phoneNumber:
      payload.phoneNumber !== undefined ? payload.phoneNumber.trim() : existing.phoneNumber,
    gender: payload.gender !== undefined ? payload.gender : existing.gender,
    dateOfBirth: payload.dateOfBirth !== undefined ? payload.dateOfBirth : existing.dateOfBirth,
    address: payload.address !== undefined ? payload.address.trim() : existing.address,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    course: payload.course !== undefined ? payload.course.trim() : existing.course,
    semester: nextSemester,
    admissionDate:
      payload.admissionDate !== undefined ? payload.admissionDate : existing.admissionDate,
    enrollmentStatus:
      payload.enrollmentStatus !== undefined
        ? payload.enrollmentStatus
        : existing.enrollmentStatus,
    attendancePercentage:
      payload.attendancePercentage !== undefined
        ? Number(Number(payload.attendancePercentage).toFixed(1))
        : existing.attendancePercentage,
    gpa: nextGpa,
    profileImage:
      payload.profileImage !== undefined ? payload.profileImage.trim() : existing.profileImage,
    academicHistory:
      payload.academicHistory !== undefined
        ? payload.academicHistory
        : payload.semester !== undefined || payload.gpa !== undefined
        ? buildDefaultAcademicHistory(nextSemester, nextGpa)
        : existing.academicHistory,
    updatedAt: new Date().toISOString(),
  };

  students[index] = updatedStudent;
  await writeJson(STUDENTS_FILE, students);

  await logActivity({
    action: 'UPDATED',
    entityType: 'student',
    entityId: updatedStudent.studentId,
    entityName: updatedStudent.fullName,
    actor,
    details: `Updated record for ${updatedStudent.fullName} (${updatedStudent.studentId})`,
  });

  return updatedStudent;
}

async function deleteStudent(id, actor) {
  const students = await readJson(STUDENTS_FILE);
  const index = students.findIndex((s) => s.id === id || s.studentId === id);

  if (index === -1) {
    throw new AppError('Student record not found.', 404);
  }

  const [removed] = students.splice(index, 1);
  await writeJson(STUDENTS_FILE, students);

  // Remove linked user login account if present
  const users = await readJson('users.json');
  const filteredUsers = users.filter(
    (u) =>
      u.studentId !== removed.studentId &&
      u.email.toLowerCase() !== removed.email.toLowerCase()
  );
  if (filteredUsers.length !== users.length) {
    await writeJson('users.json', filteredUsers);
  }

  await logActivity({
    action: 'DELETED',
    entityType: 'student',
    entityId: removed.studentId,
    entityName: removed.fullName,
    actor,
    details: `Removed student ${removed.fullName} (${removed.studentId})`,
  });

  return removed;
}

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
