const express = require('express');
const ctrl = require('../controllers/erpAdminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), ctrl.listTimetable);
router.post('/', authorize('admin'), ctrl.createTimetableEntry);
router.patch('/:id/publish', authorize('admin'), ctrl.togglePublishTimetable);
router.delete('/:id', authorize('admin'), ctrl.deleteTimetableEntry);

module.exports = router;
