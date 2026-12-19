const noticeService = require('../services/noticeService');

async function listNotices(req, res, next) {
  try {
    const data = await noticeService.listNotices(req.query, req.user);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function createNotice(req, res, next) {
  try {
    const data = await noticeService.createNotice(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Notice published successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateNotice(req, res, next) {
  try {
    const data = await noticeService.updateNotice(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: 'Notice updated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteNotice(req, res, next) {
  try {
    const data = await noticeService.deleteNotice(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Notice deleted successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotices,
  createNotice,
  updateNotice,
  deleteNotice,
};
