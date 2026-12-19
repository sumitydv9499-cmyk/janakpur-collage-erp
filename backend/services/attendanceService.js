const { readJson, writeJson } = require('../utils/fileDb');
const { validateAttendancePayload } = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const ATTENDANCE_FILE = 'attendance.json';
const TEACHER_ATTENDANCE_FILE = 'teacher_attendance.json';
const STUDENTS_FILE = 'students.json';
const TEACHERS_FILE = 'teachers.json';

function computeSummary(records) {
  let present = 0;
  let absent = 0;
  let late = 0;
  for (const r of records) {
    if (r.status === 'Present') present += 1;
    else if (r.status === 'Late') late += 1;
    else absent += 1;
  }
  return { present, absent, late, total: records.length };
}

/**
 * Recalculates attendancePercentage in students.json for students who appear in recorded sessions.
 */
async function syncStudentAttendancePercentages(affectedStudentIds, allSessions) {
  if (!affectedStudentIds || affectedStudentIds.length === 0) return;
  const students = await readJson(STUDENTS_FILE);
  let changed = false;

  for (const student of students) {
    if (!affectedStudentIds.includes(student.studentId)) continue;

    let totalSessions = 0;
    let earnedPoints = 0;
    for (const session of allSessions) {
      const match = session.records?.find((r) => r.studentId === student.studentId);
      if (match) {
        totalSessions += 1;
        if (match.status === 'Present') earnedPoints += 1;
        else if (match.status === 'Late') earnedPoints += 0.75;
      }
    }

    if (totalSessions > 0) {
      student.attendancePercentage = Number(((earnedPoints / totalSessions) * 100).toFixed(1));
      student.updatedAt = new Date().toISOString();
      changed = true;
    }
  }

  if (changed) {
    await writeJson(STUDENTS_FILE, students);
  }
}

async function getClassRoster({ department, semester }) {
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
      attendancePercentage: s.attendancePercentage,
    }));
}

async function getAttendanceSessions(query = {}) {
  let sessions = await readJson(ATTENDANCE_FILE);
  const { department, semester, date, search } = query;

  if (department && department !== 'All') {
    sessions = sessions.filter((s) => s.department === department);
  }
  if (semester && semester !== 'All') {
    sessions = sessions.filter((s) => Number(s.semester) === Number(semester));
  }
  if (date) {
    sessions = sessions.filter((s) => s.date === date);
  }
  if (search) {
    const term = String(search).trim().toLowerCase();
    sessions = sessions.filter(
      (s) =>
        s.subject.toLowerCase().includes(term) ||
        s.department.toLowerCase().includes(term) ||
        s.takenByName.toLowerCase().includes(term)
    );
  }

  sessions.sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.updatedAt) - new Date(a.updatedAt));
  return sessions;
}

async function createAttendanceSession(payload, actor) {
  const errors = validateAttendancePayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const sessions = await readJson(ATTENDANCE_FILE);
  const students = await readJson(STUDENTS_FILE);
  const studentMap = new Map(students.map((s) => [s.studentId, s.fullName]));

  const normalizedSubject = payload.subject.trim();
  const semester = Number(payload.semester);

  const duplicate = sessions.find(
    (s) =>
      s.date === payload.date &&
      s.department === payload.department &&
      Number(s.semester) === semester &&
      s.subject.toLowerCase() === normalizedSubject.toLowerCase()
  );

  if (duplicate) {
    throw new AppError(
      `Attendance for ${normalizedSubject} (${payload.department}, Sem ${semester}) on ${payload.date} already exists. Please edit the existing session.`,
      409
    );
  }

  const records = payload.records.map((r) => ({
    studentId: r.studentId,
    fullName: r.fullName || studentMap.get(r.studentId) || r.studentId,
    status: r.status,
  }));

  const now = new Date().toISOString();
  const newSession = {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: payload.date,
    department: payload.department.trim(),
    semester,
    subject: normalizedSubject,
    takenById: actor.id,
    takenByName: actor.fullName,
    takenByRole: actor.role,
    records,
    summary: computeSummary(records),
    createdAt: now,
    updatedAt: now,
  };

  sessions.push(newSession);
  await writeJson(ATTENDANCE_FILE, sessions);
  await syncStudentAttendancePercentages(
    records.map((r) => r.studentId),
    sessions
  );

  await logActivity({
    action: 'CREATED',
    entityType: 'attendance',
    entityId: newSession.id,
    entityName: `${newSession.subject} (Sem ${newSession.semester})`,
    actor,
    details: `Recorded class attendance for ${newSession.subject} (${newSession.department}, Sem ${newSession.semester}) on ${newSession.date} — ${newSession.summary.present}/${newSession.summary.total} present`,
  });

  return newSession;
}

