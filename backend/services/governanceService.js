const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

const CALENDAR_FILE = 'calendar.json';
const APPROVALS_FILE = 'approvals.json';

// ==================== ACADEMIC CALENDAR ====================

async function listCalendarEvents() {
  const events = await readJson(CALENDAR_FILE);
  events.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  return events;
}

async function createCalendarEvent(payload, actor) {
  const { title, eventType = 'Event', startDate, endDate, description = '' } = payload;
  if (!title || !startDate) {
    throw new AppError('Title and start date are required.', 400);
  }

  const events = await readJson(CALENDAR_FILE);
  const item = {
    id: `cal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    eventType,
    startDate,
    endDate: endDate || startDate,
    description: description.trim(),
    createdBy: actor.fullName,
    createdAt: new Date().toISOString(),
  };

  events.push(item);
  await writeJson(CALENDAR_FILE, events);

  await logActivity({
    action: 'CREATED',
    entityType: 'calendar',
    entityId: item.id,
    entityName: item.title,
    actor,
    details: `Added ${item.eventType}: ${item.title} (${item.startDate})`,
  });

  return item;
}

async function deleteCalendarEvent(id, actor) {
  const events = await readJson(CALENDAR_FILE);
  const idx = events.findIndex((e) => e.id === id);
  if (idx === -1) throw new AppError('Calendar event not found.', 404);

  const [removed] = events.splice(idx, 1);
  await writeJson(CALENDAR_FILE, events);

  await logActivity({
    action: 'DELETED',
    entityType: 'calendar',
    entityId: id,
    entityName: removed.title,
    actor,
    details: `Removed calendar event ${removed.title}`,
  });

  return removed;
}

// ==================== APPROVAL CENTER & REQUESTS ====================

async function listApprovals(currentUser) {
  let requests = await readJson(APPROVALS_FILE);
  if (currentUser.role === 'student') {
    requests = requests.filter((r) => r.studentId === currentUser.studentId);
  }
  requests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return requests;
}

async function submitApprovalRequest(payload, actor) {
  const { requestType, details, studentId: providedStudentId } = payload;
  if (!requestType || !details) {
    throw new AppError('Request type and details are required.', 400);
  }

  const studentId = actor.role === 'student' ? actor.studentId : providedStudentId || actor.id;
  const requests = await readJson(APPROVALS_FILE);
  const item = {
    id: `apr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    requesterName: actor.fullName,
    requesterRole: actor.role,
    requestType,
    details: details.trim(),
    status: 'Pending',
    reviewedBy: null,
    remarks: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  requests.unshift(item);
  await writeJson(APPROVALS_FILE, requests);

  await logActivity({
    action: 'CREATED',
    entityType: 'approval_request',
    entityId: item.id,
    entityName: item.requestType,
    actor,
    details: `Submitted ${item.requestType} request (${item.id})`,
  });

  return item;
}

async function reviewApprovalRequest(id, payload, actor) {
  const { status, remarks = '' } = payload;
  if (!['Approved', 'Rejected'].includes(status)) {
    throw new AppError('Status must be Approved or Rejected.', 400);
  }

  const requests = await readJson(APPROVALS_FILE);
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) throw new AppError('Approval request not found.', 404);

  requests[idx] = {
    ...requests[idx],
    status,
    reviewedBy: actor.fullName,
    remarks: remarks.trim(),
    updatedAt: new Date().toISOString(),
  };

  await writeJson(APPROVALS_FILE, requests);

  await logActivity({
    action: 'UPDATED',
    entityType: 'approval_request',
    entityId: id,
    entityName: requests[idx].requestType,
    actor,
    details: `${status} request ${id} (${requests[idx].requestType})`,
  });

  return requests[idx];
}

module.exports = {
  listCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
  listApprovals,
  submitApprovalRequest,
  reviewApprovalRequest,
};
