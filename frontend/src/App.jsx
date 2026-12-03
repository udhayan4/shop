import React from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { CartProvider, useCart } from './context/CartContext'
import { ProductsProvider } from './context/ProductsContext'
import { WishlistProvider } from './context/WishlistContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import HomePage from './pages/HomePage'
import ShopPage from './pages/ShopPage'
import CategoriesPage from './pages/CategoriesPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import CartPage from './pages/CartPage'
import OrdersPage from './pages/OrdersPage'
import WishlistPage from './pages/WishlistPage'
import AssistantPage from './chatbot/AssistantPage'
import AdminDashboard from './dashboard/AdminDashboard'

function AppShell() {
  const { cartCount } = useCart()
  const location = useLocation()
  const isAssistant = location.pathname.startsWith('/assistant')

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar cartCount={cartCount} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/products/:productId" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />

      {!isAssistant && (
        <Link
          to="/assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-teal-600 px-4 py-3 text-xs font-semibold text-white shadow-lg transition hover:bg-teal-700"
        >
          <Sparkles className="h-4 w-4" />
          Ask Shopora AI
        </Link>
      )}
    </div>
  )
}

export default function App() {
  return (
    <ProductsProvider>
      <WishlistProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </WishlistProvider>
    </ProductsProvider>
  )
}
