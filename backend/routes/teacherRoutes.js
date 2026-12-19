const express = require('express');
const teacherController = require('../controllers/teacherController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Teacher management is Admin-only
router.use(authenticate, authorize('admin'));

router.get('/', teacherController.listTeachers);
router.get('/:id', teacherController.getTeacher);
router.post('/', teacherController.createTeacher);
router.put('/:id', teacherController.updateTeacher);
router.delete('/:id', teacherController.deleteTeacher);

module.exports = router;
