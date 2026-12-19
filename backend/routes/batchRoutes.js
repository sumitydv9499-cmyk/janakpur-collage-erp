const express = require('express');
const controller = require('../controllers/academicMasterController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), controller.getBatches);
router.post('/', authorize('admin'), controller.createBatch);
router.put('/:id', authorize('admin'), controller.updateBatch);

module.exports = router;
