const { pool } = require('../config/db');

async function listAllPayments({ paymentStatus, verificationStatus, search } = {}) {
  const conditions = [];
  const params = [];

  if (paymentStatus && paymentStatus !== 'All') {
    conditions.push('p.payment_status = ?');
    params.push(paymentStatus);
  }
  if (search) {
    conditions.push('(r.booking_code LIKE ? OR c.full_name LIKE ? OR c.email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [payments] = await pool.query(
    `SELECT p.*, r.booking_code, r.status AS reservation_status, r.check_in_date, r.check_out_date,
            c.full_name AS customer_name, c.email AS customer_email, c.contact_number AS customer_phone
     FROM payments p
     INNER JOIN reservations r ON p.reservation_id = r.id
     INNER JOIN customers c ON r.customer_id = c.id
     ${whereClause}
     ORDER BY p.updated_at DESC`,
    params
  );

  if (!payments.length) return [];

  const paymentIds = payments.map((p) => p.id);
  const txConditions = ['pt.payment_id IN (?)'];
  const txParams = [paymentIds];
  if (verificationStatus && verificationStatus !== 'All') {
    txConditions.push('pt.verification_status = ?');
    txParams.push(verificationStatus);
  }

  const [transactions] = await pool.query(
    `SELECT pt.*, u.full_name AS verified_by_name
     FROM payment_transactions pt
     LEFT JOIN users u ON pt.verified_by = u.id
     WHERE ${txConditions.join(' AND ')}
     ORDER BY pt.created_at DESC`,
    txParams
  );

  const txMap = new Map();
  for (const tx of transactions) {
    if (!txMap.has(tx.payment_id)) txMap.set(tx.payment_id, []);
    txMap.get(tx.payment_id).push({ ...tx, amount: Number(tx.amount) });
  }

  const mapped = payments.map((p) => ({
    ...p,
    total_due: Number(p.total_due),
    amount_paid: Number(p.amount_paid),
    balance: Math.max(0, Number((Number(p.total_due) - Number(p.amount_paid)).toFixed(2))),
    transactions: txMap.get(p.id) || [],
  }));

  if (verificationStatus && verificationStatus !== 'All') {
    return mapped.filter((p) => p.transactions.length > 0);
  }
  return mapped;
}

async function getTransactionReceipt(transactionId) {
  const [rows] = await pool.query(
    `SELECT pt.*, p.total_due, p.amount_paid, p.payment_status,
            r.id AS reservation_id, r.booking_code, r.check_in_date, r.check_out_date, r.nights, r.num_guests,
            c.user_id AS customer_user_id, c.full_name AS customer_name, c.email AS customer_email, c.contact_number AS customer_phone,
            u.full_name AS verified_by_name
     FROM payment_transactions pt
     INNER JOIN payments p ON pt.payment_id = p.id
     INNER JOIN reservations r ON p.reservation_id = r.id
     INNER JOIN customers c ON r.customer_id = c.id
     LEFT JOIN users u ON pt.verified_by = u.id
     WHERE pt.id = ?
     LIMIT 1`,
    [transactionId]
  );

  if (!rows.length) return null;
  const row = rows[0];

  const [details] = await pool.query(
    `SELECT rd.*, a.name AS accommodation_name, a.category
     FROM reservation_details rd
     INNER JOIN accommodations a ON rd.accommodation_id = a.id
     WHERE rd.reservation_id = ?`,
    [row.reservation_id]
  );

  return {
    ...row,
    amount: Number(row.amount),
    total_due: Number(row.total_due),
    amount_paid: Number(row.amount_paid),
    items: details.map((d) => ({
      ...d,
      rate_per_night: Number(d.rate_per_night),
      subtotal: Number(d.subtotal),
    })),
  };
}

module.exports = {
  listAllPayments,
  getTransactionReceipt,
};
