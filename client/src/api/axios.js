import axios from 'axios';

// Create one axios instance so every page uses the same base URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Add the saved JWT token to every request header.
api.interceptors.request.use(function (config) {
  const token = localStorage.getItem('carebridge_token');
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

// Handle 401 (token expired) and server-not-running errors.
api.interceptors.response.use(
  function (response) {
    return response;
  },
  function (error) {
    if (error.response && error.response.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthAttempt =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/admin-login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/change-password') ||
        (error.config?.method === 'delete' && requestUrl.includes('/users/me'));

      if (!isAuthAttempt) {
        localStorage.removeItem('carebridge_token');
        localStorage.removeItem('carebridge_user');
        const onLoginPage =
          window.location.pathname === '/login' ||
          window.location.pathname === '/admin/login';
        if (!onLoginPage) {
          window.location.href = '/login';
        }
      }
    } else if (!error.response) {
      // No response means backend is down or URL is wrong.
      error.response = {
        status: 0,
        data: {
          message:
            'Cannot reach the CareBridge API at ' +
            api.defaults.baseURL +
            '. Make sure the server is running (npm start in server/) and VITE_API_URL in client/.env is correct.',
        },
      };
    }
    return Promise.reject(error);
  }
);

export default api;
