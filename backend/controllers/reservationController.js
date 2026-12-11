const reservationModel = require('../models/reservationModel');
const reservationService = require('../services/reservationService');

async function create(req, res, next) {
  try {
    const {
      accommodationId,
      checkInDate,
      checkOutDate,
      unitsBooked,
      numGuests,
      partyType,
      preferredPaymentMethod,
      specialRequests,
      fullName,
      email,
      contactNumber,
      address,
    } = req.body;

    const reservation = await reservationService.createReservation({
      authUser: req.user || null,
      customerInfo: { fullName, email, contactNumber, address },
      accommodationId: Number(accommodationId),
      checkInDate,
      checkOutDate,
      unitsBooked,
      numGuests,
      partyType: partyType || 'Couple',
      preferredPaymentMethod: preferredPaymentMethod || 'GCash',
      specialRequests,
    });

    res.status(201).json({
      success: true,
      message:
        'Thank you for choosing Carefree Cove Resort! Your reservation has been submitted with Pending status. Please settle the 30% reservation fee via GCash, PayMaya, or Cash at the resort desk.',
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const reservation = await reservationModel.findById(Number(req.params.id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const isStaff = ['admin', 'secretary'].includes(req.user.role);
    const isOwner = req.user.customer_id && reservation.customer_id === req.user.customer_id;

    if (!isStaff && !isOwner) {
      return res.status(403).json({ success: false, message: 'You cannot view another guest’s reservation.' });
    }

    res.json({ success: true, reservation });
  } catch (error) {
    next(error);
  }
}

async function cancelMine(req, res, next) {
  try {
    if (!req.user.customer_id) {
      return res.status(403).json({ success: false, message: 'Customer profile required.' });
    }
    const reservation = await reservationService.cancelCustomerReservation({
      reservationId: Number(req.params.id),
      customerId: req.user.customer_id,
      reason: req.body.reason,
    });
    res.json({ success: true, message: 'Reservation cancelled.', reservation });
  } catch (error) {
    next(error);
  }
}

async function listAll(req, res, next) {
  try {
    const { status, search, startDate, endDate } = req.query;
    const reservations = await reservationModel.listReservations({
      status,
      search,
      startDate,
      endDate,
    });
    res.json({ success: true, reservations });
  } catch (error) {
    next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const { status, adminNotes, cancellationReason } = req.body;
    const reservation = await reservationService.updateReservationStatus({
      reservationId: Number(req.params.id),
      status,
      adminUserId: req.user.id,
      adminNotes,
      cancellationReason,
    });
    res.json({
      success: true,
      message: `Reservation marked as ${status}.`,
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  getOne,
  cancelMine,
  listAll,
  updateStatus,
};
