const express = require('express');
const ctrl = require('../controllers/erpAdminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/structures', authorize('admin', 'student'), ctrl.listFeeStructures);
router.post('/structures', authorize('admin'), ctrl.createFeeStructure);
router.get('/student-fees', authorize('admin', 'student'), ctrl.listStudentFees);
router.post('/assign', authorize('admin'), ctrl.assignFeeToStudent);
router.post('/pay', authorize('admin'), ctrl.recordPayment);
router.get('/payments', authorize('admin', 'student'), ctrl.listPayments);

module.exports = router;
