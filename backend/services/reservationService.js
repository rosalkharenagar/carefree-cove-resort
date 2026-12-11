const { pool } = require('../config/db');
const { generateBookingCode } = require('../utils/receiptGenerator');
const {
  parseAndValidateDates,
  getBookedUnits,
} = require('./availabilityService');
const reservationModel = require('../models/reservationModel');

async function resolveCustomer(connection, { authUser, customerInfo }) {
  if (authUser && authUser.customer_id) {
    if (customerInfo?.contactNumber || customerInfo?.address) {
      await connection.query(
        `UPDATE customers
         SET full_name = COALESCE(NULLIF(?, ''), full_name),
             contact_number = COALESCE(NULLIF(?, ''), contact_number),
             address = COALESCE(?, address)
         WHERE id = ?`,
        [customerInfo.fullName, customerInfo.contactNumber, customerInfo.address || null, authUser.customer_id]
      );
    }
    return authUser.customer_id;
  }

  const email = (customerInfo?.email || authUser?.email || '').trim().toLowerCase();
  const fullName = (customerInfo?.fullName || authUser?.full_name || '').trim();
  const contactNumber = (customerInfo?.contactNumber || authUser?.phone || '').trim();
  const address = (customerInfo?.address || '').trim() || null;

  if (!email || !fullName || !contactNumber) {
    const err = new Error('Customer full name, email, and contact number are required.');
    err.statusCode = 400;
    throw err;
  }

  if (authUser) {
    const [existingByUser] = await connection.query(
      'SELECT id FROM customers WHERE user_id = ? LIMIT 1',
      [authUser.id]
    );
    if (existingByUser.length) return existingByUser[0].id;
  }

  const [existingByEmail] = await connection.query(
    'SELECT id, user_id FROM customers WHERE email = ? LIMIT 1',
    [email]
  );

  if (existingByEmail.length) {
    const cust = existingByEmail[0];
    await connection.query(
      `UPDATE customers
       SET full_name = ?, contact_number = ?, address = COALESCE(?, address),
           user_id = COALESCE(user_id, ?)
       WHERE id = ?`,
      [fullName, contactNumber, address, authUser ? authUser.id : null, cust.id]
    );
    return cust.id;
  }

  const [insertRes] = await connection.query(
    `INSERT INTO customers (user_id, full_name, email, contact_number, address)
     VALUES (?, ?, ?, ?, ?)`,
    [authUser ? authUser.id : null, fullName, email, contactNumber, address]
  );
  return insertRes.insertId;
}

