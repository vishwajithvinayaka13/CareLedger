const rootUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const BASE = rootUrl ? `${rootUrl}/api` : '/api';

export function getAuthToken() {
  return localStorage.getItem('careledger_token') || '';
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('careledger_token', token);
  } else {
    localStorage.removeItem('careledger_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}
