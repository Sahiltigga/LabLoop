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
    const data = await api.post('/auth/login', { email, password });
    const token = data.accessToken || data.token;
    if (token) {
      setAccessToken(token);
    }
    return { ...data, accessToken: token };
  },

  register: async (userData) => {
    clearLegacyStorage();
    const data = await api.post('/auth/register', userData);
    const token = data.accessToken || data.token;
    if (token) {
      setAccessToken(token);
    }
    return { ...data, accessToken: token };
  },

  refresh: async () => {
    return await refreshSessionOnce();
  },

  getMe: async () => {
    return await api.get('/auth/me');
  },

  updateProfile: async (profileData) => {
    return await api.put('/auth/profile', profileData);
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('[authService] Logout request notice:', err.message);
    } finally {
      clearAccessToken();
      clearLegacyStorage();
    }
  },
};

export default authService;
