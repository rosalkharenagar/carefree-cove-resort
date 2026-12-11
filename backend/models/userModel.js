const { pool } = require('../config/db');

async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT u.*, r.name AS role, c.id AS customer_id, c.contact_number, c.address
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     LEFT JOIN customers c ON c.user_id = u.id
     WHERE u.email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at,
            r.id AS role_id, r.name AS role,
            c.id AS customer_id, c.contact_number, c.address, c.notes
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     LEFT JOIN customers c ON c.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function listStaffAndAdmins() {
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at,
            r.id AS role_id, r.name AS role
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     ORDER BY FIELD(r.name, 'admin', 'secretary', 'customer'), u.created_at DESC`
  );
  return rows;
}

async function listRoles() {
  const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id ASC');
  return rows;
}

module.exports = {
  findByEmail,
  findById,
  listStaffAndAdmins,
  listRoles,
};
