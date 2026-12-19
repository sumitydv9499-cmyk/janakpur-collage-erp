const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { readJson, writeJson } = require('../utils/fileDb');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { AppError } = require('../middleware/errorMiddleware');
const { savePrivateFile } = require('../middleware/uploadMiddleware');

/**
 * Authenticates a user by email or username and password.
 * Never returns passwordHash.
 */
async function login(identifier, password) {
  if (!identifier || !password) {
    throw new AppError('Email/username and password are required.', 400);
  }

  const normalized = String(identifier).trim().toLowerCase();
  const users = await readJson('users.json');

  const user = users.find(
    (u) =>
      u.email.toLowerCase() === normalized ||
      (u.username && u.username.toLowerCase() === normalized) ||
      (u.studentId && u.studentId.toLowerCase() === normalized) ||
      (u.teacherId && u.teacherId.toLowerCase() === normalized)
  );

  if (!user) {
    throw new AppError('Invalid email/username or password.', 401);
  }

  const isMatch = await bcrypt.compare(String(password), user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email/username or password.', 401);
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );

  const { passwordHash, ...safeUser } = user;
  return { token, user: safeUser };
}

/**
 * Returns the authenticated user's profile (plus linked student/teacher profile if applicable).
 */
async function getCurrentUser(userId) {
  const users = await readJson('users.json');
  const user = users.find((u) => u.id === userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  const { passwordHash, ...safeUser } = user;

  if (safeUser.role === 'student') {
    const students = await readJson('students.json');
    const studentProfile = students.find(
      (s) =>
        s.studentId === safeUser.studentId ||
        s.email.toLowerCase() === safeUser.email.toLowerCase()
    );
    return { ...safeUser, studentProfile: studentProfile || null };
  }

  if (safeUser.role === 'teacher') {
    const teachers = await readJson('teachers.json');
    const teacherProfile = teachers.find(
      (t) =>
        t.teacherId === safeUser.teacherId ||
        t.email.toLowerCase() === safeUser.email.toLowerCase()
    );
    return { ...safeUser, teacherProfile: teacherProfile || null };
  }

  return safeUser;
}

async function changePassword(userId, currentPassword, newPassword) {
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (String(newPassword).length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const users = await readJson('users.json');
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await bcrypt.compare(String(currentPassword), users[idx].passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  users[idx].passwordHash = await bcrypt.hash(String(newPassword), 10);
  await writeJson('users.json', users);
  return { message: 'Password updated successfully.' };
}

/**
 * Admin-only: creates or updates login credentials for a student or teacher.
 */
async function adminSetUserCredentials({ role, entityId, email, fullName, password }) {
  if (!['student', 'teacher'].includes(role)) {
    throw new AppError('Role must be student or teacher.', 400);
  }
  if (!entityId || !email || !password) {
    throw new AppError('ID, email, and password are required.', 400);
  }
  if (String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const users = await readJson('users.json');
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedId = String(entityId).trim().toUpperCase();
  const passwordHash = await bcrypt.hash(String(password), 10);

  const idField = role === 'student' ? 'studentId' : 'teacherId';
  const existingIdx = users.findIndex(
    (u) =>
      (u[idField] && u[idField].toUpperCase() === normalizedId) ||
      u.email.toLowerCase() === normalizedEmail
  );

  if (existingIdx !== -1) {
    users[existingIdx] = {
      ...users[existingIdx],
      username: normalizedId.toLowerCase(),
      email: normalizedEmail,
      fullName: fullName ? fullName.trim() : users[existingIdx].fullName,
      [idField]: normalizedId,
      passwordHash,
    };
  } else {
    users.push({
      id: `usr_${role}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      username: normalizedId.toLowerCase(),
      email: normalizedEmail,
      fullName: fullName ? fullName.trim() : normalizedId,
      role,
      [idField]: normalizedId,
      passwordHash,
    });
  }

  await writeJson('users.json', users);
  return {
    message: `Login credentials saved for ${normalizedId}.`,
    loginId: normalizedId,
    email: normalizedEmail,
  };
}

async function uploadProfilePhoto(userId, { fileName, base64Data }) {
  if (!fileName || !base64Data) {
    throw new AppError('Image file is required.', 400);
  }
  const ext = path.extname(String(fileName)).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
    throw new AppError('Profile picture must be PNG, JPG, JPEG, or WEBP.', 400);
  }

  const saved = await savePrivateFile({
    fileName,
    base64Data,
    folder: 'avatars',
  });
  const avatarUrl = `/api/auth/avatar/${saved.storedName}`;

  const users = await readJson('users.json');
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new AppError('User not found.', 404);

  users[idx].profileImage = avatarUrl;
  await writeJson('users.json', users);

  const user = users[idx];
  if (user.role === 'student') {
    const students = await readJson('students.json');
    const sIdx = students.findIndex(
      (s) => s.studentId === user.studentId || s.email.toLowerCase() === user.email.toLowerCase()
    );
    if (sIdx !== -1) {
      students[sIdx].profileImage = avatarUrl;
      students[sIdx].updatedAt = new Date().toISOString();
      await writeJson('students.json', students);
    }
  } else if (user.role === 'teacher') {
    const teachers = await readJson('teachers.json');
    const tIdx = teachers.findIndex(
      (t) => t.teacherId === user.teacherId || t.email.toLowerCase() === user.email.toLowerCase()
    );
    if (tIdx !== -1) {
      teachers[tIdx].profileImage = avatarUrl;
      teachers[tIdx].updatedAt = new Date().toISOString();
      await writeJson('teachers.json', teachers);
    }
  }

  return { profileImage: avatarUrl };
}

async function updateOwnProfile(userId, payload) {
  const users = await readJson('users.json');
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new AppError('User not found.', 404);

  const user = users[idx];
  if (user.role === 'admin' && payload.fullName && payload.fullName.trim().length >= 2) {
    users[idx].fullName = payload.fullName.trim();
    await writeJson('users.json', users);
  } else if (user.role === 'student') {
    const students = await readJson('students.json');
    const sIdx = students.findIndex(
      (s) => s.studentId === user.studentId || s.email.toLowerCase() === user.email.toLowerCase()
    );
    if (sIdx !== -1) {
      if (payload.phoneNumber !== undefined) students[sIdx].phoneNumber = String(payload.phoneNumber).trim();
      if (payload.address !== undefined) students[sIdx].address = String(payload.address).trim();
      students[sIdx].updatedAt = new Date().toISOString();
      await writeJson('students.json', students);
    }
  } else if (user.role === 'teacher') {
    const teachers = await readJson('teachers.json');
    const tIdx = teachers.findIndex(
      (t) => t.teacherId === user.teacherId || t.email.toLowerCase() === user.email.toLowerCase()
    );
    if (tIdx !== -1) {
      if (payload.phoneNumber !== undefined) teachers[tIdx].phoneNumber = String(payload.phoneNumber).trim();
      teachers[tIdx].updatedAt = new Date().toISOString();
      await writeJson('teachers.json', teachers);
    }
  }

  return getCurrentUser(userId);
}

module.exports = {
  login,
  getCurrentUser,
  changePassword,
  adminSetUserCredentials,
  uploadProfilePhoto,
  updateOwnProfile,
};