async function createReservation({
  authUser,
  customerInfo,
  accommodationId,
  checkInDate,
  checkOutDate,
  unitsBooked = 1,
  numGuests = 1,
  partyType = 'Couple',
  preferredPaymentMethod = 'GCash',
  specialRequests = '',
}) {
  const { nights } = parseAndValidateDates(checkInDate, checkOutDate);
  const units = Math.max(1, Number(unitsBooked) || 1);
  const guests = Math.max(1, Number(numGuests) || 1);

  if (partyType === 'Group 15+' && guests < 15) {
    const err = new Error('Group 15+ bookings require at least 15 guests.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [accRows] = await connection.query(
      'SELECT * FROM accommodations WHERE id = ? FOR UPDATE',
      [accommodationId]
    );
    if (!accRows.length) {
      const err = new Error('Selected accommodation was not found.');
      err.statusCode = 404;
      throw err;
    }

    const acc = accRows[0];
    if (acc.status !== 'Available') {
      const err = new Error(`This accommodation is currently ${acc.status} and cannot be reserved.`);
      err.statusCode = 400;
      throw err;
    }

    const maxAllowedGuests = acc.max_guests * units;
    if (guests > maxAllowedGuests) {
      const err = new Error(
        `Guest count (${guests}) exceeds maximum capacity (${maxAllowedGuests} guests for ${units} unit(s)).`
      );
      err.statusCode = 400;
      throw err;
    }

    const bookedUnits = await getBookedUnits(acc.id, checkInDate, checkOutDate, connection);
    const availableUnits = Math.max(0, acc.total_units - bookedUnits);
    if (availableUnits < units) {
      const err = new Error(
        `Only ${availableUnits} unit(s) available for ${acc.name} on the chosen dates.`
      );
      err.statusCode = 409;
      throw err;
    }

    const [[feeSetting]] = await connection.query(
      "SELECT setting_value FROM system_settings WHERE setting_key = 'reservation_fee_percent' LIMIT 1"
    );
    const feePercent = Math.min(100, Math.max(10, Number(feeSetting?.setting_value || 30)));

    const customerId = await resolveCustomer(connection, { authUser, customerInfo });
    const ratePerNight = Number(acc.price_per_night);
    const totalAmount = Number((ratePerNight * nights * units).toFixed(2));
    const reservationFee = Number(((totalAmount * feePercent) / 100).toFixed(2));
    const bookingCode = generateBookingCode();

    const [resInsert] = await connection.query(
      `INSERT INTO reservations
       (booking_code, customer_id, party_type, check_in_date, check_out_date, nights, num_guests,
        total_amount, reservation_fee, preferred_payment_method, status, special_requests)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        bookingCode,
        customerId,
        partyType,
        checkInDate,
        checkOutDate,
        nights,
        guests,
        totalAmount,
        reservationFee,
        preferredPaymentMethod,
        specialRequests || null,
      ]
    );
    const reservationId = resInsert.insertId;

    await connection.query(
      `INSERT INTO reservation_details (reservation_id, accommodation_id, units_booked, rate_per_night, subtotal)
       VALUES (?, ?, ?, ?, ?)`,
      [reservationId, acc.id, units, ratePerNight, totalAmount]
    );

    await connection.query(
      `INSERT INTO payments (reservation_id, total_due, amount_paid, payment_status)
       VALUES (?, ?, 0.00, 'Unpaid')`,
      [reservationId, totalAmount]
    );

    await connection.commit();
    return reservationModel.findById(reservationId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateReservationStatus({ reservationId, status, adminUserId, adminNotes, cancellationReason }) {
  const validStatuses = ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'];
  if (!validStatuses.includes(status)) {
    const err = new Error('Invalid reservation status.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [resRows] = await connection.query(
      'SELECT * FROM reservations WHERE id = ? FOR UPDATE',
      [reservationId]
    );
    if (!resRows.length) {
      const err = new Error('Reservation not found.');
      err.statusCode = 404;
      throw err;
    }
    const reservation = resRows[0];

    if (status === 'Confirmed' && reservation.status !== 'Confirmed') {
      const [details] = await connection.query(
        'SELECT * FROM reservation_details WHERE reservation_id = ?',
        [reservationId]
      );

      for (const item of details) {
        const [accRows] = await connection.query(
          'SELECT * FROM accommodations WHERE id = ? FOR UPDATE',
          [item.accommodation_id]
        );
        const acc = accRows[0];
        if (!acc || acc.status !== 'Available') {
          const err = new Error(`Accommodation "${acc?.name || item.accommodation_id}" is not available.`);
          err.statusCode = 400;
          throw err;
        }
        const checkInStr = new Date(reservation.check_in_date).toISOString().slice(0, 10);
        const checkOutStr = new Date(reservation.check_out_date).toISOString().slice(0, 10);
        const bookedUnits = await getBookedUnits(
          item.accommodation_id,
          checkInStr,
          checkOutStr,
          connection,
          reservationId
        );
        if (acc.total_units - bookedUnits < item.units_booked) {
          const err = new Error(
            `Cannot confirm: overlapping confirmed bookings leave only ${Math.max(0, acc.total_units - bookedUnits)} unit(s) for ${acc.name}.`
          );
          err.statusCode = 409;
          throw err;
        }
      }
    }

    const cancelledAtSql = status === 'Cancelled' ? 'NOW()' : 'cancelled_at';
    await connection.query(
      `UPDATE reservations
       SET status = ?,
           admin_notes = COALESCE(?, admin_notes),
           cancellation_reason = COALESCE(?, cancellation_reason),
           reviewed_by = ?,
           reviewed_at = NOW(),
           cancelled_at = ${cancelledAtSql}
       WHERE id = ?`,
      [status, adminNotes || null, cancellationReason || null, adminUserId, reservationId]
    );

    await connection.commit();
    return reservationModel.findById(reservationId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function cancelCustomerReservation({ reservationId, customerId, reason }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      'SELECT * FROM reservations WHERE id = ? AND customer_id = ? FOR UPDATE',
      [reservationId, customerId]
    );
    if (!rows.length) {
      const err = new Error('Reservation not found for your account.');
      err.statusCode = 404;
      throw err;
    }

    const reservation = rows[0];
    if (!['Pending', 'Confirmed'].includes(reservation.status)) {
      const err = new Error(`Reservations with status "${reservation.status}" cannot be cancelled.`);
      err.statusCode = 400;
      throw err;
    }

    await connection.query(
      `UPDATE reservations
       SET status = 'Cancelled',
           cancelled_at = NOW(),
           cancellation_reason = ?
       WHERE id = ?`,
      [reason || 'Cancelled by guest', reservationId]
    );

    await connection.commit();
    return reservationModel.findById(reservationId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  createReservation,
  updateReservationStatus,
  cancelCustomerReservation,
};
