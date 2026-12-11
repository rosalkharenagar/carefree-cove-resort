const reportModel = require('../models/reportModel');

async function getReports(req, res, next) {
  try {
    const { startDate, endDate } = req.query;
    const reports = await reportModel.getReports({ startDate, endDate });
    res.json({ success: true, reports });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getReports,
};
