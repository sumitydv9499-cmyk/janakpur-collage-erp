const examService = require('../services/examService');

async function getRoster(req, res, next) {
  try {
    const data = await examService.getExamRoster(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function listExams(req, res, next) {
  try {
    const data = await examService.getExams(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createExam(req, res, next) {
  try {
    const data = await examService.createExam(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Examination marks saved successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateExam(req, res, next) {
  try {
    const data = await examService.updateExam(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: 'Examination marks updated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteExam(req, res, next) {
  try {
    const data = await examService.deleteExam(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Examination deleted successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function myMarks(req, res, next) {
  try {
    const data = await examService.getStudentExamMarks(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRoster,
  listExams,
  createExam,
  updateExam,
  deleteExam,
  myMarks,
};
