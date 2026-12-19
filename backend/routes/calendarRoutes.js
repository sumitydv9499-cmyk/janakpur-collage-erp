const express = require('express');
const ctrl = require('../controllers/erpAdminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), ctrl.listCalendarEvents);
router.post('/', authorize('admin'), ctrl.createCalendarEvent);
router.delete('/:id', authorize('admin'), ctrl.deleteCalendarEvent);

module.exports = router;
