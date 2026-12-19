const path = require('path');
const fs = require('fs');
const authService = require('../services/authService');
const { PRIVATE_UPLOADS_DIR } = require('../middleware/uploadMiddleware');

async function login(req, res, next) {
  try {
    const { identifier, email, username, password } = req.body;
    const loginId = identifier || email || username;
    const result = await authService.login(loginId, password);
    res.json({
      success: true,
      message: 'Login successful.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

async function logout(_req, res) {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    res.json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changePassword(req.user.id, currentPassword, newPassword);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

async function adminSetCredentials(req, res, next) {
  try {
    const result = await authService.adminSetUserCredentials(req.body);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

async function uploadProfilePhoto(req, res, next) {
  try {
    const data = await authService.uploadProfilePhoto(req.user.id, req.body);
    res.json({
      success: true,
      message: 'Profile photo updated.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getAvatar(req, res, next) {
  try {
    const safeName = path.basename(req.params.filename);
    const fullPath = path.join(PRIVATE_UPLOADS_DIR, 'avatars', safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Avatar not found.' });
    }
    res.sendFile(fullPath);
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateOwnProfile(req.user.id, req.body);
    res.json({
      success: true,
      message: 'Profile updated.',
      user,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  logout,
  me,
  changePassword,
  adminSetCredentials,
  uploadProfilePhoto,
  getAvatar,
  updateProfile,
};
