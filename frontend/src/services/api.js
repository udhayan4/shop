import { auth } from '../firebase/config'

const rawBase = import.meta.env.VITE_API_BASE_URL || ''
const API_BASE = (
  import.meta.env.DEV
    ? rawBase || 'http://localhost:8000'
    : (rawBase && !rawBase.includes('localhost') && !rawBase.includes('127.0.0.1') ? rawBase : 'https://shop-vjpb.onrender.com')
).replace(/\/$/, '')
const SESSION_KEY = 'shopora_session_id'

export function getShoporaSessionId() {
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}`
    localStorage.setItem(SESSION_KEY, id)
  }
  return id
}

async function getAuthHeaders() {
  const headers = {
    'X-Shopora-Session': getShoporaSessionId(),
  }
  if (!auth?.currentUser) return headers
  try {
    const token = await auth.currentUser.getIdToken()
    if (token) headers.Authorization = `Bearer ${token}`
  } catch {
    // Ignore token errors
  }
  return headers
}

async function request(path, options = {}) {
  const authHeaders = await getAuthHeaders()
  const isFormData = options.body instanceof FormData

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...authHeaders,
    ...(options.headers || {}),
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.detail || data.message || `Request failed (${response.status})`)
  }
  return data
}

export const api = {
  getHealth: () => request('/health'),
  getStoreSettings: () => request('/settings'),

  getProducts: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
    })
    const query = qs.toString()
    return request(`/products${query ? `?${query}` : ''}`)
  },
  getProduct: (productId) => request(`/products/${productId}`),

  placeOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => request('/orders'),
  getOrder: (orderId) => request(`/orders/${orderId}`),

  createSupportTicket: (payload) =>
    request('/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  getMyTickets: () => request('/support/tickets'),

  getWelcome: () => request('/chat/welcome'),
  sendChat: (payload) =>
    request('/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getConversations: () => request('/conversations'),
  getConversationMessages: (conversationId) =>
    request(`/conversations/${conversationId}/messages`),

  adminSeed: () => request('/admin/seed', { method: 'POST' }),
  adminOverview: () => request('/admin/overview'),
  adminCreateProduct: (payload) =>
    request('/admin/products', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateProduct: (productId, payload) =>
    request(`/admin/products/${productId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteProduct: (productId) =>
    request(`/admin/products/${productId}`, { method: 'DELETE' }),
  adminUploadImage: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/admin/products/upload-image', { method: 'POST', body: form })
  },
  adminGetOrders: () => request('/admin/orders'),
  adminUpdateOrder: (orderId, payload) =>
    request(`/admin/orders/${orderId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminGetCustomers: () => request('/admin/customers'),
  adminGetConversations: () => request('/admin/conversations'),
  adminGetConversationMessages: (conversationId) =>
    request(`/admin/conversations/${conversationId}/messages`),
  adminReplyConversation: (conversationId, message) =>
    request(`/admin/conversations/${conversationId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  adminGetTickets: () => request('/admin/support/tickets'),
  adminUpdateTicket: (ticketId, payload) =>
    request(`/admin/support/tickets/${ticketId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminUpdateSettings: (payload) =>
    request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getProductReviews: (productId) => request(`/products/${productId}/reviews`),
  createProductReview: (productId, payload) =>
    request(`/products/${productId}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  getProductReviewsSummary: (productId) => request(`/products/${productId}/reviews/summary`),
  imageSearchProducts: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/products/image-search', { method: 'POST', body: form })
  },
  askProductQuestion: (productId, question) =>
    request(`/products/${productId}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),
  roomDeskAdvisor: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/products/room-advisor', { method: 'POST', body: form })
  },
  createProductAlert: (payload) =>
    request('/products/alerts', { method: 'POST', body: JSON.stringify(payload) }),
}
