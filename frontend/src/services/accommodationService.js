import api from './api';

export const accommodationService = {
  getAll: (params = {}) => api.get('/accommodations', { params }).then((r) => r.data),
  getOne: (idOrSlug) => api.get(`/accommodations/${idOrSlug}`).then((r) => r.data),
  checkAvailability: (id, params) =>
    api.get(`/accommodations/${id}/availability`, { params }).then((r) => r.data),
  getCalendar: (id, month) =>
    api.get(`/accommodations/${id}/calendar`, { params: { month } }).then((r) => r.data),
  getAmenities: () => api.get('/accommodations/amenities/list').then((r) => r.data),
  create: (payload) => api.post('/accommodations', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/accommodations/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/accommodations/${id}`).then((r) => r.data),
  uploadImages: (id, formData) =>
    api
      .post(`/accommodations/${id}/images`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  deleteImage: (imageId) => api.delete(`/accommodations/images/${imageId}`).then((r) => r.data),
};
