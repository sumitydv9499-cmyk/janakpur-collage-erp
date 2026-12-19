const express = require('express');
const ctrl = require('../controllers/resultController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);

// Admin & Student only (Teachers do not manage final published results)
router.get('/', authorize('admin', 'student'), ctrl.listResults);
router.get('/:id', authorize('admin', 'student'), ctrl.getResult);

// Admin-only mutations
router.post('/', authorize('admin'), ctrl.createResult);
router.put('/:id', authorize('admin'), ctrl.updateResult);
router.patch('/:id/publish', authorize('admin'), ctrl.togglePublish);
router.delete('/:id', authorize('admin'), ctrl.deleteResult);

module.exports = router;
