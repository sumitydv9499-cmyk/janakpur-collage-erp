const express = require('express');
const controller = require('../controllers/academicMasterController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), controller.getSemesters);
router.post('/', authorize('admin'), controller.createSemester);
router.put('/:id', authorize('admin'), controller.updateSemester);

module.exports = router;
