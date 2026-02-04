import axios from 'axios';

const api = axios.create({
  baseURL: 'http://10.118.141.200:5000/api',
  // REMOVIDO: headers: { "Content-Type": "multipart/form-data" },
});

// Adiciona o token em todas as requisições automaticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;