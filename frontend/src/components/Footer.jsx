import React from 'react'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          <span className="font-semibold text-slate-900">Shopora AI</span>
          <span>—</span>
          <span>© 2026 Udhayan. All rights reserved.</span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/shop" className="hover:text-neutral-900">Shop</Link>
          <Link to="/categories" className="hover:text-neutral-900">Categories</Link>
          <Link to="/assistant" className="hover:text-neutral-900">AI Assistant</Link>
          <Link to="/orders" className="hover:text-neutral-900">Orders</Link>
        </div>
      </div>
    </footer>
  )
}
