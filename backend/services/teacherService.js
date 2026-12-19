const { readJson, writeJson } = require('../utils/fileDb');
const { validateTeacherPayload } = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');
const { adminSetUserCredentials } = require('./authService');

const TEACHERS_FILE = 'teachers.json';

async function getTeachers(query = {}) {
  let teachers = await readJson(TEACHERS_FILE);
  const { search, department, status, sortBy = 'teacherId', sortOrder = 'asc' } = query;

  if (search) {
    const term = String(search).trim().toLowerCase();
    teachers = teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(term) ||
        t.teacherId.toLowerCase().includes(term) ||
        t.email.toLowerCase().includes(term) ||
        t.subject.toLowerCase().includes(term)
    );
  }

  if (department && department !== 'All') {
    teachers = teachers.filter((t) => t.department === department);
  }

  if (status && status !== 'All') {
    teachers = teachers.filter((t) => t.employmentStatus === status);
  }

  const direction = sortOrder === 'desc' ? -1 : 1;
  teachers.sort((a, b) => {
    if (sortBy === 'fullName' || sortBy === 'name') {
      return a.fullName.localeCompare(b.fullName) * direction;
    }
    if (sortBy === 'joiningDate') {
      return (new Date(a.joiningDate) - new Date(b.joiningDate)) * direction;
    }
    return a.teacherId.localeCompare(b.teacherId) * direction;
  });

  return teachers;
}

async function getTeacherById(id) {
  const teachers = await readJson(TEACHERS_FILE);
  const teacher = teachers.find((t) => t.id === id || t.teacherId === id);
  if (!teacher) {
    throw new AppError('Teacher record not found.', 404);
  }
  return teacher;
}

async function createTeacher(payload, actor) {
  const errors = validateTeacherPayload(payload, false);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const teachers = await readJson(TEACHERS_FILE);
  const normalizedId = payload.teacherId.trim().toUpperCase();
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (teachers.some((t) => t.teacherId.toUpperCase() === normalizedId)) {
    throw new AppError(`Teacher ID "${normalizedId}" already exists.`, 409);
  }
  if (teachers.some((t) => t.email.toLowerCase() === normalizedEmail)) {
    throw new AppError(`A teacher with email "${normalizedEmail}" already exists.`, 409);
  }
  if (
    payload.loginPassword !== undefined &&
    String(payload.loginPassword).trim() !== '' &&
    String(payload.loginPassword).length < 6
  ) {
    throw new AppError('Login password must be at least 6 characters long.', 400);
  }

  const now = new Date().toISOString();
  const newTeacher = {
    id: `tch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    teacherId: normalizedId,
    fullName: payload.fullName.trim(),
    email: normalizedEmail,
    phoneNumber: payload.phoneNumber.trim(),
    gender: payload.gender,
    department: payload.department.trim(),
    subject: payload.subject.trim(),
    qualification: payload.qualification.trim(),
    joiningDate: payload.joiningDate,
    employmentStatus: payload.employmentStatus,
    createdAt: now,
    updatedAt: now,
  };

  teachers.push(newTeacher);
  await writeJson(TEACHERS_FILE, teachers);

  if (payload.loginPassword && String(payload.loginPassword).trim().length >= 6) {
    await adminSetUserCredentials({
      role: 'teacher',
      entityId: newTeacher.teacherId,
      email: newTeacher.email,
      fullName: newTeacher.fullName,
      password: String(payload.loginPassword),
    });
  }

  await logActivity({
    action: 'CREATED',
    entityType: 'teacher',
    entityId: newTeacher.teacherId,
    entityName: newTeacher.fullName,
    actor,
    details: `Added faculty ${newTeacher.fullName} (${newTeacher.teacherId}) to ${newTeacher.department}`,
  });

  return newTeacher;
}

async function updateTeacher(id, payload, actor) {
  const errors = validateTeacherPayload(payload, true);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const teachers = await readJson(TEACHERS_FILE);
  const index = teachers.findIndex((t) => t.id === id || t.teacherId === id);

  if (index === -1) {
    throw new AppError('Teacher record not found.', 404);
  }

  const existing = teachers[index];
  const nextTeacherId = payload.teacherId
    ? payload.teacherId.trim().toUpperCase()
    : existing.teacherId;
  const nextEmail = payload.email ? payload.email.trim().toLowerCase() : existing.email;

  if (
    teachers.some(
      (t, i) => i !== index && t.teacherId.toUpperCase() === nextTeacherId
    )
  ) {
    throw new AppError(`Teacher ID "${nextTeacherId}" already exists.`, 409);
  }
  if (
    teachers.some(
      (t, i) => i !== index && t.email.toLowerCase() === nextEmail
    )
  ) {
    throw new AppError(`A teacher with email "${nextEmail}" already exists.`, 409);
  }

  const updatedTeacher = {
    ...existing,
    teacherId: nextTeacherId,
    fullName: payload.fullName !== undefined ? payload.fullName.trim() : existing.fullName,
    email: nextEmail,
    phoneNumber:
      payload.phoneNumber !== undefined ? payload.phoneNumber.trim() : existing.phoneNumber,
    gender: payload.gender !== undefined ? payload.gender : existing.gender,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    subject: payload.subject !== undefined ? payload.subject.trim() : existing.subject,
    qualification:
      payload.qualification !== undefined ? payload.qualification.trim() : existing.qualification,
    joiningDate: payload.joiningDate !== undefined ? payload.joiningDate : existing.joiningDate,
    employmentStatus:
      payload.employmentStatus !== undefined
        ? payload.employmentStatus
        : existing.employmentStatus,
    updatedAt: new Date().toISOString(),
  };

  teachers[index] = updatedTeacher;
  await writeJson(TEACHERS_FILE, teachers);

  await logActivity({
    action: 'UPDATED',
    entityType: 'teacher',
    entityId: updatedTeacher.teacherId,
    entityName: updatedTeacher.fullName,
    actor,
    details: `Updated faculty ${updatedTeacher.fullName} (${updatedTeacher.teacherId})`,
  });

  return updatedTeacher;
}

async function deleteTeacher(id, actor) {
  const teachers = await readJson(TEACHERS_FILE);
  const index = teachers.findIndex((t) => t.id === id || t.teacherId === id);

  if (index === -1) {
    throw new AppError('Teacher record not found.', 404);
  }

  const [removed] = teachers.splice(index, 1);
  await writeJson(TEACHERS_FILE, teachers);

  // Remove linked user login account if present
  const users = await readJson('users.json');
  const filteredUsers = users.filter(
    (u) =>
      u.teacherId !== removed.teacherId &&
      u.email.toLowerCase() !== removed.email.toLowerCase()
  );
  if (filteredUsers.length !== users.length) {
    await writeJson('users.json', filteredUsers);
  }

  await logActivity({
    action: 'DELETED',
    entityType: 'teacher',
    entityId: removed.teacherId,
    entityName: removed.fullName,
    actor,
    details: `Removed faculty ${removed.fullName} (${removed.teacherId})`,
  });

  return removed;
}

module.exports = {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
};
