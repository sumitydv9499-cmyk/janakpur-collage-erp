const lmsService = require('../services/lmsService');

async function listMaterials(req, res, next) {
  try {
    const data = await lmsService.listMaterials(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createMaterial(req, res, next) {
  try {
    const data = await lmsService.createMaterial(req.body, req.user);
    res.status(201).json({ success: true, message: 'Material uploaded.', data });
  } catch (err) {
    next(err);
  }
}

async function downloadMaterial(req, res, next) {
  try {
    const { absPath, fileName } = await lmsService.getMaterialDownload(req.params.id);
    res.download(absPath, fileName);
  } catch (err) {
    next(err);
  }
}

async function deleteMaterial(req, res, next) {
  try {
    const data = await lmsService.deleteMaterial(req.params.id, req.user);
    res.json({ success: true, message: 'Material deleted.', data });
  } catch (err) {
    next(err);
  }
}

async function listAssignments(req, res, next) {
  try {
    const data = await lmsService.listAssignments(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createAssignment(req, res, next) {
  try {
    const data = await lmsService.createAssignment(req.body, req.user);
    res.status(201).json({ success: true, message: 'Assignment created.', data });
  } catch (err) {
    next(err);
  }
}

async function submitAssignment(req, res, next) {
  try {
    const data = await lmsService.submitAssignment(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, message: 'Assignment submitted.', data });
  } catch (err) {
    next(err);
  }
}

async function listSubmissions(req, res, next) {
  try {
    const data = await lmsService.listSubmissions(req.params.id);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function evaluateSubmission(req, res, next) {
  try {
    const data = await lmsService.evaluateSubmission(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Submission evaluated.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMaterials,
  createMaterial,
  downloadMaterial,
  deleteMaterial,
  listAssignments,
  createAssignment,
  submitAssignment,
  listSubmissions,
  evaluateSubmission,
};
