const attendanceService = require('../services/attendanceService');

async function getRoster(req, res, next) {
  try {
    const data = await attendanceService.getClassRoster(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function listSessions(req, res, next) {
  try {
    const data = await attendanceService.getAttendanceSessions(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createSession(req, res, next) {
  try {
    const data = await attendanceService.createAttendanceSession(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Class attendance recorded successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateSession(req, res, next) {
  try {
    const data = await attendanceService.updateAttendanceSession(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: 'Attendance session updated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteSession(req, res, next) {
  try {
    const data = await attendanceService.deleteAttendanceSession(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Attendance session deleted successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function myAttendance(req, res, next) {
  try {
    const data = await attendanceService.getStudentAttendanceHistory(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getTeacherRoster(req, res, next) {
  try {
    const data = await attendanceService.getTeacherRoster(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function listTeacherSessions(req, res, next) {
  try {
    const data = await attendanceService.getTeacherAttendanceSessions(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createTeacherSession(req, res, next) {
  try {
    const data = await attendanceService.createTeacherAttendanceSession(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Teacher attendance recorded successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTeacherSession(req, res, next) {
  try {
    const data = await attendanceService.updateTeacherAttendanceSession(
      req.params.id,
      req.body,
      req.user
    );
    res.json({
      success: true,
      message: 'Teacher attendance session updated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTeacherSession(req, res, next) {
  try {
    const data = await attendanceService.deleteTeacherAttendanceSession(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Teacher attendance session deleted successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRoster,
  listSessions,
  createSession,
  updateSession,
  deleteSession,
  myAttendance,
  getTeacherRoster,
  listTeacherSessions,
  createTeacherSession,
  updateTeacherSession,
  deleteTeacherSession,
};
