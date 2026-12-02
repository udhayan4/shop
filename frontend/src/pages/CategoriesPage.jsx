import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useProducts } from '../context/ProductsContext'

const CATEGORY_INFO = [
  { name: 'Audio', description: 'Wireless headphones, earbuds, and portable speakers.' },
  { name: 'Wearables', description: 'Smartwatches and fitness trackers built for daily comfort.' },
  { name: 'Tech', description: 'Mechanical keyboards and fast wireless chargers.' },
  { name: 'Accessories', description: 'Minimalist backpacks and polarized sunglasses.' },
  { name: 'Home', description: 'Workspace desk lamps, felt mats, and insulated drinkware.' },
]

export default function CategoriesPage() {
  const { products } = useProducts()
  const counts = {}
  for (const p of products) {
    const cat = p.category || 'Other'
    counts[cat] = (counts[cat] || 0) + 1
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Categories</h1>
      <p className="mt-1 text-sm text-slate-600">
        Explore Shopora products by category.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {CATEGORY_INFO.map((cat) => (
          <Link
            key={cat.name}
            to={`/shop?category=${encodeURIComponent(cat.name)}`}
            className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900">{cat.name}</h2>
                {counts[cat.name] !== undefined && (
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                    {counts[cat.name]} items
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-slate-600">{cat.description}</p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
          </Link>
        ))}
      </div>
    </div>
  )
}
