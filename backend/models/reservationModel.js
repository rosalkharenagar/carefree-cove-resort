const { pool } = require('../config/db');

async function attachDetailsAndPayments(reservations) {
  if (!reservations.length) return [];
  const resIds = reservations.map((r) => r.id);

  const [details] = await pool.query(
    `SELECT rd.*, a.name AS accommodation_name, a.slug AS accommodation_slug, a.category,
            (SELECT image_url FROM accommodation_images WHERE accommodation_id = a.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS primary_image
     FROM reservation_details rd
     INNER JOIN accommodations a ON rd.accommodation_id = a.id
     WHERE rd.reservation_id IN (?)`,
    [resIds]
  );

  const [payments] = await pool.query(
    `SELECT p.*, r.booking_code
     FROM payments p
     INNER JOIN reservations r ON p.reservation_id = r.id
     WHERE p.reservation_id IN (?)`,
    [resIds]
  );

  const paymentIds = payments.map((p) => p.id);
  let txRows = [];
  if (paymentIds.length) {
    const [tx] = await pool.query(
      `SELECT pt.*, u.full_name AS verified_by_name
       FROM payment_transactions pt
       LEFT JOIN users u ON pt.verified_by = u.id
       WHERE pt.payment_id IN (?)
       ORDER BY pt.created_at DESC`,
      [paymentIds]
    );
    txRows = tx;
  }

  const txByPayment = new Map();
  for (const tx of txRows) {
    if (!txByPayment.has(tx.payment_id)) txByPayment.set(tx.payment_id, []);
    txByPayment.get(tx.payment_id).push({
      ...tx,
      amount: Number(tx.amount),
    });
  }

  const paymentByRes = new Map();
  for (const p of payments) {
    paymentByRes.set(p.reservation_id, {
      ...p,
      total_due: Number(p.total_due),
      amount_paid: Number(p.amount_paid),
      transactions: txByPayment.get(p.id) || [],
    });
  }

  const detailsByRes = new Map();
  for (const d of details) {
    if (!detailsByRes.has(d.reservation_id)) detailsByRes.set(d.reservation_id, []);
    detailsByRes.get(d.reservation_id).push({
      ...d,
      rate_per_night: Number(d.rate_per_night),
      subtotal: Number(d.subtotal),
    });
  }

  return reservations.map((r) => ({
    ...r,
    total_amount: Number(r.total_amount),
    reservation_fee: Number(r.reservation_fee || 0),
    details: detailsByRes.get(r.id) || [],
    payment: paymentByRes.get(r.id) || null,
  }));
}

async function listReservations({ status, search, startDate, endDate, customerId } = {}) {
  const conditions = [];
  const params = [];

  if (status && status !== 'All') {
    conditions.push('r.status = ?');
    params.push(status);
  }
  if (customerId) {
    conditions.push('r.customer_id = ?');
    params.push(customerId);
  }
  if (startDate) {
    conditions.push('r.check_in_date >= ?');
    params.push(startDate);
  }
  if (endDate) {
    conditions.push('r.check_out_date <= ?');
    params.push(endDate);
  }
  if (search) {
    conditions.push('(r.booking_code LIKE ? OR c.full_name LIKE ? OR c.email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT r.*, c.full_name AS customer_name, c.email AS customer_email, c.contact_number AS customer_phone,
            u.full_name AS reviewed_by_name
     FROM reservations r
     INNER JOIN customers c ON r.customer_id = c.id
     LEFT JOIN users u ON r.reviewed_by = u.id
     ${whereClause}
     ORDER BY r.created_at DESC`,
    params
  );

  return attachDetailsAndPayments(rows);
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT r.*, c.user_id AS customer_user_id, c.full_name AS customer_name,
            c.email AS customer_email, c.contact_number AS customer_phone, c.address AS customer_address,
            u.full_name AS reviewed_by_name
     FROM reservations r
     INNER JOIN customers c ON r.customer_id = c.id
     LEFT JOIN users u ON r.reviewed_by = u.id
     WHERE r.id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows.length) return null;
  const enriched = await attachDetailsAndPayments(rows);
  return enriched[0];
}

module.exports = {
  listReservations,
  findById,
  attachDetailsAndPayments,
};
