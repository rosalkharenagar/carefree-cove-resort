const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

// Shared Operations (Admin + Secretary)
router.get('/overview', authorize('admin', 'secretary'), adminController.getOverview);
router.get('/customers', authorize('admin', 'secretary'), adminController.listCustomers);
router.get('/customers/:id', authorize('admin', 'secretary'), adminController.getCustomerDetails);
router.get('/contact-messages', authorize('admin', 'secretary'), adminController.listContactMessages);
router.patch('/contact-messages/:id', authorize('admin', 'secretary'), adminController.updateContactMessage);

// Admin-Only Control (Users, Roles, System Settings)
router.get('/users', authorize('admin'), adminController.listUsers);
router.post(
  '/users',
  authorize('admin'),
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required.'),
    body('email').trim().isEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('roleId').isInt({ min: 1 }).withMessage('Role is required.'),
  ],
  validateRequest,
  adminController.createUser
);
router.patch('/users/:id', authorize('admin'), adminController.updateUser);

router.get('/settings', authorize('admin'), adminController.getSettings);
router.put('/settings', authorize('admin'), adminController.updateSettings);

module.exports = router;
