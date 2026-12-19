const express = require('express');
const attendanceController = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

// Student-only personal attendance history
router.get('/my', authorize('student'), attendanceController.myAttendance);

// Admin-only Teacher Attendance endpoints
router.get('/teachers/roster', authorize('admin'), attendanceController.getTeacherRoster);
router.get('/teachers', authorize('admin'), attendanceController.listTeacherSessions);
router.post('/teachers', authorize('admin'), attendanceController.createTeacherSession);
router.put('/teachers/:id', authorize('admin'), attendanceController.updateTeacherSession);
router.delete('/teachers/:id', authorize('admin'), attendanceController.deleteTeacherSession);

// Admin & Teacher student class attendance endpoints
router.get('/roster', authorize('admin', 'teacher'), attendanceController.getRoster);
router.get('/', authorize('admin', 'teacher'), attendanceController.listSessions);
router.post('/', authorize('admin', 'teacher'), attendanceController.createSession);
router.put('/:id', authorize('admin', 'teacher'), attendanceController.updateSession);

// Admin-only delete
router.delete('/:id', authorize('admin'), attendanceController.deleteSession);

module.exports = router;
