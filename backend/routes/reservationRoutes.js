const express = require('express');
const { body } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const { authenticate, optionalAuth, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { reservationValidator } = require('../utils/validators');

const router = express.Router();

// Customer or Guest Booking Submission
router.post('/', optionalAuth, reservationValidator, validateRequest, reservationController.create);

// Admin & Secretary Reservation Management
router.get('/', authenticate, authorize('admin', 'secretary'), reservationController.listAll);
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin', 'secretary'),
  [body('status').isIn(['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed']).withMessage('Invalid status.')],
  validateRequest,
  reservationController.updateStatus
);

// Protected Single View & Customer Cancellation
router.get('/:id', authenticate, reservationController.getOne);
router.patch('/:id/cancel', authenticate, reservationController.cancelMine);

module.exports = router;
