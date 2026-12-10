import api, {
  setAccessToken,
  clearAccessToken,
  refreshSessionOnce,
} from './api';

const clearLegacyStorage = () => {
  localStorage.removeItem('labloop_token');
  localStorage.removeItem('labloop_user');
  sessionStorage.removeItem('labloop_token');
  sessionStorage.removeItem('labloop_user');
};

export const authService = {
  login: async (email, password) => {
    clearLegacyStorage();
    const perfStart = performance.now();
    console.debug('[authService] POST /auth/login - starting');
    const data = await api.post('/auth/login', { email, password });
    console.debug('[authService] POST /auth/login - completed in', performance.now() - perfStart, 'ms');
    const token = data.accessToken || data.token;
    if (token) {
      setAccessToken(token);
    }
    return { ...data, accessToken: token };
  },

  register: async (userData) => {
    clearLegacyStorage();
    const perfStart = performance.now();
    console.debug('[authService] POST /auth/register - starting');
    const data = await api.post('/auth/register', userData);
    console.debug('[authService] POST /auth/register - completed in', performance.now() - perfStart, 'ms');
    const token = data.accessToken || data.token;
    if (token) {
      setAccessToken(token);
    }
    return { ...data, accessToken: token };
  },

  refresh: async () => {
    const perfStart = performance.now();
    console.debug('[authService] POST /auth/refresh - starting');
    const res = await refreshSessionOnce();
    console.debug('[authService] POST /auth/refresh - completed in', performance.now() - perfStart, 'ms');
    return res;
  },

  getMe: async () => {
    const perfStart = performance.now();
    console.debug('[authService] GET /auth/me - starting');
    const res = await api.get('/auth/me');
    console.debug('[authService] GET /auth/me - completed in', performance.now() - perfStart, 'ms');
    return res;
  },

  updateProfile: async (profileData) => {
    const perfStart = performance.now();
    console.debug('[authService] PUT /auth/profile - starting');
    const res = await api.put('/auth/profile', profileData);
    console.debug('[authService] PUT /auth/profile - completed in', performance.now() - perfStart, 'ms');
    return res;
  },

  logout: async () => {
    const perfStart = performance.now();
    console.debug('[authService] POST /auth/logout - starting');
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('[authService] Logout request notice:', err.message);
    } finally {
      clearAccessToken();
      clearLegacyStorage();
    }
    console.debug('[authService] POST /auth/logout - completed in', performance.now() - perfStart, 'ms');
  },
};

export default authService;
