const express = require('express');
const { body } = require('express-validator');
const publicController = require('../controllers/publicController');
const { authenticate, optionalAuth } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { contactValidator } = require('../utils/validators');

const router = express.Router();

router.get('/settings', publicController.getPublicResortInfo);
router.get('/reviews', publicController.getReviews);
router.post(
  '/reviews',
  authenticate,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').trim().isLength({ min: 5 }).withMessage('Please write a review comment.'),
  ],
  validateRequest,
  publicController.submitReview
);
router.post('/contact', optionalAuth, contactValidator, validateRequest, publicController.submitContactMessage);

module.exports = router;
