const express = require('express');
const { body } = require('express-validator');
const customerController = require('../controllers/customerController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/profile', customerController.getProfile);
router.put(
  '/profile',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required.'),
    body('contactNumber').trim().notEmpty().withMessage('Contact number is required.'),
  ],
  validateRequest,
  customerController.updateProfile
);
router.get('/reservations', customerController.getMyReservations);

module.exports = router;
