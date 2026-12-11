const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const userModel = require('../models/userModel');
const reservationModel = require('../models/reservationModel');
const reportModel = require('../models/reportModel');
const settingsModel = require('../models/settingsModel');

async function getOverview(_req, res, next) {
  try {
    const overview = await reportModel.getDashboardOverview();
    res.json({ success: true, ...overview });
  } catch (error) {
    next(error);
  }
}

async function listCustomers(req, res, next) {
  try {
    const { search } = req.query;
    const params = [];
    let whereSql = '';
    if (search) {
      whereSql = 'WHERE c.full_name LIKE ? OR c.email LIKE ? OR c.contact_number LIKE ?';
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const [customers] = await pool.query(
      `SELECT c.*, u.is_active,
              COUNT(r.id) AS total_reservations,
              COALESCE(SUM(CASE WHEN r.status IN ('Confirmed', 'Completed') THEN r.total_amount ELSE 0 END), 0) AS total_spent
       FROM customers c
       LEFT JOIN users u ON c.user_id = u.id
       LEFT JOIN reservations r ON r.customer_id = c.id
       ${whereSql}
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      params
    );

    res.json({
      success: true,
      customers: customers.map((c) => ({
        ...c,
        total_reservations: Number(c.total_reservations),
        total_spent: Number(c.total_spent),
      })),
    });
  } catch (error) {
    next(error);
  }
}

async function getCustomerDetails(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT c.*, u.is_active, u.last_login_at
       FROM customers c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const reservations = await reservationModel.listReservations({ customerId: id });
    res.json({ success: true, customer: rows[0], reservations });
  } catch (error) {
    next(error);
  }
}

async function listUsers(_req, res, next) {
  try {
    const [users, roles] = await Promise.all([userModel.listStaffAndAdmins(), userModel.listRoles()]);
    res.json({ success: true, users, roles });
  } catch (error) {
    next(error);
  }
}

async function createUser(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { fullName, email, phone, password, roleId } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await userModel.findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered.' });
    }

    const [roleRows] = await connection.query('SELECT id, name FROM roles WHERE id = ? LIMIT 1', [
      Number(roleId),
    ]);
    if (!roleRows.length) {
      return res.status(400).json({ success: false, message: 'Selected role does not exist.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await connection.beginTransaction();

    const [insertRes] = await connection.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [Number(roleId), fullName.trim(), normalizedEmail, passwordHash, phone || null]
    );
    const userId = insertRes.insertId;

    if (roleRows[0].name === 'customer') {
      await connection.query(
        'INSERT INTO customers (user_id, full_name, email, contact_number) VALUES (?, ?, ?, ?)',
        [userId, fullName.trim(), normalizedEmail, phone || 'N/A']
      );
    }

    await connection.commit();
    const user = await userModel.findById(userId);
    res.status(201).json({ success: true, message: 'User account created.', user });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function updateUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { roleId, isActive, fullName, phone } = req.body;

    if (id === req.user.id && isActive === false) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
    }

    const existing = await userModel.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await pool.query(
      `UPDATE users
       SET role_id = COALESCE(?, role_id),
           is_active = COALESCE(?, is_active),
           full_name = COALESCE(?, full_name),
           phone = COALESCE(?, phone)
       WHERE id = ?`,
      [
        roleId !== undefined ? Number(roleId) : null,
        isActive !== undefined ? (isActive ? 1 : 0) : null,
        fullName || null,
        phone !== undefined ? phone : null,
        id,
      ]
    );

    const updated = await userModel.findById(id);
    res.json({ success: true, message: 'User updated.', user: updated });
  } catch (error) {
    next(error);
  }
}

async function listContactMessages(_req, res, next) {
  try {
    const [messages] = await pool.query(
      'SELECT * FROM contact_messages ORDER BY created_at DESC'
    );
    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
}

async function updateContactMessage(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status, adminReply } = req.body;
    await pool.query(
      `UPDATE contact_messages
       SET status = COALESCE(?, status),
           admin_reply = COALESCE(?, admin_reply),
           replied_at = CASE WHEN ? IS NOT NULL THEN NOW() ELSE replied_at END
       WHERE id = ?`,
      [status || null, adminReply || null, adminReply || null, id]
    );
    const [rows] = await pool.query('SELECT * FROM contact_messages WHERE id = ?', [id]);
    res.json({ success: true, message: 'Inquiry updated.', contactMessage: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function getSettings(_req, res, next) {
  try {
    const [settingsMap, settingsList] = await Promise.all([
      settingsModel.getAllSettingsMap(),
      settingsModel.getAllSettingsList(),
    ]);
    res.json({ success: true, settings: settingsMap, list: settingsList });
  } catch (error) {
    next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const settings = await settingsModel.upsertSettings(req.body.settings || req.body, req.user.id);
    res.json({ success: true, message: 'System settings saved.', settings });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOverview,
  listCustomers,
  getCustomerDetails,
  listUsers,
  createUser,
  updateUser,
  listContactMessages,
  updateContactMessage,
  getSettings,
  updateSettings,
};
