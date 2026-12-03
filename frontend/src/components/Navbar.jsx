import React, { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ShoppingBag, Sparkles, Menu, X, ShieldCheck, Heart } from 'lucide-react'
import { useWishlist } from '../context/WishlistContext'

export default function Navbar({ cartCount = 0 }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { wishlist } = useWishlist()

  const navLinkClass = ({ isActive }) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-700'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-sm font-bold text-white shadow-xs">
            S
          </span>
          <span>Shopora</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>Home</NavLink>
          <NavLink to="/shop" className={navLinkClass}>Shop</NavLink>
          <NavLink to="/categories" className={navLinkClass}>Categories</NavLink>
          <NavLink to="/orders" className={navLinkClass}>My Orders</NavLink>
          <NavLink to="/assistant" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-teal-600" />
              AI Assistant
            </span>
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-slate-500" />
              Admin
            </span>
          </NavLink>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            to="/wishlist"
            className="relative flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50/40 hover:text-rose-600"
            title="Wishlist"
          >
            <Heart className="h-4 w-4" />
            {wishlist.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>
          <Link
            to="/cart"
            className="relative flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-teal-300 hover:bg-teal-50/40 hover:text-teal-700"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-xs font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">Home</NavLink>
            <NavLink to="/shop" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">Shop</NavLink>
            <NavLink to="/categories" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">Categories</NavLink>
            <NavLink to="/orders" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">My Orders</NavLink>
            <NavLink to="/assistant" onClick={() => setMobileOpen(false)} className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700">AI Assistant</NavLink>
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">Admin Dashboard</NavLink>
          </div>
        </nav>
      )}
    </header>
  )
}
