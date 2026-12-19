const express = require('express');
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
});

router.post('/login', loginLimiter, authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/profile-photo', authenticate, authController.uploadProfilePhoto);
router.get('/avatar/:filename', authController.getAvatar);
router.post('/change-password', authenticate, authController.changePassword);
router.post('/admin/set-credentials', authenticate, authorize('admin'), authController.adminSetCredentials);

module.exports = router;
