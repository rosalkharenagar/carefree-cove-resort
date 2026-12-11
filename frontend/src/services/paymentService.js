import api from './api';

export const paymentService = {
  submitBankTransfer: (reservationId, formData) =>
    api
      .post(`/payments/${reservationId}/submit-proof`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  payOnlineSandbox: (reservationId, payload) =>
    api.post(`/payments/${reservationId}/online-sandbox`, payload).then((r) => r.data),
  getReceipt: (transactionId) => api.get(`/payments/receipt/${transactionId}`).then((r) => r.data),
  getAllAdmin: (params = {}) => api.get('/payments', { params }).then((r) => r.data),
  recordAdmin: (reservationId, payload) =>
    api.post(`/payments/${reservationId}/record`, payload).then((r) => r.data),
  verifyTransaction: (transactionId, payload) =>
    api.patch(`/payments/transactions/${transactionId}/verify`, payload).then((r) => r.data),
  markRefunded: (paymentId, notes) =>
    api.patch(`/payments/${paymentId}/refund`, { notes }).then((r) => r.data),
};
