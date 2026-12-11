const { pool } = require('../config/db');
const { verifyToken } = require('../utils/jwt');

async function loadUserFromToken(token) {
  const decoded = verifyToken(token);
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, r.name AS role,
            c.id AS customer_id
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     LEFT JOIN customers c ON c.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [decoded.userId]
  );

  if (!rows.length) {
    return null;
  }
  return rows[0];
}

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const token = authHeader.slice(7).trim();
    const user = await loadUserFromToken(token);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const user = await loadUserFromToken(token);
      if (user && user.is_active) {
        req.user = user;
      }
    }
  } catch (_err) {
    // Ignore invalid optional token and continue as guest
  }
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
};
