import axios from 'axios';
import { SafeStorage } from '../utils/storage';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30000,
});

// Request interceptor - Add token to every request
API.interceptors.request.use((req) => {
  const token = SafeStorage.getToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  } else {
    // Log when no token is available
    console.debug('ℹ️  No auth token available for request:', req.url);
  }
  return req;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor - Handle common errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('⚠️  Unauthorized (401) - Token may be invalid or expired');
      // Clear storage on unauthorized
      SafeStorage.removeToken();
      SafeStorage.removeItem('user');
      // Trigger auth refresh by redirecting to login if not already there
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        console.log('Redirecting to login due to 401');
      }
    } else if (error.response?.status === 403) {
      console.warn('⚠️  Forbidden (403) - Insufficient permissions');
    } else if (error.response?.status === 500) {
      console.error('❌ Server error (500):', error.response?.data?.message);
    }
    return Promise.reject(error);
  }
);

export default API;