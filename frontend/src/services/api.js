const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'lc_auth_token';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors (e.g. restricted browsing contexts)
  }
}

/**
 * Reusable REST API request helper.
 * Automatically attaches the JWT Bearer token and normalizes API errors.
 */
export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  const activeToken = token ?? getStoredToken();

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Unable to reach the Local Connect API. Make sure the backend server is running.');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const err = new Error(payload?.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return payload;
}

export const authApi = {
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  me: (token) => apiRequest('/auth/me', { token }),
  changePassword: (data) => apiRequest('/auth/change-password', { method: 'PATCH', body: data }),
};

export const profileApi = {
  getMe: () => apiRequest('/profiles/me'),
  updateMe: (data) => apiRequest('/profiles/me', { method: 'PATCH', body: data }),
  updateProvider: (data) => apiRequest('/profiles/provider', { method: 'PATCH', body: data }),
  getPublicProvider: (userId) => apiRequest(`/profiles/provider/${userId}`),
};

export const categoryApi = {
  list: () => apiRequest('/categories'),
  create: (data) => apiRequest('/categories', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/categories/${id}`, { method: 'PATCH', body: data }),
  deactivate: (id) => apiRequest(`/categories/${id}`, { method: 'DELETE' }),
};

export const serviceApi = {
  list: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    return apiRequest(`/services${qs ? `?${qs}` : ''}`);
  },
  listMine: () => apiRequest('/services/mine'),
  create: (data) => apiRequest('/services', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/services/${id}`, { method: 'PATCH', body: data }),
  remove: (id) => apiRequest(`/services/${id}`, { method: 'DELETE' }),
};

export const providerApi = {
  nearby: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    return apiRequest(`/providers/nearby${qs ? `?${qs}` : ''}`);
  },
};

export const requestApi = {
  create: (data) => apiRequest('/requests', { method: 'POST', body: data }),
  listMine: (status = '') =>
    apiRequest(`/requests/mine${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  getById: (id) => apiRequest(`/requests/${id}`),
  updateStatus: (id, data) => apiRequest(`/requests/${id}/status`, { method: 'PATCH', body: data }),
};

export const reviewApi = {
  create: (data) => apiRequest('/reviews', { method: 'POST', body: data }),
  listByProvider: (providerId) => apiRequest(`/reviews/provider/${providerId}`),
  listMine: () => apiRequest('/reviews/mine'),
  remove: (id) => apiRequest(`/reviews/${id}`, { method: 'DELETE' }),
};

export const notificationApi = {
  list: (unreadOnly = false) =>
    apiRequest(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
  markRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};

export const paymentApi = {
  getConfig: () => apiRequest('/payments/config'),
  createOrder: (requestId) => apiRequest('/payments/order', { method: 'POST', body: { requestId } }),
  verify: (payload) => apiRequest('/payments/verify', { method: 'POST', body: payload }),
  listMine: () => apiRequest('/payments/mine'),
};

export const adminApi = {
  stats: () => apiRequest('/admin/stats'),
  listUsers: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
    });
    const qs = search.toString();
    return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  setUserStatus: (id, isActive) =>
    apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { isActive } }),
  verifyProvider: (userId, verificationStatus) =>
    apiRequest(`/admin/providers/${userId}/verify`, {
      method: 'PATCH',
      body: { verificationStatus },
    }),
  listCategories: () => apiRequest('/admin/categories'),
  listRequests: (status = '') =>
    apiRequest(`/admin/requests${status ? `?status=${encodeURIComponent(status)}` : ''}`),
};
