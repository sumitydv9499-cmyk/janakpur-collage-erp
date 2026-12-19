const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/admin', authorize('admin'), dashboardController.adminDashboard);
router.get('/teacher', authorize('teacher', 'admin'), dashboardController.teacherDashboard);
router.get('/student', authorize('student'), dashboardController.studentDashboard);
router.get('/departments', authorize('admin', 'teacher', 'student'), dashboardController.listDepartments);

module.exports = router;
