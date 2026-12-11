const { pool } = require('../config/db');

async function getAllSettingsMap() {
  const [rows] = await pool.query('SELECT setting_key, setting_value, setting_group FROM system_settings');
  const map = {};
  for (const row of rows) {
    map[row.setting_key] = row.setting_value;
  }
  return map;
}

async function getAllSettingsList() {
  const [rows] = await pool.query(
    'SELECT id, setting_key, setting_value, setting_group, updated_at FROM system_settings ORDER BY setting_group, setting_key'
  );
  return rows;
}

async function upsertSettings(settingsObj, userId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const [key, value] of Object.entries(settingsObj)) {
      await connection.query(
        `INSERT INTO system_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [key, String(value ?? ''), userId]
      );
    }
    await connection.commit();
    return getAllSettingsMap();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getAllSettingsMap,
  getAllSettingsList,
  upsertSettings,
};
