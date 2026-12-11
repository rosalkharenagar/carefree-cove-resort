const crypto = require('crypto');

function generateBookingCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const tail = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `CCR-${year}-${suffix}${tail}`;
}

function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const num = crypto.randomInt(10000, 99999);
  return `RCP-${year}-${num}`;
}

module.exports = {
  generateBookingCode,
  generateReceiptNumber,
};
