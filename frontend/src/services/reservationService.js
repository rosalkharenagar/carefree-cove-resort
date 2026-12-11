import api from './api';

export const reservationService = {
  create: (payload) => api.post('/reservations', payload).then((r) => r.data),
  getMine: () => api.get('/customers/reservations').then((r) => r.data),
  getOne: (id) => api.get(`/reservations/${id}`).then((r) => r.data),
  cancelMine: (id, reason) =>
    api.patch(`/reservations/${id}/cancel`, { reason }).then((r) => r.data),
  getAllAdmin: (params = {}) => api.get('/reservations', { params }).then((r) => r.data),
  updateStatusAdmin: (id, payload) =>
    api.patch(`/reservations/${id}/status`, payload).then((r) => r.data),
};
