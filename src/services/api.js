import { API_BASE_URL } from '../config/env';

export const ADMIN_TOKEN_KEY = 'joy_africana_admin_token';
export const ADMIN_USER_KEY = 'joy_africana_admin_user';

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getStoredAdminUser() {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(token, admin) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

export function resolveImageUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch(path, options = {}) {
  const token = getAdminToken();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  let textBody = '';
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    textBody = await response.text().catch(() => '');
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      path.startsWith('/api/admin/') &&
      !path.startsWith('/api/admin/auth/login') &&
      !path.startsWith('/api/admin/auth/setup')
    ) {
      clearAdminSession();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    const message =
      (data && (data.message || data.error)) ||
      textBody.trim() ||
      `Request failed with status ${response.status}`;
    const code = data && data.code ? data.code : undefined;
    throw new ApiError(message, response.status, code);
  }

  return data;
}

export const ADMIN_NOTIFICATIONS_EVENT = 'joy_admin_notifications_refresh';

export function triggerNotificationsRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ADMIN_NOTIFICATIONS_EVENT));
  }
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);

  const data = await apiFetch('/api/admin/upload', {
    method: 'POST',
    body: formData,
  });

  return resolveImageUrl(data?.url || '');
}
