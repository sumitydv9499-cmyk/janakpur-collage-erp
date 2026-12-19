const express = require('express');
const ctrl = require('../controllers/erpAdminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher'), ctrl.listEnrollments);
router.post('/', authorize('admin'), ctrl.enrollStudent);
router.post('/promote', authorize('admin'), ctrl.promoteStudent);
router.get('/mentors', authorize('admin', 'teacher', 'student'), ctrl.listMentors);
router.post('/mentors', authorize('admin'), ctrl.assignMentor);

module.exports = router;
