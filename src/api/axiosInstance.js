import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

console.log('Active API Base URL:', API.defaults.baseURL);

// Add a request interceptor to include the JWT token
API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  console.log('AXIOS ATTEMPTING SEND - Token found:', token ? 'YES' : 'NO');
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;
