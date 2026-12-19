const express = require('express');
const examController = require('../controllers/examController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

// Student-only personal exam marks
router.get('/my', authorize('student'), examController.myMarks);

// Admin & Teacher exam & marks management
router.get('/roster', authorize('admin', 'teacher'), examController.getRoster);
router.get('/', authorize('admin', 'teacher'), examController.listExams);
router.post('/', authorize('admin', 'teacher'), examController.createExam);
router.put('/:id', authorize('admin', 'teacher'), examController.updateExam);

// Admin-only delete
router.delete('/:id', authorize('admin'), examController.deleteExam);

module.exports = router;
