const express = require('express');
const noticeController = require('../controllers/noticeController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

// All roles can view notices (filtered by role & department in service)
router.get('/', authorize('admin', 'teacher', 'student'), noticeController.listNotices);

// Admin & Teacher can create, edit, and delete notices (Teacher restricted to own notices)
router.post('/', authorize('admin', 'teacher'), noticeController.createNotice);
router.put('/:id', authorize('admin', 'teacher'), noticeController.updateNotice);
router.delete('/:id', authorize('admin', 'teacher'), noticeController.deleteNotice);

module.exports = router;
