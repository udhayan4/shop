import React, { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  MessageSquare,
  LifeBuoy,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Sparkles,
} from 'lucide-react'
import { api } from '../services/api'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'conversations', label: 'AI Conversations', icon: MessageSquare },
  { id: 'support', label: 'Support Requests', icon: LifeBuoy },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const ORDER_STATUSES = [
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
]

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [overview, setOverview] = useState(null)
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [conversations, setConversations] = useState([])
  const [selectedConv, setSelectedConv] = useState(null)
  const [convMessages, setConvMessages] = useState([])
  const [replyText, setReplyText] = useState('')
  const [tickets, setTickets] = useState([])
  const [storeSettings, setStoreSettings] = useState(null)

  const emptyProduct = {
    name: '',
    description: '',
    category: 'Audio',
    price: '',
    stock: '',
    image_url: '',
    featured: false,
  }
  const [editingId, setEditingId] = useState(null)
  const [productForm, setProductForm] = useState(emptyProduct)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    loadTabData(activeTab)
  }, [activeTab])

  async function loadTabData(tab) {
    setError('')
    try {
      if (tab === 'overview') {
        const res = await api.adminOverview()
        setOverview(res)
      } else if (tab === 'products') {
        const res = await api.getProducts({ limit: 200 })
        setProducts(res.products || [])
      } else if (tab === 'orders') {
        const res = await api.adminGetOrders()
        setOrders(res.orders || [])
      } else if (tab === 'customers') {
        const res = await api.adminGetCustomers()
        setCustomers(res.customers || [])
      } else if (tab === 'conversations') {
        const res = await api.adminGetConversations()
        setConversations(res.conversations || [])
      } else if (tab === 'support') {
        const res = await api.adminGetTickets()
        setTickets(res.tickets || [])
      } else if (tab === 'settings') {
        const res = await api.getStoreSettings()
        setStoreSettings(res.settings || {})
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSeedSampleProducts() {
    setError('')
    setNotice('')
    try {
      await api.adminSeed()
      setNotice('Sample products and store settings seeded to Firestore.')
      loadTabData(activeTab)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await api.adminUploadImage(file)
      setProductForm((prev) => ({ ...prev, image_url: res.image_url }))
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleSaveProduct(e) {
    e.preventDefault()
    setError('')
    const payload = {
      ...productForm,
      price: Number(productForm.price),
      stock: Number(productForm.stock),
    }
    try {
      if (editingId) {
        await api.adminUpdateProduct(editingId, payload)
      } else {
        await api.adminCreateProduct(payload)
      }
      setEditingId(null)
      setProductForm(emptyProduct)
      loadTabData('products')
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeleteProduct(id) {
    try {
      await api.adminDeleteProduct(id)
      setProducts((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleOrderStatus(orderId, status) {
    try {
      const res = await api.adminUpdateOrder(orderId, { status })
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSelectConv(conv) {
    setSelectedConv(conv)
    try {
      const res = await api.adminGetConversationMessages(conv.id)
      setConvMessages(res.messages || [])
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSendAdminReply(e) {
    e.preventDefault()
    if (!selectedConv || !replyText.trim()) return
    try {
      const res = await api.adminReplyConversation(selectedConv.id, replyText.trim())
      setConvMessages((prev) => [...prev, res.message])
      setReplyText('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleUpdateTicket(ticketId, status, adminReply) {
    try {
      const res = await api.adminUpdateTicket(ticketId, { status, admin_reply: adminReply })
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    try {
      const res = await api.adminUpdateSettings(storeSettings)
      setStoreSettings(res.settings)
      setNotice('Store settings saved.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-60">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Admin Panel
            </p>
            <nav className="mt-1 flex gap-1 overflow-x-auto lg:flex-col">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition active:scale-95 ${
                      active
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-teal-50 hover:text-teal-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1 space-y-6">
          {error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {notice}
            </div>
          )}

          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-slate-900">Store Overview</h1>
                <button
                  type="button"
                  onClick={handleSeedSampleProducts}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Seed Sample Products
                </button>
              </div>
              {overview && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { label: 'Products', value: overview.stats.total_products },
                    { label: 'Orders', value: overview.stats.total_orders },
                    { label: 'Customers', value: overview.stats.total_customers },
                    { label: 'Revenue', value: `₹${Number(overview.stats.total_revenue).toLocaleString('en-IN')}` },
                    { label: 'Open Tickets', value: overview.stats.open_tickets },
                    { label: 'Escalated Chats', value: overview.stats.escalated_conversations },
                    { label: 'Low Stock', value: overview.stats.low_stock_products },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md">
                      <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                      <p className="mt-1.5 text-2xl font-bold text-slate-900">{stat.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Products */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-slate-900">Products</h1>

              <form onSubmit={handleSaveProduct} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Product Name"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Category (Audio, Wearables, Accessories, Home)"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Price (₹)"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="Stock Quantity"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <input
                      type="url"
                      placeholder="Image URL (or upload)"
                      value={productForm.image_url}
                      onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-600 focus:outline-none"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Product Description"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                    className="rounded-xl border border-slate-200 p-3 text-sm focus:border-indigo-600 focus:outline-none sm:col-span-2"
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={productForm.featured}
                      onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                    />
                    Featured on Homepage
                  </label>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 active:scale-95"
                  >
                    <Plus className="h-4 w-4" />
                    {editingId ? 'Update Product' : 'Add Product'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null)
                        setProductForm(emptyProduct)
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image_url || 'https://via.placeholder.com/80?text=Item'}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl border border-slate-100 object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.category} · ₹{Number(p.price).toLocaleString('en-IN')} · Stock: {p.stock}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(p.id)
                          setProductForm({
                            name: p.name,
                            description: p.description,
                            category: p.category,
                            price: p.price,
                            stock: p.stock,
                            image_url: p.image_url || '',
                            featured: Boolean(p.featured),
                          })
                        }}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                        aria-label="Edit product"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Orders */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
              {orders.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {o.order_number || o.id} — {o.customer_name || o.customer_email || 'Guest'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Total: ₹{Number(o.total_amount).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <select
                      value={o.status}
                      onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Customers */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{c.name || 'Customer'}</td>
                        <td className="px-4 py-3 text-slate-600">{c.email}</td>
                        <td className="px-4 py-3 capitalize text-slate-600">{c.role || 'customer'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AI Conversations */}
          {activeTab === 'conversations' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">AI Conversations</h1>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  {conversations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectConv(c)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        selectedConv?.id === c.id
                          ? 'border-indigo-600 bg-indigo-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {c.user_email || c.user_id}
                        </span>
                        {c.escalated && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            Escalated
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-600">{c.last_message}</p>
                    </button>
                  ))}
                </div>

                <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  {!selectedConv ? (
                    <p className="text-sm text-slate-500">Select a conversation to view and reply.</p>
                  ) : (
                    <>
                      <div className="max-h-80 flex-1 space-y-2.5 overflow-y-auto pr-1">
                        {convMessages.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-xl p-3 text-xs ${
                              m.role === 'user'
                                ? 'bg-indigo-50 text-slate-900'
                                : 'border border-slate-200 bg-white text-slate-800'
                            }`}
                          >
                            <span className="font-semibold uppercase text-slate-500">{m.role}: </span>
                            {m.content}
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleSendAdminReply} className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Reply as human support..."
                          className="h-9 flex-1 rounded-xl border border-slate-200 px-3 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white"
                        >
                          Reply
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Support Requests */}
          {activeTab === 'support' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">Support Requests</h1>
              {tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {t.subject} ({t.ticket_id || t.id})
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{t.description}</p>
                    </div>
                    <select
                      value={t.status}
                      onChange={(e) => handleUpdateTicket(t.id, e.target.value, t.admin_reply)}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Settings */}
          {activeTab === 'settings' && storeSettings && (
            <form onSubmit={handleSaveSettings} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h1 className="text-xl font-bold text-slate-900">Store Settings & Policies</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Store Name</label>
                  <input
                    type="text"
                    value={storeSettings.store_name || ''}
                    onChange={(e) => setStoreSettings({ ...storeSettings, store_name: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Support Email</label>
                  <input
                    type="email"
                    value={storeSettings.support_email || ''}
                    onChange={(e) => setStoreSettings({ ...storeSettings, support_email: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Return Policy</label>
                <textarea
                  rows={3}
                  value={storeSettings.return_policy || ''}
                  onChange={(e) => setStoreSettings({ ...storeSettings, return_policy: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Refund Policy</label>
                <textarea
                  rows={3}
                  value={storeSettings.refund_policy || ''}
                  onChange={(e) => setStoreSettings({ ...storeSettings, refund_policy: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Shipping Policy</label>
                <textarea
                  rows={2}
                  value={storeSettings.shipping_policy || ''}
                  onChange={(e) => setStoreSettings({ ...storeSettings, shipping_policy: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 active:scale-95"
              >
                Save Settings
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
