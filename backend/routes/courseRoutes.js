const express = require('express');
const controller = require('../controllers/academicMasterController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), controller.getCourses);
router.post('/', authorize('admin'), controller.createCourse);
router.put('/:id', authorize('admin'), controller.updateCourse);

module.exports = router;
