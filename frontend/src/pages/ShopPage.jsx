import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Mic, MicOff, Camera } from 'lucide-react'
import { useProducts } from '../context/ProductsContext'
import { api } from '../services/api'
import ProductCard from '../components/ProductCard'

const CATEGORIES = ['All', 'Audio', 'Wearables', 'Tech', 'Accessories', 'Home']

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [maxPrice, setMaxPrice] = useState('')
  const [listening, setListening] = useState(false)
  const [imageResults, setImageResults] = useState(null)
  const [imageSearching, setImageSearching] = useState(false)
  const fileInputRef = useRef(null)
  const { products: allProducts, loading, error } = useProducts()

  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setCategory(searchParams.get('category') || 'All')
  }, [searchParams])

  // Instant 0ms client-side filtering (or image search results)
  const filteredProducts = useMemo(() => {
    const source = imageResults ?? allProducts
    const qLower = query.trim().toLowerCase()
    const catLower = category.toLowerCase()
    const maxP = maxPrice ? Number(maxPrice) : null

    return source.filter((item) => {
      if (catLower !== 'all' && (item.category || '').toLowerCase() !== catLower) return false
      if (maxP !== null && Number(item.price) > maxP) return false
      if (qLower) {
        const haystack = `${item.name} ${item.description} ${item.category}`.toLowerCase()
        if (!qLower.split(/\s+/).every((tok) => haystack.includes(tok))) return false
      }
      return true
    })
  }, [allProducts, imageResults, query, category, maxPrice])

  function handleVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice search is not supported in this browser. Please use Chrome or Edge.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ''
      setImageResults(null)
      setQuery(transcript)
    }
    recognition.start()
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setImageSearching(true)
    try {
      const res = await api.imageSearchProducts(file)
      setImageResults(res.products || [])
    } catch {
      setImageResults(null)
    } finally {
      setImageSearching(false)
      e.target.value = ''
    }
  }

  function updateCategory(cat) {
    setCategory(cat)
    const next = new URLSearchParams(searchParams)
    if (cat === 'All') next.delete('category')
    else next.set('category', cat)
    setSearchParams(next)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shop All Products</h1>
        <p className="text-sm text-slate-600">
          Instant search &amp; filtering across {allProducts.length} curated items.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => updateCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-teal-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
        >
          <option value="">Any Price</option>
          <option value="1000">Under ₹1,000</option>
          <option value="2000">Under ₹2,000</option>
          <option value="3500">Under ₹3,500</option>
          <option value="5000">Under ₹5,000</option>
        </select>

        <button
          type="button"
          onClick={handleVoiceSearch}
          title="Search by voice"
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
            listening
              ? 'border-rose-300 bg-rose-50 text-rose-600'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span className="hidden sm:inline">{listening ? 'Listening...' : 'Voice'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={imageSearching}
          title="Search by image"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <Camera className="h-4 w-4" />
          <span className="hidden sm:inline">{imageSearching ? 'Searching...' : 'Image'}</span>
        </button>
        {imageResults && (
          <button
            type="button"
            onClick={() => setImageResults(null)}
            className="h-10 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Clear Image
          </button>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="h-52 animate-pulse bg-slate-100" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          {error}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No products matched your filters. Try clearing your search or asking the AI Assistant.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
