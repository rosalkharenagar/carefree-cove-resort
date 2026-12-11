const { pool } = require('../config/db');

/**
 * Parses YYYY-MM-DD safely and validates check-in / check-out ordering.
 */
function parseAndValidateDates(checkInStr, checkOutStr, { allowPastCheckIn = false } = {}) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(checkInStr) || !dateRegex.test(checkOutStr)) {
    const err = new Error('Dates must use YYYY-MM-DD format.');
    err.statusCode = 400;
    throw err;
  }

  const checkIn = new Date(`${checkInStr}T00:00:00Z`);
  const checkOut = new Date(`${checkOutStr}T00:00:00Z`);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    const err = new Error('Invalid check-in or check-out date.');
    err.statusCode = 400;
    throw err;
  }

  if (checkOut <= checkIn) {
    const err = new Error('Check-out date must be later than check-in date.');
    err.statusCode = 400;
    throw err;
  }

  if (!allowPastCheckIn) {
    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    if (checkIn < todayUtc) {
      const err = new Error('Check-in date cannot be in the past.');
      err.statusCode = 400;
      throw err;
    }
  }

  const nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  return { checkInStr, checkOutStr, nights };
}

/**
 * Counts how many units of an accommodation are already booked by overlapping Confirmed reservations.
 * Can run inside an active transaction connection for atomic locking.
 */
async function getBookedUnits(accommodationId, checkInDate, checkOutDate, connection = pool, excludeReservationId = null) {
  const params = [accommodationId, checkOutDate, checkInDate];
  let excludeSql = '';
  if (excludeReservationId) {
    excludeSql = 'AND r.id <> ?';
    params.push(excludeReservationId);
  }

  const [rows] = await connection.query(
    `SELECT COALESCE(SUM(rd.units_booked), 0) AS booked_units
     FROM reservation_details rd
     INNER JOIN reservations r ON rd.reservation_id = r.id
     WHERE rd.accommodation_id = ?
       AND r.status = 'Confirmed'
       AND r.check_in_date < ?
       AND r.check_out_date > ?
       ${excludeSql}`,
    params
  );

  return Number(rows[0]?.booked_units || 0);
}

/**
 * Computes unit availability and total quote for a specific accommodation and date range.
 */
async function checkAccommodationAvailability({
  accommodationId,
  checkInDate,
  checkOutDate,
  unitsRequested = 1,
  numGuests = 1,
  allowPastCheckIn = false,
  connection = pool,
}) {
  const { nights } = parseAndValidateDates(checkInDate, checkOutDate, { allowPastCheckIn });

  const [accRows] = await connection.query(
    'SELECT * FROM accommodations WHERE id = ? LIMIT 1',
    [accommodationId]
  );
  if (!accRows.length) {
    const err = new Error('Accommodation not found.');
    err.statusCode = 404;
    throw err;
  }

  const accommodation = accRows[0];
  if (accommodation.status !== 'Available') {
    return {
      available: false,
      reason: `This accommodation is currently marked as ${accommodation.status}.`,
      accommodation,
      nights,
      availableUnits: 0,
      bookedUnits: accommodation.total_units,
      totalCost: 0,
    };
  }

  const units = Math.max(1, Number(unitsRequested) || 1);
  const guests = Math.max(1, Number(numGuests) || 1);
  const maxAllowedGuests = accommodation.max_guests * units;

  if (guests > maxAllowedGuests) {
    return {
      available: false,
      reason: `Maximum capacity exceeded (${guests} guests requested, max ${maxAllowedGuests} for ${units} unit(s)).`,
      accommodation,
      nights,
      availableUnits: 0,
      bookedUnits: 0,
      totalCost: 0,
    };
  }

  const bookedUnits = await getBookedUnits(accommodationId, checkInDate, checkOutDate, connection);
  const availableUnits = Math.max(0, accommodation.total_units - bookedUnits);
  const available = availableUnits >= units;
  const totalCost = Number((Number(accommodation.price_per_night) * nights * units).toFixed(2));

  return {
    available,
    reason: available
      ? `${availableUnits} unit(s) available for your selected dates.`
      : `Only ${availableUnits} unit(s) remaining for these dates (${units} requested).`,
    accommodation,
    nights,
    availableUnits,
    bookedUnits,
    unitsRequested: units,
    totalCost,
  };
}

/**
 * Builds day-by-day availability for a month (YYYY-MM) for the Accommodation Details calendar.
 */
async function getMonthlyCalendar(accommodationId, monthStr) {
  const [accRows] = await pool.query(
    'SELECT id, name, total_units, status, price_per_night FROM accommodations WHERE id = ? LIMIT 1',
    [accommodationId]
  );
  if (!accRows.length) {
    const err = new Error('Accommodation not found.');
    err.statusCode = 404;
    throw err;
  }

  const acc = accRows[0];
  const targetMonth = /^\d{4}-\d{2}$/.test(monthStr || '')
    ? monthStr
    : new Date().toISOString().slice(0, 7);

  const [yearNum, monthNum] = targetMonth.split('-').map(Number);
  const startDate = `${targetMonth}-01`;
  const lastDay = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
  const endDate = `${targetMonth}-${String(lastDay).padStart(2, '0')}`;
  const nextMonthStart = new Date(Date.UTC(yearNum, monthNum, 1)).toISOString().slice(0, 10);

  const [bookings] = await pool.query(
    `SELECT r.check_in_date, r.check_out_date, rd.units_booked
     FROM reservation_details rd
     INNER JOIN reservations r ON rd.reservation_id = r.id
     WHERE rd.accommodation_id = ?
       AND r.status = 'Confirmed'
       AND r.check_in_date < ?
       AND r.check_out_date > ?`,
    [accommodationId, nextMonthStart, startDate]
  );

  const days = [];
  for (let d = 1; d <= lastDay; d += 1) {
    const dateKey = `${targetMonth}-${String(d).padStart(2, '0')}`;
    let booked = 0;
    for (const b of bookings) {
      const bIn = new Date(b.check_in_date).toISOString().slice(0, 10);
      const bOut = new Date(b.check_out_date).toISOString().slice(0, 10);
      if (bIn <= dateKey && bOut > dateKey) {
        booked += Number(b.units_booked);
      }
    }
    const remaining = acc.status === 'Available' ? Math.max(0, acc.total_units - booked) : 0;
    days.push({
      date: dateKey,
      availableUnits: remaining,
      totalUnits: acc.total_units,
      isAvailable: remaining > 0,
    });
  }

  return {
    accommodationId: acc.id,
    month: targetMonth,
    startDate,
    endDate,
    status: acc.status,
    days,
  };
}

module.exports = {
  parseAndValidateDates,
  getBookedUnits,
  checkAccommodationAvailability,
  getMonthlyCalendar,
};
