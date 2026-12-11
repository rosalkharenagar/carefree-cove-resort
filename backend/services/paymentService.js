const { pool } = require('../config/db');
const { generateReceiptNumber } = require('../utils/receiptGenerator');
const reservationModel = require('../models/reservationModel');

async function recalculatePaymentSummary(connection, paymentId) {
  const [paymentRows] = await connection.query(
    'SELECT * FROM payments WHERE id = ? FOR UPDATE',
    [paymentId]
  );
  if (!paymentRows.length) return null;

  const payment = paymentRows[0];
  const [[sumRow]] = await connection.query(
    `SELECT COALESCE(SUM(amount), 0) AS verified_total
     FROM payment_transactions
     WHERE payment_id = ? AND verification_status = 'Verified'`,
    [paymentId]
  );

  const amountPaid = Number(Number(sumRow.verified_total || 0).toFixed(2));
  const totalDue = Number(payment.total_due);

  let nextStatus = payment.payment_status === 'Refunded' ? 'Refunded' : 'Unpaid';
  if (payment.payment_status !== 'Refunded') {
    if (amountPaid <= 0) nextStatus = 'Unpaid';
    else if (amountPaid + 0.009 < totalDue) nextStatus = 'Partially Paid';
    else nextStatus = 'Paid';
  }

  await connection.query(
    'UPDATE payments SET amount_paid = ?, payment_status = ? WHERE id = ?',
    [amountPaid, nextStatus, paymentId]
  );

  return { amountPaid, paymentStatus: nextStatus };
}

/**
 * Customer submits GCash, PayMaya, or Bank Transfer proof -> 'Pending Verification' until verified by Secretary/Admin.
 */
