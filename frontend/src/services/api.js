import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
});

export function getStoredToken() {
  return localStorage.getItem('resort_token') || sessionStorage.getItem('resort_token');
}

export function setStoredToken(token, rememberMe = true) {
  localStorage.removeItem('resort_token');
  sessionStorage.removeItem('resort_token');
  if (token) {
    if (rememberMe) localStorage.setItem('resort_token', token);
    else sessionStorage.setItem('resort_token', token);
  }
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export default api;
