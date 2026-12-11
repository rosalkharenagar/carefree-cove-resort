const { pool } = require('../config/db');
const settingsModel = require('../models/settingsModel');

async function getPublicResortInfo(_req, res, next) {
  try {
    const settings = await settingsModel.getAllSettingsMap();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
}

async function getReviews(_req, res, next) {
  try {
    const [reviews] = await pool.query(
      `SELECT rv.id, rv.rating, rv.title, rv.comment, rv.is_featured, rv.created_at,
              c.full_name AS customer_name, a.name AS accommodation_name
       FROM reviews rv
       INNER JOIN customers c ON rv.customer_id = c.id
       LEFT JOIN accommodations a ON rv.accommodation_id = a.id
       WHERE rv.is_approved = 1
       ORDER BY rv.is_featured DESC, rv.created_at DESC
       LIMIT 12`
    );
    res.json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
}

async function submitReview(req, res, next) {
  try {
    if (!req.user.customer_id) {
      return res.status(403).json({ success: false, message: 'Only customer accounts can post reviews.' });
    }
    const { accommodationId, reservationId, rating, title, comment } = req.body;
    const [insertRes] = await pool.query(
      `INSERT INTO reviews (customer_id, accommodation_id, reservation_id, rating, title, comment, is_featured, is_approved)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
      [
        req.user.customer_id,
        accommodationId ? Number(accommodationId) : null,
        reservationId ? Number(reservationId) : null,
        Number(rating),
        title || null,
        comment.trim(),
      ]
    );
    res.status(201).json({ success: true, message: 'Thank you for sharing your review!', reviewId: insertRes.insertId });
  } catch (error) {
    next(error);
  }
}

async function submitContactMessage(req, res, next) {
  try {
    const { fullName, email, phone, subject, message } = req.body;
    await pool.query(
      `INSERT INTO contact_messages (user_id, full_name, email, phone, subject, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user?.id || null, fullName.trim(), email.trim(), phone || null, subject.trim(), message.trim()]
    );
    res.status(201).json({
      success: true,
      message: 'Your inquiry has been received. Our concierge team will respond shortly.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPublicResortInfo,
  getReviews,
  submitReview,
  submitContactMessage,
};
