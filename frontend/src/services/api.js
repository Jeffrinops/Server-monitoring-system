// services/api.js
// Centralized Axios API configuration for SMS Backend

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for unified, clear error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    let errorMessage = 'An unexpected error occurred';

    if (error.response) {
      // Backend returned an error response (4xx, 5xx)
      const data = error.response.data;
      if (data && data.message) {
        errorMessage = data.message;
      } else if (data && data.errors && Array.isArray(data.errors)) {
        errorMessage = data.errors.map((e) => e.msg || e.message).join(', ');
      } else {
        errorMessage = `Server Error (${error.response.status}): ${error.response.statusText}`;
      }
    } else if (error.request) {
      // Request made but no response received (backend offline or network error)
      errorMessage = `Cannot connect to SMS Backend at ${API_BASE_URL}. Ensure the backend service is running.`;
    } else {
      errorMessage = error.message;
    }

    const enhancedError = new Error(errorMessage);
    enhancedError.originalError = error;
    enhancedError.status = error.response ? error.response.status : null;
    return Promise.reject(enhancedError);
  }
);

export default apiClient;

