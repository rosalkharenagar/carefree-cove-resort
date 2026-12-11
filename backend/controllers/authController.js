const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool } = require('../config/db');
const { signToken } = require('../utils/jwt');
const userModel = require('../models/userModel');

async function register(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { fullName, email, contactNumber, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await userModel.findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const [[customerRole]] = await connection.query(
      "SELECT id FROM roles WHERE name = 'customer' LIMIT 1"
    );
    if (!customerRole) {
      throw new Error('Customer role is not configured in database.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await connection.beginTransaction();

    const [userInsert] = await connection.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [customerRole.id, fullName.trim(), normalizedEmail, passwordHash, contactNumber.trim()]
    );
    const userId = userInsert.insertId;

    // Link existing guest customer record if email matches, otherwise create new customer row
    const [existingCust] = await connection.query(
      'SELECT id FROM customers WHERE email = ? AND user_id IS NULL LIMIT 1',
      [normalizedEmail]
    );
    if (existingCust.length) {
      await connection.query(
        'UPDATE customers SET user_id = ?, full_name = ?, contact_number = ? WHERE id = ?',
        [userId, fullName.trim(), contactNumber.trim(), existingCust[0].id]
      );
    } else {
      await connection.query(
        'INSERT INTO customers (user_id, full_name, email, contact_number) VALUES (?, ?, ?, ?)',
        [userId, fullName.trim(), normalizedEmail, contactNumber.trim()]
      );
    }

    await connection.commit();

    const user = await userModel.findById(userId);
    const token = signToken({ userId: user.id, role: user.role });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Welcome to Verde Haven Resort!',
      token,
      user,
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function login(req, res, next) {
  try {
    const { email, password, rememberMe } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'This account is currently deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

    const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRES_IN || '7d';
    const token = signToken({ userId: user.id, role: user.role }, expiresIn);
    const safeUser = await userModel.findById(user.id);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await userModel.findById(req.user.id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const user = await userModel.findByEmail(normalizedEmail);

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists for that email, a password reset token has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    await pool.query(
      'UPDATE users SET reset_token = ?, reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE id = ?',
      [hashedToken, user.id]
    );

    // In production, send rawToken via transactional email (Nodemailer/SES).
    // In development mode, return resetToken for testing convenience.
    res.json({
      success: true,
      message: 'Password reset instructions generated.',
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const [rows] = await pool.query(
      `SELECT id FROM users
       WHERE reset_token = ? AND reset_token_expires_at > NOW()
       LIMIT 1`,
      [hashedToken]
    );

    if (!rows.length) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires_at = NULL WHERE id = ?',
      [passwordHash, rows[0].id]
    );

    res.json({ success: true, message: 'Password updated successfully. You may now log in.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
};
