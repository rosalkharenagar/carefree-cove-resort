const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Admin-only Reports & Financial Analytics
router.use(authenticate, authorize('admin'));
router.get('/', reportController.getReports);

module.exports = router;
