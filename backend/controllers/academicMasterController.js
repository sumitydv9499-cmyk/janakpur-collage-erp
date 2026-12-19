const service = require('../services/academicMasterService');

async function getDepartments(req, res, next) {
  try {
    const data = await service.listDepartments(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createDepartment(req, res, next) {
  try {
    const data = await service.createDepartment(req.body, req.user);
    res.status(201).json({ success: true, message: 'Department created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateDepartment(req, res, next) {
  try {
    const data = await service.updateDepartment(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Department updated.', data });
  } catch (err) {
    next(err);
  }
}

async function getCourses(req, res, next) {
  try {
    const data = await service.listCourses(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createCourse(req, res, next) {
  try {
    const data = await service.createCourse(req.body, req.user);
    res.status(201).json({ success: true, message: 'Course created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateCourse(req, res, next) {
  try {
    const data = await service.updateCourse(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Course updated.', data });
  } catch (err) {
    next(err);
  }
}

async function getSubjects(req, res, next) {
  try {
    const data = await service.listSubjects(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createSubject(req, res, next) {
  try {
    const data = await service.createSubject(req.body, req.user);
    res.status(201).json({ success: true, message: 'Subject created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateSubject(req, res, next) {
  try {
    const data = await service.updateSubject(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Subject updated.', data });
  } catch (err) {
    next(err);
  }
}

async function getSemesters(_req, res, next) {
  try {
    const data = await service.listSemesters();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createSemester(req, res, next) {
  try {
    const data = await service.createSemester(req.body, req.user);
    res.status(201).json({ success: true, message: 'Semester created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateSemester(req, res, next) {
  try {
    const data = await service.updateSemester(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Semester updated.', data });
  } catch (err) {
    next(err);
  }
}

async function getBatches(req, res, next) {
  try {
    const data = await service.listBatches(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createBatch(req, res, next) {
  try {
    const data = await service.createBatch(req.body, req.user);
    res.status(201).json({ success: true, message: 'Batch created.', data });
  } catch (err) {
    next(err);
  }
}

async function updateBatch(req, res, next) {
  try {
    const data = await service.updateBatch(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Batch updated.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
  getCourses,
  createCourse,
  updateCourse,
  getSubjects,
  createSubject,
  updateSubject,
  getSemesters,
  createSemester,
  updateSemester,
  getBatches,
  createBatch,
  updateBatch,
};
