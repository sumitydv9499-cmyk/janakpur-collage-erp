const express = require('express');
const controller = require('../controllers/academicMasterController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), controller.getSubjects);
router.post('/', authorize('admin'), controller.createSubject);
router.put('/:id', authorize('admin'), controller.updateSubject);

module.exports = router;
