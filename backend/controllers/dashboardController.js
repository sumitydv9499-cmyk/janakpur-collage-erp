const dashboardService = require('../services/dashboardService');
const { readJson } = require('../utils/fileDb');

async function adminDashboard(_req, res, next) {
  try {
    const data = await dashboardService.getAdminDashboard();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function teacherDashboard(_req, res, next) {
  try {
    const data = await dashboardService.getTeacherDashboard();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function studentDashboard(req, res, next) {
  try {
    const data = await dashboardService.getStudentDashboard(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listDepartments(_req, res, next) {
  try {
    const departments = await readJson('departments.json');
    res.json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  adminDashboard,
  teacherDashboard,
  studentDashboard,
  listDepartments,
};