async function updateAttendanceSession(id, payload, actor) {
  const errors = validateAttendancePayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const sessions = await readJson(ATTENDANCE_FILE);
  const index = sessions.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new AppError('Attendance session not found.', 404);
  }

  const students = await readJson(STUDENTS_FILE);
  const studentMap = new Map(students.map((s) => [s.studentId, s.fullName]));

  const existing = sessions[index];
  const records = payload.records.map((r) => ({
    studentId: r.studentId,
    fullName: r.fullName || studentMap.get(r.studentId) || r.studentId,
    status: r.status,
  }));

  const updated = {
    ...existing,
    date: payload.date,
    department: payload.department.trim(),
    semester: Number(payload.semester),
    subject: payload.subject.trim(),
    records,
    summary: computeSummary(records),
    updatedAt: new Date().toISOString(),
  };

  sessions[index] = updated;
  await writeJson(ATTENDANCE_FILE, sessions);

  const affectedIds = Array.from(
    new Set([...existing.records.map((r) => r.studentId), ...records.map((r) => r.studentId)])
  );
  await syncStudentAttendancePercentages(affectedIds, sessions);

  await logActivity({
    action: 'UPDATED',
    entityType: 'attendance',
    entityId: updated.id,
    entityName: `${updated.subject} (Sem ${updated.semester})`,
    actor,
    details: `Updated attendance for ${updated.subject} on ${updated.date} — ${updated.summary.present}/${updated.summary.total} present`,
  });

  return updated;
}

async function deleteAttendanceSession(id, actor) {
  const sessions = await readJson(ATTENDANCE_FILE);
  const index = sessions.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new AppError('Attendance session not found.', 404);
  }

  const [removed] = sessions.splice(index, 1);
  await writeJson(ATTENDANCE_FILE, sessions);
  await syncStudentAttendancePercentages(
    removed.records.map((r) => r.studentId),
    sessions
  );

  await logActivity({
    action: 'DELETED',
    entityType: 'attendance',
    entityId: removed.id,
    entityName: `${removed.subject} (${removed.date})`,
    actor,
    details: `Deleted attendance session for ${removed.subject} on ${removed.date}`,
  });

  return removed;
}

async function getStudentAttendanceHistory(currentUser) {
  const students = await readJson(STUDENTS_FILE);
  const student = students.find(
    (s) =>
      s.studentId === currentUser.studentId ||
      s.email.toLowerCase() === currentUser.email.toLowerCase()
  );

  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  const sessions = await readJson(ATTENDANCE_FILE);
  const history = [];

  for (const session of sessions) {
    const rec = session.records?.find((r) => r.studentId === student.studentId);
    if (rec) {
      history.push({
        id: session.id,
        date: session.date,
        subject: session.subject,
        department: session.department,
        semester: session.semester,
        status: rec.status,
        takenByName: session.takenByName,
      });
    }
  }

  history.sort((a, b) => new Date(b.date) - new Date(a.date));
  return {
    studentId: student.studentId,
    attendancePercentage: student.attendancePercentage,
    sessions: history,
  };
}

function computeTeacherSummary(records) {
  let present = 0;
  let absent = 0;
  let late = 0;
  let onLeave = 0;
  for (const r of records) {
    if (r.status === 'Present') present += 1;
    else if (r.status === 'Late') late += 1;
    else if (r.status === 'On Leave') onLeave += 1;
    else absent += 1;
  }
  return { present, absent, late, onLeave, total: records.length };
}

async function getTeacherRoster({ department } = {}) {
  const teachers = await readJson(TEACHERS_FILE);
  return teachers
    .filter((t) => {
      if (t.employmentStatus === 'Inactive') return false;
      if (department && department !== 'All' && t.department !== department) return false;
      return true;
    })
    .sort((a, b) => a.teacherId.localeCompare(b.teacherId))
    .map((t) => ({
      id: t.id,
      teacherId: t.teacherId,
      fullName: t.fullName,
      department: t.department,
      subject: t.subject,
      employmentStatus: t.employmentStatus,
    }));
}

async function getTeacherAttendanceSessions(query = {}) {
  let sessions = await readJson(TEACHER_ATTENDANCE_FILE);
  const { department, date, search } = query;

  if (department && department !== 'All') {
    sessions = sessions.filter((s) => s.department === department);
  }
  if (date) {
    sessions = sessions.filter((s) => s.date === date);
  }
  if (search) {
    const term = String(search).trim().toLowerCase();
    sessions = sessions.filter(
      (s) =>
        s.department.toLowerCase().includes(term) ||
        s.takenByName.toLowerCase().includes(term)
    );
  }

  sessions.sort(
    (a, b) => new Date(b.date) - new Date(a.date) || new Date(b.updatedAt) - new Date(a.updatedAt)
  );
  return sessions;
}

