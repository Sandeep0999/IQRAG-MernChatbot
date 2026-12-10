import axios from 'axios';

const TOKEN_KEY = 'qrag-token';
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!rawApiBaseUrl && import.meta.env.PROD) {
  console.error('[Config Error] VITE_API_BASE_URL is not set for this production build.');
}

const API_BASE_URL = (rawApiBaseUrl || 'http://localhost:5000/api').replace(/\/+$/, '');

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredToken(token, rememberMe = true) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Bearer JWT token automatically on outgoing requests
apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors into clean Error objects with server message
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;
    const isAuthAttempt =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      clearStoredToken();
    }

    let message = serverMessage;
    if (!message) {
      if (error.code === 'ECONNABORTED') {
        message = 'The request timed out. Please try again.';
      } else if (!error.response) {
        message = 'Unable to connect to the !QRAG server. Please ensure the backend is running.';
      } else {
        message = 'Something went wrong. Please try again.';
      }
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    return Promise.reject(normalizedError);
  }
);

export const healthApi = {
  check: async () => {
    const { data } = await apiClient.get('/health');
    return data;
  },
};

export const authApi = {
  register: async ({ name, email, password }) => {
    const { data } = await apiClient.post('/auth/register', { name, email, password });
    return data;
  },
  login: async ({ email, password }) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return data;
  },
  getMe: async () => {
    const { data } = await apiClient.get('/auth/me');
    return data;
  },
};

export const documentsApi = {
  list: async () => {
    const { data } = await apiClient.get('/documents');
    return data;
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/documents/${id}`);
    return data;
  },
  upload: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      // Allow up to 5 minutes for large PDFs + Gemini embedding generation
      timeout: 300000,
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percent);
        }
      },
    });
    return data;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/documents/${id}`);
    return data;
  },
};

export const chatApi = {
  ask: async ({ documentId, question }) => {
    const { data } = await apiClient.post(
      '/chat/ask',
      { documentId, question },
      { timeout: 60000 }
    );
    return data;
  },
  getHistory: async (documentId) => {
    const { data } = await apiClient.get(`/chat/history/${documentId}`);
    return data;
  },
  clearHistory: async (documentId) => {
    const { data } = await apiClient.delete(`/chat/history/${documentId}`);
    return data;
  },
};

export default apiClient;
