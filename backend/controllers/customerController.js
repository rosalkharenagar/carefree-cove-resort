const { pool } = require('../config/db');
const userModel = require('../models/userModel');
const reservationModel = require('../models/reservationModel');

async function getProfile(req, res, next) {
  try {
    const profile = await userModel.findById(req.user.id);
    res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { fullName, contactNumber, address } = req.body;
    await connection.beginTransaction();

    await connection.query(
      'UPDATE users SET full_name = ?, phone = ? WHERE id = ?',
      [fullName.trim(), contactNumber.trim(), req.user.id]
    );

    if (req.user.customer_id) {
      await connection.query(
        'UPDATE customers SET full_name = ?, contact_number = ?, address = ? WHERE id = ?',
        [fullName.trim(), contactNumber.trim(), address || null, req.user.customer_id]
      );
    }

    await connection.commit();
    const profile = await userModel.findById(req.user.id);
    res.json({ success: true, message: 'Profile updated successfully.', profile });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function getMyReservations(req, res, next) {
  try {
    if (!req.user.customer_id) {
      return res.json({ success: true, reservations: [] });
    }
    const reservations = await reservationModel.listReservations({
      customerId: req.user.customer_id,
    });
    res.json({ success: true, reservations });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  getMyReservations,
};
