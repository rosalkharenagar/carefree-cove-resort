const express = require('express');
const accommodationController = require('../controllers/accommodationController');
const { authenticate, optionalAuth, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { uploadAccommodationImages } = require('../config/upload');
const { accommodationValidator } = require('../utils/validators');

const router = express.Router();

router.get('/amenities/list', accommodationController.listAmenities);
router.get('/', optionalAuth, accommodationController.listPublic);
router.get('/:id/availability', accommodationController.checkAvailability);
router.get('/:id/calendar', accommodationController.getAvailabilityCalendar);
router.get('/:idOrSlug', accommodationController.getOne);

// Admin-only Accommodation Creation, Pricing, Editing, Photos & Deletion
router.post(
  '/',
  authenticate,
  authorize('admin'),
  accommodationValidator,
  validateRequest,
  accommodationController.createAccommodation
);
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  accommodationController.updateAccommodation
);
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  accommodationController.deleteAccommodation
);
router.post(
  '/:id/images',
  authenticate,
  authorize('admin'),
  uploadAccommodationImages.array('images', 6),
  accommodationController.uploadImages
);
router.delete(
  '/images/:imageId',
  authenticate,
  authorize('admin'),
  accommodationController.deleteImage
);

module.exports = router;
