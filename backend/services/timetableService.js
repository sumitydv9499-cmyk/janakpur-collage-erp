const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const TIMETABLE_FILE = 'timetable.json';

async function listTimetable(query = {}, currentUser) {
  let entries = await readJson(TIMETABLE_FILE);

  if (currentUser.role === 'teacher') {
    entries = entries.filter(
      (e) => e.published && (e.teacherId === currentUser.teacherId || !query.mine)
    );
  } else if (currentUser.role === 'student') {
    const students = await readJson('students.json');
    const stu = students.find(
      (s) =>
        s.studentId === currentUser.studentId ||
        s.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    entries = entries.filter(
      (e) =>
        e.published &&
        (!stu || (e.department === stu.department && Number(e.semester) === Number(stu.semester)))
    );
  }

  if (query.department && query.department !== 'All') {
    entries = entries.filter((e) => e.department === query.department);
  }
  if (query.semester && query.semester !== 'All') {
    entries = entries.filter((e) => Number(e.semester) === Number(query.semester));
  }
  if (query.teacherId && query.teacherId !== 'All') {
    entries = entries.filter((e) => e.teacherId === query.teacherId);
  }
  if (query.dayOfWeek && query.dayOfWeek !== 'All') {
    entries = entries.filter((e) => e.dayOfWeek === query.dayOfWeek);
  }

  const dayOrder = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
  entries.sort(
    (a, b) => (dayOrder[a.dayOfWeek] || 9) - (dayOrder[b.dayOfWeek] || 9) || Number(a.period) - Number(b.period)
  );
  return entries;
}

function checkConflicts(entries, candidate, excludeId = null) {
  const conflicts = [];
  for (const e of entries) {
    if (excludeId && e.id === excludeId) continue;
    if (e.dayOfWeek !== candidate.dayOfWeek || Number(e.period) !== Number(candidate.period)) continue;

    if (e.teacherId === candidate.teacherId) {
      conflicts.push(`Teacher ${candidate.teacherName || candidate.teacherId} is already booked on ${candidate.dayOfWeek} Period ${candidate.period}.`);
    }
    if (e.classroom.toLowerCase() === candidate.classroom.toLowerCase()) {
      conflicts.push(`Classroom ${candidate.classroom} is already occupied on ${candidate.dayOfWeek} Period ${candidate.period}.`);
    }
    if (
      e.department === candidate.department &&
      Number(e.semester) === Number(candidate.semester) &&
      e.section === candidate.section
    ) {
      conflicts.push(`${candidate.department} Sem ${candidate.semester} (${candidate.section}) already has a class on ${candidate.dayOfWeek} Period ${candidate.period}.`);
    }
  }
  return conflicts;
}

async function createTimetableEntry(payload, actor) {
  const {
    dayOfWeek,
    period,
    startTime,
    endTime,
    classroom,
    subjectName,
    teacherId,
    teacherName,
    department,
    semester,
    section = 'Section A',
    published = true,
  } = payload;

  if (!dayOfWeek || !period || !startTime || !endTime || !classroom || !subjectName || !teacherId || !department || !semester) {
    throw new AppError('All timetable fields are required.', 400);
  }

  const entries = await readJson(TIMETABLE_FILE);
  const candidate = {
    dayOfWeek,
    period: Number(period),
    startTime,
    endTime,
    classroom: classroom.trim(),
    subjectName: subjectName.trim(),
    teacherId,
    teacherName: teacherName || teacherId,
    department,
    semester: Number(semester),
    section,
    published: Boolean(published),
  };

  const conflicts = checkConflicts(entries, candidate);
  if (conflicts.length > 0) {
    throw new AppError(conflicts[0], 409, conflicts);
  }

  const item = {
    id: `tt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...candidate,
    createdAt: new Date().toISOString(),
  };

  entries.push(item);
  await writeJson(TIMETABLE_FILE, entries);

  await logActivity({
    action: 'CREATED',
    entityType: 'timetable',
    entityId: item.id,
    entityName: `${item.subjectName} (${item.dayOfWeek} P${item.period})`,
    actor,
    details: `Scheduled ${item.subjectName} in ${item.classroom} on ${item.dayOfWeek} Period ${item.period}`,
  });

  return item;
}

async function togglePublishTimetable(id, published, actor) {
  const entries = await readJson(TIMETABLE_FILE);
  const idx = entries.findIndex((e) => e.id === id);
  if (idx === -1) throw new AppError('Timetable entry not found.', 404);

  entries[idx].published = Boolean(published);
  await writeJson(TIMETABLE_FILE, entries);

  await logActivity({
    action: 'UPDATED',
    entityType: 'timetable',
    entityId: id,
    entityName: entries[idx].subjectName,
    actor,
    details: `${entries[idx].published ? 'Published' : 'Unpublished'} timetable slot ${entries[idx].subjectName}`,
  });

  return entries[idx];
}

async function deleteTimetableEntry(id, actor) {
  const entries = await readJson(TIMETABLE_FILE);
  const idx = entries.findIndex((e) => e.id === id);
  if (idx === -1) throw new AppError('Timetable entry not found.', 404);

  const [removed] = entries.splice(idx, 1);
  await writeJson(TIMETABLE_FILE, entries);

  await logActivity({
    action: 'DELETED',
    entityType: 'timetable',
    entityId: id,
    entityName: removed.subjectName,
    actor,
    details: `Removed timetable slot ${removed.subjectName} (${removed.dayOfWeek} P${removed.period})`,
  });

  return removed;
}

module.exports = {
  listTimetable,
  createTimetableEntry,
  togglePublishTimetable,
  deleteTimetableEntry,
};
