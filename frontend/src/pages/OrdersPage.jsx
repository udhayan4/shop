import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, MessageSquare } from 'lucide-react'
import { api } from '../services/api'

export default function OrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getMyOrders()
      .then((res) => setOrders(res.orders || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Orders</h1>
      <p className="mt-1 text-sm text-slate-600">Track deliveries and review your recent purchases.</p>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading your orders...</p>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-sm text-amber-900">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Package className="mx-auto h-8 w-8 text-teal-600" />
          <p className="mt-3 text-sm text-slate-600">You have not placed any orders yet.</p>
          <Link to="/shop" className="mt-4 inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Order #{order.order_number || order.id}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.created_at ? new Date(order.created_at).toLocaleDateString() : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {order.payment_method && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {order.payment_method} · {order.payment_status || 'Paid'}
                    </span>
                  )}
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                    {order.status}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {(order.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm text-slate-700">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>₹{Number(item.line_total || item.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {/* Live Order Tracking Timeline */}
              {(() => {
                const steps = ['placed', 'packed', 'shipped', 'delivered']
                const currentIdx = Math.max(0, steps.indexOf((order.status || 'placed').toLowerCase()))
                return (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                      {steps.map((step, idx) => {
                        const done = idx <= currentIdx
                        return (
                          <div key={step} className="flex flex-1 items-center">
                            <div className="flex flex-col items-center">
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                                  done ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className={`mt-1 text-[11px] font-medium capitalize ${done ? 'text-teal-700' : 'text-slate-400'}`}>
                                {step}
                              </span>
                            </div>
                            {idx < steps.length - 1 && (
                              <div className={`mx-2 h-0.5 flex-1 ${idx < currentIdx ? 'bg-teal-600' : 'bg-slate-200'}`} />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })()}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">{order.tracking_note || 'Order confirmed.'}</p>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/assistant?q=${encodeURIComponent(`Where is my order ${order.order_number || order.id}?`)}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask AI about this order
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