async function submitPaymentProof({
  reservationId,
  customerId,
  paymentMethod = 'GCash',
  amount,
  transactionReference,
  proofImageUrl,
  notes,
}) {
  const allowedMethods = ['GCash', 'PayMaya', 'Bank Transfer'];
  if (!allowedMethods.includes(paymentMethod)) {
    const err = new Error('Please choose GCash, PayMaya, or Bank Transfer.');
    err.statusCode = 400;
    throw err;
  }

  const parsedAmount = Number(amount);
  if (!parsedAmount || parsedAmount <= 0) {
    const err = new Error('Payment amount must be greater than zero.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [resRows] = await connection.query(
      'SELECT id, customer_id, status, reservation_fee FROM reservations WHERE id = ? LIMIT 1',
      [reservationId]
    );
    if (!resRows.length || resRows[0].customer_id !== customerId) {
      const err = new Error('Reservation not found for your account.');
      err.statusCode = 404;
      throw err;
    }
    if (['Rejected', 'Cancelled'].includes(resRows[0].status)) {
      const err = new Error('Cannot submit payment for a rejected or cancelled reservation.');
      err.statusCode = 400;
      throw err;
    }

    const [payRows] = await connection.query(
      'SELECT * FROM payments WHERE reservation_id = ? FOR UPDATE',
      [reservationId]
    );
    if (!payRows.length) {
      const err = new Error('Payment record not found.');
      err.statusCode = 404;
      throw err;
    }

    if (Number(payRows[0].amount_paid) === 0 && parsedAmount + 0.01 < Number(resRows[0].reservation_fee)) {
      const err = new Error(
        `Initial payment must cover at least the required reservation fee of ₱${Number(resRows[0].reservation_fee).toFixed(2)}.`
      );
      err.statusCode = 400;
      throw err;
    }

    await connection.query(
      `INSERT INTO payment_transactions
       (payment_id, amount, payment_method, transaction_reference, proof_image_url, verification_status, payment_date, notes)
       VALUES (?, ?, ?, ?, ?, 'Pending Verification', NOW(), ?)`,
      [payRows[0].id, parsedAmount, paymentMethod, transactionReference || null, proofImageUrl || null, notes || null]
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

async function processOnlineSandboxPayment({ reservationId, customerId, gateway, amount }) {
  const allowedGateways = ['Online - Stripe', 'Online - PayMongo'];
  if (!allowedGateways.includes(gateway)) {
    const err = new Error('Unsupported online payment gateway.');
    err.statusCode = 400;
    throw err;
  }

  const [settingRows] = await pool.query(
    "SELECT setting_value FROM system_settings WHERE setting_key = 'enable_online_payment_sandbox' LIMIT 1"
  );
  if (settingRows[0]?.setting_value !== 'true') {
    const err = new Error('Online payment sandbox is currently disabled.');
    err.statusCode = 403;
    throw err;
  }

  const parsedAmount = Number(amount);
  if (!parsedAmount || parsedAmount <= 0) {
    const err = new Error('Invalid payment amount.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [resRows] = await connection.query(
      'SELECT id, customer_id, status FROM reservations WHERE id = ? LIMIT 1',
      [reservationId]
    );
    if (!resRows.length || resRows[0].customer_id !== customerId) {
      const err = new Error('Reservation not found for your account.');
      err.statusCode = 404;
      throw err;
    }

    const [payRows] = await connection.query(
      'SELECT * FROM payments WHERE reservation_id = ? FOR UPDATE',
      [reservationId]
    );
    const payment = payRows[0];
    const remaining = Math.max(0, Number(payment.total_due) - Number(payment.amount_paid));
    if (parsedAmount > remaining + 0.01) {
      const err = new Error(`Payment amount exceeds remaining balance (₱${remaining.toFixed(2)}).`);
      err.statusCode = 400;
      throw err;
    }

    const gatewayRef = `SANDBOX-${gateway.includes('Stripe') ? 'STR' : 'PM'}-${Date.now()}`;
    const receiptNo = generateReceiptNumber();

    await connection.query(
      `INSERT INTO payment_transactions
       (payment_id, amount, payment_method, transaction_reference, verification_status, payment_date, notes, verified_at, receipt_number)
       VALUES (?, ?, ?, ?, 'Verified', NOW(), 'Verified via sandbox gateway', NOW(), ?)`,
      [payment.id, parsedAmount, gateway, gatewayRef, receiptNo]
    );

    await recalculatePaymentSummary(connection, payment.id);
    await connection.commit();
    return reservationModel.findById(reservationId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Secretary or Admin records a desk payment (Cash, GCash, PayMaya, or Bank Transfer).
 */
async function recordDeskPayment({
  reservationId,
  amount,
  paymentMethod,
  transactionReference,
  notes,
  staffUserId,
}) {
  const parsedAmount = Number(amount);
  if (!parsedAmount || parsedAmount <= 0) {
    const err = new Error('Payment amount must be greater than zero.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [payRows] = await connection.query(
      'SELECT * FROM payments WHERE reservation_id = ? FOR UPDATE',
      [reservationId]
    );
    if (!payRows.length) {
      const err = new Error('Payment record not found.');
      err.statusCode = 404;
      throw err;
    }

    const payment = payRows[0];
    const receiptNo = generateReceiptNumber();

    await connection.query(
      `INSERT INTO payment_transactions
       (payment_id, amount, payment_method, transaction_reference, verification_status, payment_date, notes, verified_by, verified_at, receipt_number)
       VALUES (?, ?, ?, ?, 'Verified', NOW(), ?, ?, NOW(), ?)`,
      [
        payment.id,
        parsedAmount,
        paymentMethod || 'Cash',
        transactionReference || `DESK-${Date.now()}`,
        notes || 'Recorded at Carefree Cove Resort desk',
        staffUserId,
        receiptNo,
      ]
    );

    await recalculatePaymentSummary(connection, payment.id);
    await connection.commit();
    return reservationModel.findById(reservationId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function verifyTransaction({ transactionId, status, notes, staffUserId }) {
  if (!['Verified', 'Rejected'].includes(status)) {
    const err = new Error('Verification status must be Verified or Rejected.');
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [txRows] = await connection.query(
      'SELECT * FROM payment_transactions WHERE id = ? FOR UPDATE',
      [transactionId]
    );
    if (!txRows.length) {
      const err = new Error('Payment transaction not found.');
      err.statusCode = 404;
      throw err;
    }

    const tx = txRows[0];
    const receiptNo = status === 'Verified' ? tx.receipt_number || generateReceiptNumber() : tx.receipt_number;

    await connection.query(
      `UPDATE payment_transactions
       SET verification_status = ?,
           notes = COALESCE(?, notes),
           verified_by = ?,
           verified_at = NOW(),
           receipt_number = ?
       WHERE id = ?`,
      [status, notes || null, staffUserId, receiptNo, transactionId]
    );

    await recalculatePaymentSummary(connection, tx.payment_id);

    const [payRows] = await connection.query('SELECT reservation_id FROM payments WHERE id = ?', [tx.payment_id]);
    await connection.commit();
    return reservationModel.findById(payRows[0].reservation_id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function markRefunded({ paymentId, adminUserId, notes }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [payRows] = await connection.query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [paymentId]);
    if (!payRows.length) {
      const err = new Error('Payment record not found.');
      err.statusCode = 404;
      throw err;
    }

    await connection.query("UPDATE payments SET payment_status = 'Refunded' WHERE id = ?", [paymentId]);
    if (notes) {
      await connection.query(
        `UPDATE payment_transactions SET notes = CONCAT(COALESCE(notes, ''), '\n[Refunded by admin #', ?, ']: ', ?) WHERE payment_id = ?`,
        [adminUserId, notes, paymentId]
      );
    }

    await connection.commit();
    return reservationModel.findById(payRows[0].reservation_id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  submitPaymentProof,
  processOnlineSandboxPayment,
  recordDeskPayment,
  verifyTransaction,
  markRefunded,
};
