const studentService = require('../services/studentService');

async function listStudents(req, res, next) {
  try {
    const students = await studentService.getStudents(req.query, req.user);
    res.json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (err) {
    next(err);
  }
}

async function getStudent(req, res, next) {
  try {
    const student = await studentService.getStudentById(req.params.id, req.user);
    res.json({
      success: true,
      data: student,
    });
  } catch (err) {
    next(err);
  }
}

async function createStudent(req, res, next) {
  try {
    const student = await studentService.createStudent(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: student,
    });
  } catch (err) {
    next(err);
  }
}

async function updateStudent(req, res, next) {
  try {
    const student = await studentService.updateStudent(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: 'Student updated successfully.',
      data: student,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const deleted = await studentService.deleteStudent(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Student deleted successfully.',
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
};