async function createTeacherAttendanceSession(payload, actor) {
  const { validateTeacherAttendancePayload } = require('../utils/validators');
  const errors = validateTeacherAttendancePayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const sessions = await readJson(TEACHER_ATTENDANCE_FILE);
  const teachers = await readJson(TEACHERS_FILE);
  const teacherMap = new Map(teachers.map((t) => [t.teacherId, t]));

  const dept = payload.department.trim();
  const duplicate = sessions.find(
    (s) => s.date === payload.date && s.department === dept
  );

  if (duplicate) {
    throw new AppError(
      `Teacher attendance for ${dept} on ${payload.date} already exists. Please edit the existing session.`,
      409
    );
  }

  const records = payload.records.map((r) => {
    const t = teacherMap.get(r.teacherId);
    return {
      teacherId: r.teacherId,
      fullName: r.fullName || t?.fullName || r.teacherId,
      subject: r.subject || t?.subject || '',
      department: t?.department || dept,
      status: r.status,
    };
  });

  const now = new Date().toISOString();
  const newSession = {
    id: `tatt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: payload.date,
    department: dept,
    takenById: actor.id,
    takenByName: actor.fullName,
    records,
    summary: computeTeacherSummary(records),
    createdAt: now,
    updatedAt: now,
  };

  sessions.push(newSession);
  await writeJson(TEACHER_ATTENDANCE_FILE, sessions);

  await logActivity({
    action: 'CREATED',
    entityType: 'teacher_attendance',
    entityId: newSession.id,
    entityName: `${newSession.department} (${newSession.date})`,
    actor,
    details: `Recorded faculty attendance for ${newSession.department} on ${newSession.date} — ${newSession.summary.present}/${newSession.summary.total} present`,
  });

  return newSession;
}

async function updateTeacherAttendanceSession(id, payload, actor) {
  const { validateTeacherAttendancePayload } = require('../utils/validators');
  const errors = validateTeacherAttendancePayload(payload);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const sessions = await readJson(TEACHER_ATTENDANCE_FILE);
  const index = sessions.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new AppError('Teacher attendance session not found.', 404);
  }

  const teachers = await readJson(TEACHERS_FILE);
  const teacherMap = new Map(teachers.map((t) => [t.teacherId, t]));

  const existing = sessions[index];
  const records = payload.records.map((r) => {
    const t = teacherMap.get(r.teacherId);
    return {
      teacherId: r.teacherId,
      fullName: r.fullName || t?.fullName || r.teacherId,
      subject: r.subject || t?.subject || '',
      department: t?.department || existing.department,
      status: r.status,
    };
  });

  const updated = {
    ...existing,
    date: payload.date,
    department: payload.department.trim(),
    records,
    summary: computeTeacherSummary(records),
    updatedAt: new Date().toISOString(),
  };

  sessions[index] = updated;
  await writeJson(TEACHER_ATTENDANCE_FILE, sessions);

  await logActivity({
    action: 'UPDATED',
    entityType: 'teacher_attendance',
    entityId: updated.id,
    entityName: `${updated.department} (${updated.date})`,
    actor,
    details: `Updated faculty attendance for ${updated.department} on ${updated.date} — ${updated.summary.present}/${updated.summary.total} present`,
  });

  return updated;
}

async function deleteTeacherAttendanceSession(id, actor) {
  const sessions = await readJson(TEACHER_ATTENDANCE_FILE);
  const index = sessions.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new AppError('Teacher attendance session not found.', 404);
  }

  const [removed] = sessions.splice(index, 1);
  await writeJson(TEACHER_ATTENDANCE_FILE, sessions);

  await logActivity({
    action: 'DELETED',
    entityType: 'teacher_attendance',
    entityId: removed.id,
    entityName: `${removed.department} (${removed.date})`,
    actor,
    details: `Deleted faculty attendance for ${removed.department} on ${removed.date}`,
  });

  return removed;
}

module.exports = {
  getClassRoster,
  getAttendanceSessions,
  createAttendanceSession,
  updateAttendanceSession,
  deleteAttendanceSession,
  getStudentAttendanceHistory,
  getTeacherRoster,
  getTeacherAttendanceSessions,
  createTeacherAttendanceSession,
  updateTeacherAttendanceSession,
  deleteTeacherAttendanceSession,
};
