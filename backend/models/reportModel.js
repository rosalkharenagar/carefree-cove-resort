const { pool } = require('../config/db');

async function getDashboardOverview() {
  const [[resStats]] = await pool.query(`
    SELECT
      COUNT(*) AS total_reservations,
      SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending_reservations,
      SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmed_reservations,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_reservations,
      SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_reservations
    FROM reservations
  `);

  const [[custStats]] = await pool.query('SELECT COUNT(*) AS total_customers FROM customers');
  const [[accStats]] = await pool.query(`
    SELECT
      COUNT(*) AS total_accommodations,
      SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available_accommodations,
      COALESCE(SUM(CASE WHEN status = 'Available' THEN total_units ELSE 0 END), 0) AS total_available_units
    FROM accommodations
  `);

  const [[revStats]] = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN verification_status = 'Verified' THEN amount ELSE 0 END), 0) AS total_revenue,
      SUM(CASE WHEN verification_status = 'Pending Verification' THEN 1 ELSE 0 END) AS pending_verifications
    FROM payment_transactions
  `);

  const [monthlyChart] = await pool.query(`
    SELECT
      DATE_FORMAT(r.created_at, '%Y-%m') AS month,
      COUNT(DISTINCT r.id) AS reservations,
      COALESCE(SUM(CASE WHEN pt.verification_status = 'Verified' THEN pt.amount ELSE 0 END), 0) AS revenue
    FROM reservations r
    LEFT JOIN payments p ON p.reservation_id = r.id
    LEFT JOIN payment_transactions pt ON pt.payment_id = p.id
    WHERE r.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
    GROUP BY DATE_FORMAT(r.created_at, '%Y-%m')
    ORDER BY month ASC
  `);

  const [statusBreakdown] = await pool.query(`
    SELECT status AS name, COUNT(*) AS value
    FROM reservations
    GROUP BY status
  `);

  const [recentReservations] = await pool.query(`
    SELECT r.id, r.booking_code, r.check_in_date, r.check_out_date, r.total_amount, r.status, r.created_at,
           c.full_name AS customer_name, p.payment_status
    FROM reservations r
    INNER JOIN customers c ON r.customer_id = c.id
    LEFT JOIN payments p ON p.reservation_id = r.id
    ORDER BY r.created_at DESC
    LIMIT 6
  `);

  return {
    kpis: {
      totalReservations: Number(resStats.total_reservations || 0),
      pendingReservations: Number(resStats.pending_reservations || 0),
      confirmedReservations: Number(resStats.confirmed_reservations || 0),
      completedReservations: Number(resStats.completed_reservations || 0),
      totalCustomers: Number(custStats.total_customers || 0),
      totalAccommodations: Number(accStats.total_accommodations || 0),
      availableAccommodations: Number(accStats.available_accommodations || 0),
      totalRevenue: Number(revStats.total_revenue || 0),
      pendingVerifications: Number(revStats.pending_verifications || 0),
    },
    monthlyChart: monthlyChart.map((m) => ({
      month: m.month,
      reservations: Number(m.reservations),
      revenue: Number(m.revenue),
    })),
    statusBreakdown: statusBreakdown.map((s) => ({
      name: s.name,
      value: Number(s.value),
    })),
    recentReservations: recentReservations.map((r) => ({
      ...r,
      total_amount: Number(r.total_amount),
    })),
  };
}

async function getReports({ startDate, endDate } = {}) {
  const dateFilter = [];
  const params = [];
  if (startDate) {
    dateFilter.push('r.created_at >= ?');
    params.push(`${startDate} 00:00:00`);
  }
  if (endDate) {
    dateFilter.push('r.created_at <= ?');
    params.push(`${endDate} 23:59:59`);
  }
  const whereSql = dateFilter.length ? `WHERE ${dateFilter.join(' AND ')}` : '';

  const [daily] = await pool.query(
    `SELECT DATE(r.created_at) AS period, COUNT(*) AS reservation_count,
            COALESCE(SUM(r.total_amount), 0) AS booked_value
     FROM reservations r
     ${whereSql}
     GROUP BY DATE(r.created_at)
     ORDER BY period DESC
     LIMIT 30`,
    params
  );

  const [monthly] = await pool.query(
    `SELECT DATE_FORMAT(r.created_at, '%Y-%m') AS period, COUNT(*) AS reservation_count,
            COALESCE(SUM(r.total_amount), 0) AS booked_value
     FROM reservations r
     ${whereSql}
     GROUP BY DATE_FORMAT(r.created_at, '%Y-%m')
     ORDER BY period DESC
     LIMIT 12`,
    params
  );

  const [annual] = await pool.query(
    `SELECT YEAR(r.created_at) AS period, COUNT(*) AS reservation_count,
            COALESCE(SUM(r.total_amount), 0) AS booked_value
     FROM reservations r
     ${whereSql}
     GROUP BY YEAR(r.created_at)
     ORDER BY period DESC`,
    params
  );

  const [popularAccommodations] = await pool.query(`
    SELECT a.id, a.name, a.category, a.price_per_night,
           COUNT(DISTINCT rd.reservation_id) AS bookings_count,
           COALESCE(SUM(rd.units_booked), 0) AS units_booked,
           COALESCE(SUM(rd.subtotal), 0) AS generated_value
    FROM accommodations a
    LEFT JOIN reservation_details rd ON rd.accommodation_id = a.id
    LEFT JOIN reservations r ON rd.reservation_id = r.id AND r.status IN ('Confirmed', 'Completed', 'Pending')
    GROUP BY a.id
    ORDER BY bookings_count DESC, generated_value DESC
  `);

  const [customerReports] = await pool.query(`
    SELECT c.id, c.full_name, c.email, c.contact_number,
           COUNT(r.id) AS total_bookings,
           COALESCE(SUM(CASE WHEN r.status IN ('Confirmed', 'Completed') THEN r.total_amount ELSE 0 END), 0) AS confirmed_spend
    FROM customers c
    LEFT JOIN reservations r ON r.customer_id = c.id
    GROUP BY c.id
    ORDER BY confirmed_spend DESC, total_bookings DESC
  `);

  const [revenueByMethod] = await pool.query(`
    SELECT payment_method, COUNT(*) AS transaction_count, COALESCE(SUM(amount), 0) AS total_amount
    FROM payment_transactions
    WHERE verification_status = 'Verified'
    GROUP BY payment_method
    ORDER BY total_amount DESC
  `);

  return {
    daily: daily.map((d) => ({ ...d, reservation_count: Number(d.reservation_count), booked_value: Number(d.booked_value) })),
    monthly: monthly.map((m) => ({ ...m, reservation_count: Number(m.reservation_count), booked_value: Number(m.booked_value) })),
    annual: annual.map((a) => ({ ...a, reservation_count: Number(a.reservation_count), booked_value: Number(a.booked_value) })),
    popularAccommodations: popularAccommodations.map((p) => ({
      ...p,
      price_per_night: Number(p.price_per_night),
      bookings_count: Number(p.bookings_count),
      units_booked: Number(p.units_booked),
      generated_value: Number(p.generated_value),
    })),
    customerReports: customerReports.map((c) => ({
      ...c,
      total_bookings: Number(c.total_bookings),
      confirmed_spend: Number(c.confirmed_spend),
    })),
    revenueByMethod: revenueByMethod.map((r) => ({
      ...r,
      transaction_count: Number(r.transaction_count),
      total_amount: Number(r.total_amount),
    })),
  };
}

module.exports = {
  getDashboardOverview,
  getReports,
};
