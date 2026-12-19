const resultService = require('../services/resultService');

async function listResults(req, res, next) {
  try {
    const data = await resultService.listResults(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function getResult(req, res, next) {
  try {
    const data = await resultService.getResultById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createResult(req, res, next) {
  try {
    const data = await resultService.createResult(req.body, req.user);
    res.status(201).json({ success: true, message: 'Examination result created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateResult(req, res, next) {
  try {
    const data = await resultService.updateResult(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Examination result updated.', data });
  } catch (err) {
    next(err);
  }
}

async function togglePublish(req, res, next) {
  try {
    const data = await resultService.togglePublishResult(req.params.id, req.body.published, req.user);
    res.json({ success: true, message: 'Result publication status updated.', data });
  } catch (err) {
    next(err);
  }
}

async function deleteResult(req, res, next) {
  try {
    const data = await resultService.deleteResult(req.params.id, req.user);
    res.json({ success: true, message: 'Examination result deleted.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listResults,
  getResult,
  createResult,
  updateResult,
  togglePublish,
  deleteResult,
};
