const { fileToStoredUrl } = require('../config/upload');
const paymentModel = require('../models/paymentModel');
const paymentService = require('../services/paymentService');

async function submitProof(req, res, next) {
  try {
    if (!req.user.customer_id) {
      return res.status(403).json({ success: false, message: 'Customer profile required.' });
    }
    const proofImageUrl = fileToStoredUrl(req.file, 'payments');
    const reservation = await paymentService.submitPaymentProof({
      reservationId: Number(req.params.reservationId),
      customerId: req.user.customer_id,
      paymentMethod: req.body.paymentMethod || 'GCash',
      amount: req.body.amount,
      transactionReference: req.body.transactionReference,
      proofImageUrl,
      notes: req.body.notes,
    });

    res.status(201).json({
      success: true,
      message: 'Payment proof submitted and awaiting verification by our Secretary or Admin.',
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

async function payOnlineSandbox(req, res, next) {
  try {
    if (!req.user.customer_id) {
      return res.status(403).json({ success: false, message: 'Customer profile required.' });
    }
    const reservation = await paymentService.processOnlineSandboxPayment({
      reservationId: Number(req.params.reservationId),
      customerId: req.user.customer_id,
      gateway: req.body.gateway,
      amount: req.body.amount,
    });

    res.status(201).json({
      success: true,
      message: 'Online sandbox payment verified and receipt generated.',
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

async function listAll(req, res, next) {
  try {
    const { paymentStatus, verificationStatus, search } = req.query;
    const payments = await paymentModel.listAllPayments({
      paymentStatus,
      verificationStatus,
      search,
    });
    res.json({ success: true, payments });
  } catch (error) {
    next(error);
  }
}

async function recordDeskPayment(req, res, next) {
  try {
    const reservation = await paymentService.recordDeskPayment({
      reservationId: Number(req.params.reservationId),
      amount: req.body.amount,
      paymentMethod: req.body.paymentMethod,
      transactionReference: req.body.transactionReference,
      notes: req.body.notes,
      staffUserId: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Payment recorded and official receipt issued.',
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

async function verifyTransaction(req, res, next) {
  try {
    const reservation = await paymentService.verifyTransaction({
      transactionId: Number(req.params.transactionId),
      status: req.body.status,
      notes: req.body.notes,
      staffUserId: req.user.id,
    });
    res.json({
      success: true,
      message: `Payment transaction marked as ${req.body.status}.`,
      reservation,
    });
  } catch (error) {
    next(error);
  }
}

async function markRefunded(req, res, next) {
  try {
    const reservation = await paymentService.markRefunded({
      paymentId: Number(req.params.paymentId),
      adminUserId: req.user.id,
      notes: req.body.notes,
    });
    res.json({ success: true, message: 'Payment marked as Refunded.', reservation });
  } catch (error) {
    next(error);
  }
}

async function getReceipt(req, res, next) {
  try {
    const receipt = await paymentModel.getTransactionReceipt(Number(req.params.transactionId));
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt not found.' });
    }

    const isStaff = ['admin', 'secretary'].includes(req.user.role);
    const isOwner = receipt.customer_user_id === req.user.id;
    if (!isStaff && !isOwner) {
      return res.status(403).json({ success: false, message: 'Access denied for this receipt.' });
    }

    res.json({ success: true, receipt });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitProof,
  payOnlineSandbox,
  listAll,
  recordDeskPayment,
  verifyTransaction,
  markRefunded,
  getReceipt,
};
