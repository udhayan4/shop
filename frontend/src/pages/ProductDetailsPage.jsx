import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ShoppingBag, MessageSquare, Check } from 'lucide-react'
import { api } from '../services/api'
import { useCart } from '../context/CartContext'

export default function ProductDetailsPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const [product, setProduct] = useState(null)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .getProduct(productId)
      .then((res) => {
        if (active) setProduct(res.product)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [productId])

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-14 text-sm text-neutral-500 sm:px-6">Loading product...</div>
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm text-neutral-600">{error || 'Product not found.'}</p>
          <Link to="/shop" className="mt-4 inline-block text-sm font-medium text-neutral-900 underline">
            Back to Shop
          </Link>
        </div>
      </div>
    )
  }

  const inStock = Number(product.stock ?? 0) > 0

  function handleAddToCart() {
    if (!inStock) return
    addToCart(product, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  function handleAskAI() {
    navigate(`/assistant?q=${encodeURIComponent(`Tell me more about ${product.name}`)}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Shop
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-50">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full max-h-[460px] w-full object-cover"
            />
          ) : (
            <div className="flex h-80 items-center justify-center text-sm text-neutral-400">
              No image available
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            {product.category}
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">
            {product.name}
          </h1>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-2xl font-semibold text-neutral-900">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                inStock
                  ? 'border border-neutral-200 bg-neutral-50 text-neutral-700'
                  : 'border border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {inStock ? `In Stock (${product.stock} available)` : 'Out of Stock'}
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-neutral-600">{product.description}</p>

          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Specifications
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs capitalize text-neutral-500">{k.replace(/_/g, ' ')}</dt>
                    <dd className="font-medium text-neutral-900">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                -
              </button>
              <span className="px-3 text-sm font-medium text-neutral-900">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                className="px-3.5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={handleAddToCart}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {added ? 'Added to Cart' : 'Add to Cart'}
            </button>

            <button
              type="button"
              onClick={handleAskAI}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              <MessageSquare className="h-4 w-4" />
              Ask AI
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
