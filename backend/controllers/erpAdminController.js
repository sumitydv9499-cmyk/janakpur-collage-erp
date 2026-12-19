const enrollmentService = require('../services/enrollmentService');
const timetableService = require('../services/timetableService');
const feeService = require('../services/feeService');
const governanceService = require('../services/governanceService');

// Enrollments & Mentors
async function listEnrollments(req, res, next) {
  try {
    const data = await enrollmentService.listEnrollments(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function enrollStudent(req, res, next) {
  try {
    const data = await enrollmentService.enrollStudent(req.body, req.user);
    res.status(201).json({ success: true, message: 'Student enrolled.', data });
  } catch (err) {
    next(err);
  }
}

async function promoteStudent(req, res, next) {
  try {
    const data = await enrollmentService.promoteStudent(req.body, req.user);
    res.json({ success: true, message: 'Student promoted successfully.', data });
  } catch (err) {
    next(err);
  }
}

async function listMentors(req, res, next) {
  try {
    const data = await enrollmentService.listMentors(req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function assignMentor(req, res, next) {
  try {
    const data = await enrollmentService.assignMentor(req.body, req.user);
    res.json({ success: true, message: 'Mentor assigned.', data });
  } catch (err) {
    next(err);
  }
}

// Timetable
async function listTimetable(req, res, next) {
  try {
    const data = await timetableService.listTimetable(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createTimetableEntry(req, res, next) {
  try {
    const data = await timetableService.createTimetableEntry(req.body, req.user);
    res.status(201).json({ success: true, message: 'Timetable slot created.', data });
  } catch (err) {
    next(err);
  }
}

async function togglePublishTimetable(req, res, next) {
  try {
    const data = await timetableService.togglePublishTimetable(req.params.id, req.body.published, req.user);
    res.json({ success: true, message: 'Timetable updated.', data });
  } catch (err) {
    next(err);
  }
}

async function deleteTimetableEntry(req, res, next) {
  try {
    const data = await timetableService.deleteTimetableEntry(req.params.id, req.user);
    res.json({ success: true, message: 'Timetable slot deleted.', data });
  } catch (err) {
    next(err);
  }
}

// Fees
async function listFeeStructures(_req, res, next) {
  try {
    const data = await feeService.listFeeStructures();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createFeeStructure(req, res, next) {
  try {
    const data = await feeService.createFeeStructure(req.body, req.user);
    res.status(201).json({ success: true, message: 'Fee structure created.', data });
  } catch (err) {
    next(err);
  }
}

async function listStudentFees(req, res, next) {
  try {
    const data = await feeService.listStudentFees(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function assignFeeToStudent(req, res, next) {
  try {
    const data = await feeService.assignFeeToStudent(req.body, req.user);
    res.status(201).json({ success: true, message: 'Fee assigned to student.', data });
  } catch (err) {
    next(err);
  }
}

async function recordPayment(req, res, next) {
  try {
    const data = await feeService.recordPayment(req.body, req.user);
    res.status(201).json({ success: true, message: 'Payment recorded.', data });
  } catch (err) {
    next(err);
  }
}

async function listPayments(req, res, next) {
  try {
    const data = await feeService.listPayments(req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

// Calendar
async function listCalendarEvents(_req, res, next) {
  try {
    const data = await governanceService.listCalendarEvents();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createCalendarEvent(req, res, next) {
  try {
    const data = await governanceService.createCalendarEvent(req.body, req.user);
    res.status(201).json({ success: true, message: 'Calendar event added.', data });
  } catch (err) {
    next(err);
  }
}

async function deleteCalendarEvent(req, res, next) {
  try {
    const data = await governanceService.deleteCalendarEvent(req.params.id, req.user);
    res.json({ success: true, message: 'Calendar event removed.', data });
  } catch (err) {
    next(err);
  }
}

// Approvals
async function listApprovals(req, res, next) {
  try {
    const data = await governanceService.listApprovals(req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function submitApprovalRequest(req, res, next) {
  try {
    const data = await governanceService.submitApprovalRequest(req.body, req.user);
    res.status(201).json({ success: true, message: 'Request submitted.', data });
  } catch (err) {
    next(err);
  }
}

async function reviewApprovalRequest(req, res, next) {
  try {
    const data = await governanceService.reviewApprovalRequest(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Request updated.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listEnrollments,
  enrollStudent,
  promoteStudent,
  listMentors,
  assignMentor,
  listTimetable,
  createTimetableEntry,
  togglePublishTimetable,
  deleteTimetableEntry,
  listFeeStructures,
  createFeeStructure,
  listStudentFees,
  assignFeeToStudent,
  recordPayment,
  listPayments,
  listCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
  listApprovals,
  submitApprovalRequest,
  reviewApprovalRequest,
};
