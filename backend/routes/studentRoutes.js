const express = require('express');
const studentController = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

// Admin & Teacher can view all students; Student can only view their own (enforced in service)
router.get('/', authorize('admin', 'teacher', 'student'), studentController.listStudents);
router.get('/:id', authorize('admin', 'teacher', 'student'), studentController.getStudent);

// Only Admin & Teacher can create or update students
router.post('/', authorize('admin', 'teacher'), studentController.createStudent);
router.put('/:id', authorize('admin', 'teacher'), studentController.updateStudent);

// Only Admin can delete students
router.delete('/:id', authorize('admin'), studentController.deleteStudent);

module.exports = router;
