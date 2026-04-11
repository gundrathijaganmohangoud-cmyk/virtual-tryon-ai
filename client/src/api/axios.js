import axios from 'axios';
import { SafeStorage } from '../utils/storage';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Automatically attach JWT token to every request
API.interceptors.request.use((req) => {
  const token = SafeStorage.getToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

export default API;