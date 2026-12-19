const { readJson, writeJson } = require('../utils/fileDb');
const { validateNoticePayload } = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const NOTICES_FILE = 'notices.json';

async function listNotices(query = {}, currentUser) {
  let notices = await readJson(NOTICES_FILE);

  // Filter by role visibility
  if (currentUser.role === 'student') {
    const students = await readJson('students.json');
    const student = students.find(
      (s) =>
        s.studentId === currentUser.studentId ||
        s.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    notices = notices.filter((n) => {
      const roleMatch = n.targetRole === 'All' || n.targetRole === 'student';
      const deptMatch =
        !n.department ||
        n.department === 'All' ||
        (student && n.department === student.department);
      return roleMatch && deptMatch;
    });
  } else if (currentUser.role === 'teacher') {
    notices = notices.filter(
      (n) =>
        n.targetRole === 'All' ||
        n.targetRole === 'teacher' ||
        n.authorId === currentUser.id
    );
  }

  if (query.category && query.category !== 'All') {
    notices = notices.filter((n) => n.category === query.category);
  }
  if (query.search) {
    const term = String(query.search).trim().toLowerCase();
    notices = notices.filter(
      (n) =>
        n.title.toLowerCase().includes(term) ||
        n.content.toLowerCase().includes(term) ||
        n.authorName.toLowerCase().includes(term)
    );
  }

  notices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return notices;
}

async function createNotice(payload, actor) {
  const errors = validateNoticePayload(payload, false);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  // Teachers can publish notices for Students or All (not teacher-only admin notices)
  let targetRole = payload.targetRole || 'All';
  if (actor.role === 'teacher' && targetRole === 'teacher') {
    targetRole = 'student';
  }

  const notices = await readJson(NOTICES_FILE);
  const now = new Date().toISOString();

  const notice = {
    id: `ntc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: payload.title.trim(),
    content: payload.content.trim(),
    category: payload.category || 'General',
    priority: payload.priority || 'Normal',
    targetRole,
    department: payload.department ? payload.department.trim() : 'All',
    authorId: actor.id,
    authorName: actor.fullName,
    authorRole: actor.role,
    createdAt: now,
    updatedAt: now,
  };

  notices.unshift(notice);
  await writeJson(NOTICES_FILE, notices);

  await logActivity({
    action: 'CREATED',
    entityType: 'notice',
    entityId: notice.id,
    entityName: notice.title,
    actor,
    details: `Published notice "${notice.title}" (${notice.category}, target: ${notice.targetRole})`,
  });

  return notice;
}

async function updateNotice(id, payload, actor) {
  const errors = validateNoticePayload(payload, true);
  if (errors.length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }

  const notices = await readJson(NOTICES_FILE);
  const idx = notices.findIndex((n) => n.id === id);
  if (idx === -1) {
    throw new AppError('Notice not found.', 404);
  }

  const existing = notices[idx];
  if (actor.role === 'teacher' && existing.authorId !== actor.id) {
    throw new AppError('Teachers can only edit notices they created.', 403);
  }

  const updated = {
    ...existing,
    title: payload.title !== undefined ? payload.title.trim() : existing.title,
    content: payload.content !== undefined ? payload.content.trim() : existing.content,
    category: payload.category !== undefined ? payload.category : existing.category,
    priority: payload.priority !== undefined ? payload.priority : existing.priority,
    targetRole: payload.targetRole !== undefined ? payload.targetRole : existing.targetRole,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    updatedAt: new Date().toISOString(),
  };

  notices[idx] = updated;
  await writeJson(NOTICES_FILE, notices);

  await logActivity({
    action: 'UPDATED',
    entityType: 'notice',
    entityId: updated.id,
    entityName: updated.title,
    actor,
    details: `Updated notice "${updated.title}"`,
  });

  return updated;
}

async function deleteNotice(id, actor) {
  const notices = await readJson(NOTICES_FILE);
  const idx = notices.findIndex((n) => n.id === id);
  if (idx === -1) {
    throw new AppError('Notice not found.', 404);
  }

  const existing = notices[idx];
  if (actor.role === 'teacher' && existing.authorId !== actor.id) {
    throw new AppError('Teachers can only delete notices they created.', 403);
  }

  const [removed] = notices.splice(idx, 1);
  await writeJson(NOTICES_FILE, notices);

  await logActivity({
    action: 'DELETED',
    entityType: 'notice',
    entityId: removed.id,
    entityName: removed.title,
    actor,
    details: `Deleted notice "${removed.title}"`,
  });

  return removed;
}

module.exports = {
  listNotices,
  createNotice,
  updateNotice,
  deleteNotice,
};
