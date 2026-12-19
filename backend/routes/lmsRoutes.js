const express = require('express');
const ctrl = require('../controllers/lmsController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

// Course Materials
router.get('/materials', authorize('admin', 'teacher', 'student'), ctrl.listMaterials);
router.post('/materials', authorize('admin', 'teacher'), ctrl.createMaterial);
router.get('/materials/:id/download', authorize('admin', 'teacher', 'student'), ctrl.downloadMaterial);
router.delete('/materials/:id', authorize('admin', 'teacher'), ctrl.deleteMaterial);

// Assignments & Submissions
router.get('/assignments', authorize('admin', 'teacher', 'student'), ctrl.listAssignments);
router.post('/assignments', authorize('admin', 'teacher'), ctrl.createAssignment);
router.post('/assignments/:id/submit', authorize('student'), ctrl.submitAssignment);
router.get('/assignments/:id/submissions', authorize('admin', 'teacher'), ctrl.listSubmissions);
router.patch('/submissions/:id/evaluate', authorize('admin', 'teacher'), ctrl.evaluateSubmission);

module.exports = router;
