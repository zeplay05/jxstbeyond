const TOKEN_KEY = 'jxst_admin_token'

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (options.auth) {
    const token = getAdminToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }
  const res = await fetch(path, {
    ...options,
    headers,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  // Public
  getSite: () => request('/api/site'),
  getRoster: () => request('/api/roster'),
  verifyRequestPassword: (password) =>
    request('/api/requests/verify-password', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  submitJoinRequest: (payload) =>
    request('/api/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin Auth
  adminLogin: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  adminMe: () => request('/api/admin/me', { auth: true }),
  updateCredentials: (payload) =>
    request('/api/admin/credentials', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Admin Settings
  getAdminSettings: () => request('/api/admin/settings', { auth: true }),
  updateUiSettings: (payload) =>
    request('/api/admin/settings/ui', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateMusicSettings: (payload) =>
    request('/api/admin/settings/music', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateRoles: (roles) =>
    request('/api/admin/roles', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ roles }),
    }),

  // Admin Roster
  replaceRoster: (members) =>
    request('/api/admin/roster', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ members }),
    }),
  createMember: (payload) =>
    request('/api/admin/roster', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateMember: (id, payload) =>
    request(`/api/admin/roster/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteMember: (id) =>
    request(`/api/admin/roster/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
  reorderMember: (id, direction) =>
    request('/api/admin/roster/reorder', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ id, direction }),
    }),
  importRoster: (members) =>
    request('/api/admin/roster/import', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ members }),
    }),
  exportRoster: () => request('/api/admin/roster/export', { auth: true }),

  // Admin Alliance
  createSubGang: (payload) =>
    request('/api/admin/alliance/subgangs', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteSubGang: (id) =>
    request(`/api/admin/alliance/subgangs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
  createPartner: (payload) =>
    request('/api/admin/alliance/partners', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deletePartner: (id) =>
    request(`/api/admin/alliance/partners/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
  updatePartnerLayout: (partnerLayout) =>
    request('/api/admin/alliance/layout', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ partnerLayout }),
    }),

  // Admin Firebase
  saveFirebaseConfig: (payload) =>
    request('/api/admin/firebase', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  syncFirebase: (payload) =>
    request('/api/admin/firebase/sync', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Admin Security
  resetTokenSecret: () =>
    request('/api/admin/security/reset-token', {
      method: 'POST',
      auth: true,
    }),

  // Admin Requests
  getRequests: () => request('/api/admin/requests', { auth: true }),
  approveRequest: (id, role) =>
    request(`/api/admin/requests/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ role }),
    }),
  rejectRequest: (id) =>
    request(`/api/admin/requests/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      auth: true,
    }),
  deleteRequest: (id) =>
    request(`/api/admin/requests/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
}
