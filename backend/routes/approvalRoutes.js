const express = require('express');
const ctrl = require('../controllers/erpAdminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), ctrl.listApprovals);
router.post('/', authorize('admin', 'teacher', 'student'), ctrl.submitApprovalRequest);
router.patch('/:id/review', authorize('admin'), ctrl.reviewApprovalRequest);

module.exports = router;
