import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Sparkles,
  ArrowRight,
  Headphones,
  Watch,
  Briefcase,
  Home as HomeIcon,
  Laptop,
  Truck,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { useProducts } from '../context/ProductsContext'
import ProductCard from '../components/ProductCard'

const POPULAR_CATEGORIES = [
  { name: 'Audio', description: 'Headphones & speakers', icon: Headphones, badge: 'bg-teal-50 text-teal-700 border-teal-100' },
  { name: 'Wearables', description: 'Watches & fitness bands', icon: Watch, badge: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  { name: 'Tech', description: 'Keyboards & chargers', icon: Laptop, badge: 'bg-sky-50 text-sky-700 border-sky-100' },
  { name: 'Accessories', description: 'Bags & sunglasses', icon: Briefcase, badge: 'bg-amber-50 text-amber-700 border-amber-100' },
  { name: 'Home', description: 'Lamps & desk mats', icon: HomeIcon, badge: 'bg-rose-50 text-rose-700 border-rose-100' },
]

function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="h-52 animate-pulse bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
        <div className="flex gap-2 pt-2">
          <div className="h-9 flex-1 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-9 flex-1 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState('')
  const { products, loading, error } = useProducts()
  const navigate = useNavigate()

  function handleSearchSubmit(e) {
    e.preventDefault()
    const q = searchTerm.trim()
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop')
  }

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4)
  const spotlightProduct = featuredProducts[0] || products[0]
  const recommendedProducts = products.slice(0, 8)

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      {/* Split Editorial Hero */}
      <section className="grid grid-cols-1 gap-6 rounded-3xl border border-slate-200/80 bg-gradient-to-br from-teal-50/70 via-white to-amber-50/40 p-6 shadow-xs lg:grid-cols-12 lg:items-center lg:p-10">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-700">
            <Sparkles className="h-3.5 w-3.5" />
            Shopora AI Boutique
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Everyday essentials, curated with your personal AI shopper.
          </h1>
          <p className="mt-3 max-w-xl text-base text-slate-600">
            Discover 12+ handpicked tech, audio, and home products—or ask Shopora AI to compare specs, check stock, and track your delivery.
          </p>

          <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search headphones, keyboards, watches..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-12 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-teal-600" />
              Free shipping over ₹999
            </span>
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw className="h-4 w-4 text-teal-600" />
              14-day easy returns
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              UPI, Card &amp; COD supported
            </span>
          </div>
        </div>

        {/* Right Spotlight Card */}
        <div className="lg:col-span-5">
          {spotlightProduct ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between pb-3">
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                  Featured Pick
                </span>
                <span className="text-xs font-medium text-slate-500">{spotlightProduct.category}</span>
              </div>
              <Link to={`/products/${spotlightProduct.id}`} className="block overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={spotlightProduct.image_url}
                  alt={spotlightProduct.name}
                  className="h-48 w-full object-cover transition duration-300 hover:scale-105"
                />
              </Link>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/products/${spotlightProduct.id}`}
                    className="block truncate text-sm font-bold text-slate-900 hover:text-teal-700"
                  >
                    {spotlightProduct.name}
                  </Link>
                  <p className="text-sm font-bold text-teal-700">
                    ₹{Number(spotlightProduct.price).toLocaleString('en-IN')}
                  </p>
                </div>
                <Link
                  to={`/products/${spotlightProduct.id}`}
                  className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  View
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Loading spotlight...
            </div>
          )}
        </div>
      </section>

      {/* AI Concierge Strip */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl bg-slate-900 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-7">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Shopora AI Assistant
          </div>
          <h2 className="mt-2.5 text-xl font-bold text-white">
            Need a quick recommendation or order update?
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Try asking: &ldquo;Wireless headphones under ₹2,000&rdquo; or &ldquo;What is your return policy?&rdquo;
          </p>
        </div>
        <Link
          to="/assistant"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-400"
        >
          Open AI Assistant
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Shop by Category</h2>
          <Link to="/categories" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            View all
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon
            return (
              <Link
                key={cat.name}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${cat.badge}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">{cat.name}</h3>
                  <p className="truncate text-xs text-slate-500">{cat.description}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Catalog Preview */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Popular Products</h2>
          <Link to="/shop" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            See all ({products.length})
          </Link>
        </div>

        {loading ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <ProductSkeleton key={n} />
            ))}
          </div>
        ) : error ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            {error}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
