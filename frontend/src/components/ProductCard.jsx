import React from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Check, Eye, Heart } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'

export default function ProductCard({ product, compact = false }) {
  const { addToCart } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [added, setAdded] = React.useState(false)
  const inStock = Number(product.stock ?? 0) > 0
  const wishlisted = isWishlisted(product.id)

  function handleAdd() {
    if (!inStock) return
    addToCart(product, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-teal-300">
      <Link
        to={`/products/${product.id}`}
        className={`relative block overflow-hidden bg-slate-100 ${compact ? 'h-40' : 'h-56'}`}
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover object-center"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            No image
          </div>
        )}
        {product.category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700 shadow-xs">
            {product.category}
          </span>
        )}
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
            inStock ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
          }`}
        >
          {inStock ? 'In Stock' : 'Sold Out'}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product)
          }}
          title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm transition hover:scale-105 hover:text-rose-500"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-1 text-base font-bold text-slate-900 hover:text-teal-700"
        >
          {product.name}
        </Link>

        {!compact && product.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {product.description}
          </p>
        )}

        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-lg font-extrabold text-slate-900">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          <Link
            to={`/products/${product.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </Link>
        </div>

        <button
          type="button"
          disabled={!inStock}
          onClick={handleAdd}
          className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 ${
            added ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-teal-600 hover:bg-teal-700'
          }`}
        >
          {added ? (
            <>
              <Check className="h-4 w-4" />
              Added to Cart
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" />
              Add to Cart
            </>
          )}
        </button>
      </div>
    </div>
  )
}
