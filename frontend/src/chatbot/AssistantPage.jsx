import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Send,
  Trash2,
  Headphones,
  Sparkles,
  History,
  Plus,
  ShoppingBag,
  Check,
  ExternalLink,
  Camera,
} from 'lucide-react'
import { api } from '../services/api'
import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'

const WELCOME_MSG =
  "Hi! Welcome to Shopora. I'm your personal shopping assistant. What are you looking for today?"

const DEFAULT_SUGGESTIONS = [
  'Compare AeroPods Pro vs SoundCore Lite',
  'Build a WFH desk setup under ₹5,000',
  'Notify me when Minimalist Leather Backpack drops below ₹2,000',
  'Recommend popular products',
]

function ChatProductMiniCard({ product }) {
  const { addToCart } = useCart()
  const [added, setAdded] = useState(false)
  const inStock = Number(product.stock ?? 0) > 0

  function handleAdd() {
    if (!inStock) return
    addToCart(product, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs transition hover:border-indigo-200 hover:shadow-sm">
      <Link
        to={`/products/${product.id}`}
        className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
            No img
          </div>
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={`/products/${product.id}`}
          className="block truncate text-xs font-semibold text-slate-900 hover:text-indigo-700"
        >
          {product.name}
        </Link>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-bold text-slate-900">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            {inStock ? 'In Stock' : 'Out'}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Link
          to={`/products/${product.id}`}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          title="View Details"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          disabled={!inStock}
          onClick={handleAdd}
          className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 ${
            added ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{added ? 'Added' : 'Add'}</span>
        </button>
      </div>
    </div>
  )
}

function formatMessageText(text) {
  return (text || '').replace(/\*\*(.*?)\*\*/g, '$1')
}

export default function AssistantPage() {
  const { items: cartItems, addToCart, removeFromCart, clearCart } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()
  const [conversationId, setConversationId] = useState(null)
  const [conversations, setConversations] = useState([])
  const [messages, setMessages] = useState([
    { id: 'welcome', role: 'assistant', content: WELCOME_MSG, products: [] },
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const { products: cachedProducts } = useProducts()
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  function runOfflineAssistant(queryText) {
    const q = queryText.toLowerCase()
    if (q.includes('return') || q.includes('refund')) {
      return {
        content: 'Offline Mode: Shopora offers a 7-day easy return & full refund policy on all unused items in original packaging.',
        products: [],
      }
    }
    if (q.includes('shipping') || q.includes('delivery')) {
      return {
        content: 'Offline Mode: Standard delivery takes 2-4 business days across India.',
        products: [],
      }
    }
    const priceMatch = q.match(/under\s*₹?\s*(\d[\d,]*)/i)
    const maxPrice = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null
    const tokens = q.replace(/under\s*₹?\s*\d[\d,]*/i, '').split(/\s+/).filter((t) => t.length > 2)
    const matched = (cachedProducts || []).filter((p) => {
      if (maxPrice !== null && Number(p.price) > maxPrice) return false
      if (tokens.length === 0) return true
      const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase()
      return tokens.some((t) => hay.includes(t))
    })
    if (q.includes('add') && matched.length > 0) {
      addToCart(matched[0], 1)
      return {
        content: `Offline Mode: Added ${matched[0].name} (₹${matched[0].price}) to your cart.`,
        products: [matched[0]],
      }
    }
    const list = matched.length > 0 ? matched.slice(0, 4) : (cachedProducts || []).slice(0, 4)
    return {
      content: list.length
        ? `Offline Mode: Here are ${list.length} matching product(s) from your cached catalog:`
        : 'Offline Mode: No cached products found yet. Connect once to load the catalog.',
      products: list,
    }
  }
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS)
  const [showHistory, setShowHistory] = useState(false)
  const bottomRef = useRef(null)
  const autoSentRef = useRef(false)

  useEffect(() => {
    api
      .getWelcome()
      .then((res) => {
        if (res.suggested_questions?.length) setSuggestions(res.suggested_questions)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    api
      .getConversations()
      .then((res) => setConversations(res.conversations || []))
      .catch(() => {})
  }, [conversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  useEffect(() => {
    const prefill = searchParams.get('q')
    if (prefill && !autoSentRef.current) {
      autoSentRef.current = true
      setSearchParams({})
      sendMessage(prefill)
    }
  }, [searchParams])

  async function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed || typing) return

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: trimmed }
    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setTyping(true)

    try {
      const res = await api.sendChat({
        message: trimmed,
        conversation_id: conversationId,
        history: historyForApi,
        cart_items: cartItems,
      })
      setConversationId(res.conversation_id)
      if (Array.isArray(res.cart_actions)) {
        for (const act of res.cart_actions) {
          if (act.action === 'add' && act.product) {
            addToCart(act.product, act.quantity || 1)
          } else if (act.action === 'remove') {
            if (act.product_id) {
              removeFromCart(act.product_id)
            } else if (act.product_name) {
              const target = act.product_name.toLowerCase()
              const match = cartItems.find((i) => i.name.toLowerCase().includes(target))
              if (match) removeFromCart(match.id)
            }
          } else if (act.action === 'clear') {
            clearCart()
          }
        }
      }
      const aiMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        products: res.products || [],
      }
      setMessages((prev) => [...prev, aiMsg])
      if (res.suggested_questions?.length) {
        setSuggestions(res.suggested_questions)
      }
    } catch (err) {
      const offlineReply = runOfflineAssistant(trimmed)
      setMessages((prev) => [
        ...prev,
        {
          id: `off-${Date.now()}`,
          role: 'assistant',
          content: offlineReply.content,
          products: offlineReply.products,
        },
      ])
    } finally {
      setTyping(false)
    }
  }

  function handleClear() {
    setConversationId(null)
    setShowHistory(false)
    setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME_MSG, products: [] }])
  }

  async function handleSelectConversation(convId) {
    setConversationId(convId)
    setShowHistory(false)
    try {
      const res = await api.getConversationMessages(convId)
      setMessages([
        { id: 'welcome', role: 'assistant', content: WELCOME_MSG, products: [] },
        ...(res.messages || []),
      ])
    } catch {
      // Ignore
    }
  }

  function handleHumanSupport() {
    sendMessage('Please escalate my request to human support.')
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-6xl flex-col px-0 sm:px-6 sm:py-5">
      <div className="flex min-w-0 flex-1 overflow-hidden border-slate-200 bg-white sm:rounded-3xl sm:border sm:shadow-sm">
        {/* Recent Chats Sidebar */}
        <aside
          className={`${
            showHistory ? 'fixed inset-0 z-50 flex bg-white' : 'hidden'
          } w-full shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 md:static md:flex md:w-68 lg:w-72`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
            <span className="text-sm font-bold text-slate-900">Recent Chats</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="text-xs font-semibold text-slate-600 md:hidden"
              >
                Close
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">
                Your recent AI shopping chats will appear here.
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectConversation(c.id)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left text-xs transition ${
                    conversationId === c.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  <p className="truncate font-medium">{c.last_message || 'Conversation'}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      conversationId === c.id ? 'text-indigo-200' : 'text-slate-400'
                    }`}
                  >
                    {c.updated_at ? new Date(c.updated_at).toLocaleDateString() : ''}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-gradient-to-b from-slate-50/70 to-white">
          {/* Animated Aurora Header */}
          <div className="relative flex items-center justify-between gap-2 overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-900 px-4 py-3.5 text-white shadow-md sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg ring-2 ring-white/20">
                <Sparkles className="h-4 w-4 animate-pulse" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-sm font-bold text-white">Shopora AI Studio</h1>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {isOnline ? 'Online' : 'Offline Mode'}
                  </span>
                </div>
                <p className="truncate text-xs text-indigo-200">
                  Compare products, build bundles, upload room photos &amp; track orders
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden"
                aria-label="Recent chats"
              >
                <History className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleHumanSupport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:px-3"
              >
                <Headphones className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Human Support</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:px-3"
                title="Clear conversation"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/40 px-4 py-5 sm:px-6">
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              const isHumanAgent = msg.role === 'human_agent'
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  {isHumanAgent && (
                    <span className="mb-1 text-[11px] font-semibold text-emerald-700">
                      {msg.sender_name || 'Human Support'}
                    </span>
                  )}
                  <div
                    className={`max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                      isUser
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : isHumanAgent
                        ? 'border border-emerald-200 bg-emerald-50 text-slate-900'
                        : 'border border-slate-200 bg-white text-slate-800 shadow-xs'
                    }`}
                  >
                    {formatMessageText(msg.content)}
                  </div>

                  {Array.isArray(msg.products) && msg.products.length > 0 && (
                    <div className="mt-2.5 grid w-full max-w-2xl grid-cols-1 gap-2.5 lg:grid-cols-2">
                      {msg.products.slice(0, 4).map((p) => (
                        <ChatProductMiniCard key={p.id} product={p} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

            {typing && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-indigo-100 bg-white px-4 py-2.5 text-xs font-medium text-indigo-600 shadow-xs">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-600" />
                  Shopora AI is thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested Questions (clean wrapping, no horizontal scrollbar) */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-4 py-2.5 sm:px-6">
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="rounded-full border border-indigo-100 bg-indigo-50/50 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-100"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Fixed Bottom Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage(input)
            }}
            className="sticky bottom-0 flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6"
          >
            <label
              title="Room / Desk Advisor: Upload a photo for product recommendations"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            >
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  e.target.value = ''
                  setMessages((prev) => [
                    ...prev,
                    { id: `u-${Date.now()}`, role: 'user', content: `Uploaded room/desk photo: ${file.name}` },
                  ])
                  setTyping(true)
                  try {
                    const res = await api.roomDeskAdvisor(file)
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: `a-${Date.now()}`,
                        role: 'assistant',
                        content: res.advice,
                        products: res.products || [],
                      },
                    ])
                  } catch {
                    setMessages((prev) => [
                      ...prev,
                      { id: `a-${Date.now()}`, role: 'assistant', content: 'Could not analyze photo right now.' },
                    ])
                  } finally {
                    setTyping(false)
                  }
                }}
              />
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products, prices, orders, or returns..."
              className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
