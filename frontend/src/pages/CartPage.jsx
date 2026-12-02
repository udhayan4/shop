import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2, ShoppingBag, ArrowRight, Smartphone, CreditCard, Banknote } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'
import { api } from '../services/api'

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
  { id: 'Card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'COD', label: 'Cash on Delivery (COD)', icon: Banknote },
]

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, clearCart, subtotal } = useCart()
  const { refreshProducts } = useProducts()
  const navigate = useNavigate()

  const [shipping, setShipping] = useState({
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    postal_code: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [paymentRef, setPaymentRef] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleCheckout(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await api.placeOrder({
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
        shipping_address: shipping,
        payment_method: paymentMethod,
        payment_reference: paymentRef.trim() || undefined,
      })
      clearCart()
      refreshProducts()
      navigate('/orders')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-100 bg-teal-50 text-teal-600">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Browse our store or ask Shopora AI to help you find what you need.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/shop" className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Browse Shop
          </Link>
          <Link to="/assistant" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Ask AI Assistant
          </Link>
        </div>
      </div>
    )
  }

  const shippingFee = subtotal >= 999 ? 0 : 79

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shopping Cart &amp; Checkout</h1>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <img
                src={item.image_url || 'https://via.placeholder.com/120?text=Shopora'}
                alt={item.name}
                className="h-20 w-20 rounded-xl border border-slate-100 bg-slate-50 object-cover"
              />
              <div className="flex-1">
                <Link to={`/products/${item.id}`} className="text-sm font-semibold text-slate-900 hover:text-teal-700">
                  {item.name}
                </Link>
                <p className="mt-1 text-sm font-bold text-slate-700">
                  ₹{Number(item.price).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="flex items-center rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    -
                  </button>
                  <span className="px-2.5 text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleCheckout} className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
            <div className="mt-3 space-y-2 border-b border-slate-200 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Free' : `₹${shippingFee}`}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>₹{(subtotal + shippingFee).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shipping Details
            </h3>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={shipping.full_name}
              onChange={(e) => setShipping({ ...shipping, full_name: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
            />
            <input
              type="tel"
              required
              placeholder="Phone Number"
              value={shipping.phone}
              onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Street Address"
              value={shipping.address_line}
              onChange={(e) => setShipping({ ...shipping, address_line: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={shipping.city}
                onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                value={shipping.postal_code}
                onChange={(e) => setShipping({ ...shipping, postal_code: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment Method
            </h3>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon
                const active = paymentMethod === pm.id
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(pm.id)
                      setPaymentRef('')
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-teal-600 bg-teal-50/70 text-teal-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{pm.label}</span>
                  </button>
                )
              })}
            </div>

            {paymentMethod === 'UPI' && (
              <input
                type="text"
                placeholder="UPI ID (e.g. name@okaxis)"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            )}
            {paymentMethod === 'Card' && (
              <input
                type="text"
                placeholder="Cardholder Name (demo checkout)"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {submitting ? 'Placing Order...' : `Pay & Place Order (${paymentMethod})`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
