const { body } = require('express-validator');

const registerValidator = [
  body('fullName').trim().notEmpty().withMessage('Full name is required.').isLength({ min: 2, max: 120 }),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('contactNumber').trim().notEmpty().withMessage('Contact number is required.'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long.'),
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

const reservationValidator = [
  body('accommodationId').isInt({ min: 1 }).withMessage('Please select an accommodation.'),
  body('checkInDate').notEmpty().withMessage('Check-in date is required.'),
  body('checkOutDate').notEmpty().withMessage('Check-out date is required.'),
  body('numGuests').isInt({ min: 1 }).withMessage('Number of guests must be at least 1.'),
  body('unitsBooked').optional().isInt({ min: 1 }).withMessage('Units booked must be at least 1.'),
  body('partyType')
    .optional()
    .isIn(['Single', 'Couple', 'Family', 'Group 15+'])
    .withMessage('Invalid party type.'),
  body('preferredPaymentMethod')
    .optional()
    .isIn(['GCash', 'PayMaya', 'Cash'])
    .withMessage('Invalid payment preference.'),
];

const contactValidator = [
  body('fullName').trim().notEmpty().withMessage('Full name is required.'),
  body('email').trim().isEmail().withMessage('Valid email is required.'),
  body('subject').trim().notEmpty().withMessage('Subject is required.'),
  body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters.'),
];

const accommodationValidator = [
  body('name').trim().notEmpty().withMessage('Accommodation name is required.'),
  body('category')
    .isIn(['Single Room', 'Couple Room', 'Family Room', 'Cottage', 'Function Hall', 'VIP'])
    .withMessage('Invalid accommodation category.'),
  body('shortDescription').trim().notEmpty().withMessage('Short description is required.'),
  body('description').trim().notEmpty().withMessage('Full description is required.'),
  body('maxGuests').isInt({ min: 1 }).withMessage('Max guests must be at least 1.'),
  body('totalUnits').isInt({ min: 1 }).withMessage('Total units must be at least 1.'),
  body('pricePerNight').isFloat({ min: 1 }).withMessage('Price per night must be greater than 0.'),
];

module.exports = {
  registerValidator,
  loginValidator,
  reservationValidator,
  contactValidator,
  accommodationValidator,
};
