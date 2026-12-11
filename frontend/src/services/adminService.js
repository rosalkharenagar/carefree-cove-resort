import api from './api';

export const adminService = {
  getOverview: () => api.get('/admin/overview').then((r) => r.data),
  getCustomers: (params = {}) => api.get('/admin/customers', { params }).then((r) => r.data),
  getCustomerDetails: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data),
  getUsers: () => api.get('/admin/users').then((r) => r.data),
  createUser: (payload) => api.post('/admin/users', payload).then((r) => r.data),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then((r) => r.data),
  getReports: (params = {}) => api.get('/reports', { params }).then((r) => r.data),
  getSettings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (settings) => api.put('/admin/settings', { settings }).then((r) => r.data),
  getContactMessages: () => api.get('/admin/contact-messages').then((r) => r.data),
  updateContactMessage: (id, payload) =>
    api.patch(`/admin/contact-messages/${id}`, payload).then((r) => r.data),
  getPublicSettings: () => api.get('/public/settings').then((r) => r.data),
  getPublicReviews: () => api.get('/public/reviews').then((r) => r.data),
  submitReview: (payload) => api.post('/public/reviews', payload).then((r) => r.data),
  submitContact: (payload) => api.post('/public/contact', payload).then((r) => r.data),
};
