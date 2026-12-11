const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { uploadPaymentProof } = require('../config/upload');

const router = express.Router();

router.use(authenticate);

// Customer payment proof submission (GCash, PayMaya, Bank Transfer)
router.post(
  '/:reservationId/submit-proof',
  uploadPaymentProof.single('proof'),
  paymentController.submitProof
);
router.post(
  '/:reservationId/online-sandbox',
  [
    body('gateway').isIn(['Online - Stripe', 'Online - PayMongo']).withMessage('Invalid sandbox gateway.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
  ],
  validateRequest,
  paymentController.payOnlineSandbox
);

// Receipt access (owner or secretary/admin)
router.get('/receipt/:transactionId', paymentController.getReceipt);

// Admin & Secretary Payment Operations
router.get('/', authorize('admin', 'secretary'), paymentController.listAll);
router.post(
  '/:reservationId/record',
  authorize('admin', 'secretary'),
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('paymentMethod').isIn(['Cash', 'GCash', 'PayMaya', 'Bank Transfer']),
  ],
  validateRequest,
  paymentController.recordDeskPayment
);
router.patch(
  '/transactions/:transactionId/verify',
  authorize('admin', 'secretary'),
  [body('status').isIn(['Verified', 'Rejected']).withMessage('Invalid verification status.')],
  validateRequest,
  paymentController.verifyTransaction
);

// Admin-only Refunds
router.patch('/:paymentId/refund', authorize('admin'), paymentController.markRefunded);

module.exports = router;
