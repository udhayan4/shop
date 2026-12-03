import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ShoppingBag, MessageSquare, Check, Star, Sparkles } from 'lucide-react'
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
  const [reviews, setReviews] = useState([])
  const [avgRating, setAvgRating] = useState(0)
  const [summary, setSummary] = useState(null)
  const [reviewAuthor, setReviewAuthor] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [qaQuestion, setQaQuestion] = useState('')
  const [qaAnswer, setQaAnswer] = useState('')
  const [qaLoading, setQaLoading] = useState(false)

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
    api
      .getProductReviews(productId)
      .then((res) => {
        if (active) {
          setReviews(res.reviews || [])
          setAvgRating(res.average_rating || 0)
        }
      })
      .catch(() => {})
    api
      .getProductReviewsSummary(productId)
      .then((res) => {
        if (active) setSummary(res)
      })
      .catch(() => {})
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

      {/* AI Product Q&A */}
      <div className="mt-10 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          AI Product Q&amp;A
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Ask about specs, compatibility, battery life, or warranty for {product.name}.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!qaQuestion.trim()) return
            setQaLoading(true)
            try {
              const res = await api.askProductQuestion(productId, qaQuestion.trim())
              setQaAnswer(res.answer || '')
            } catch {
              setQaAnswer('Could not get an answer right now. Please try again.')
            } finally {
              setQaLoading(false)
            }
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            placeholder={`Ask anything about ${product.name}...`}
            value={qaQuestion}
            onChange={(e) => setQaQuestion(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={qaLoading}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {qaLoading ? 'Asking...' : 'Ask AI'}
          </button>
        </form>
        {qaAnswer && (
          <div className="mt-3 rounded-xl border border-indigo-100 bg-white p-4 text-sm text-slate-700">
            {qaAnswer}
          </div>
        )}
      </div>

      {/* Reviews & AI Summary */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-teal-600" />
              AI Review Summary
            </h2>
            <div className="mt-2 flex items-center gap-2">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span className="text-lg font-bold text-slate-900">{avgRating || 'New'}</span>
              <span className="text-xs text-slate-500">({reviews.length} reviews)</span>
            </div>
            {summary?.summary && <p className="mt-3 text-sm text-slate-700">{summary.summary}</p>}
            {summary?.pros?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Pros</p>
                <ul className="mt-1 space-y-1 text-xs text-slate-700">
                  {summary.pros.map((p, i) => (
                    <li key={i}>• {p}</li>
                  ))}
                </ul>
              </div>
            )}
            {summary?.cons?.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Cons</p>
                <ul className="mt-1 space-y-1 text-xs text-slate-700">
                  {summary.cons.map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!reviewComment.trim()) return
              setSubmittingReview(true)
              try {
                const res = await api.createProductReview(productId, {
                  author: reviewAuthor.trim() || 'Shopper',
                  rating: Number(reviewRating),
                  comment: reviewComment.trim(),
                })
                setReviews((prev) => [res.review, ...prev])
                setReviewComment('')
                const sumRes = await api.getProductReviewsSummary(productId).catch(() => null)
                if (sumRes) setSummary(sumRes)
              } finally {
                setSubmittingReview(false)
              }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Write a Review</h3>
            <input
              type="text"
              placeholder="Your name (optional)"
              value={reviewAuthor}
              onChange={(e) => setReviewAuthor(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              placeholder="Share your experience..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Customer Reviews ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No reviews yet. Be the first to review this product!
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{rev.author || 'Shopper'}</span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: rev.rating || 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
