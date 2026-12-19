const express = require('express');
const controller = require('../controllers/academicMasterController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), controller.getDepartments);
router.post('/', authorize('admin'), controller.createDepartment);
router.put('/:id', authorize('admin'), controller.updateDepartment);

module.exports = router;
