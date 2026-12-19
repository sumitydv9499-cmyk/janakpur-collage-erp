const teacherService = require('../services/teacherService');

async function listTeachers(req, res, next) {
  try {
    const teachers = await teacherService.getTeachers(req.query);
    res.json({
      success: true,
      count: teachers.length,
      data: teachers,
    });
  } catch (err) {
    next(err);
  }
}

async function getTeacher(req, res, next) {
  try {
    const teacher = await teacherService.getTeacherById(req.params.id);
    res.json({
      success: true,
      data: teacher,
    });
  } catch (err) {
    next(err);
  }
}

async function createTeacher(req, res, next) {
  try {
    const teacher = await teacherService.createTeacher(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Teacher created successfully.',
      data: teacher,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTeacher(req, res, next) {
  try {
    const teacher = await teacherService.updateTeacher(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: 'Teacher updated successfully.',
      data: teacher,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTeacher(req, res, next) {
  try {
    const deleted = await teacherService.deleteTeacher(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Teacher deleted successfully.',
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTeachers,
  getTeacher,
  createTeacher,
  updateTeacher,
  deleteTeacher,
};
