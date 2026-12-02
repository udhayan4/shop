import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, LifeBuoy } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

export default function ProfilePage() {
  const { user, profile, logout, updateUserName, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(profile?.name || '')
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const [tickets, setTickets] = useState([])
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '' })
  const [ticketMsg, setTicketMsg] = useState('')

  useEffect(() => {
    setName(profile?.name || '')
  }, [profile])

  useEffect(() => {
    if (!user) return
    api.getMyTickets().then((res) => setTickets(res.tickets || [])).catch(() => {})
  }, [user])

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-semibold text-neutral-900">Sign in to view your profile</h1>
        <Link to="/login" className="mt-5 inline-block rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white">
          Sign in
        </Link>
      </div>
    )
  }

  async function handleSaveName(e) {
    e.preventDefault()
    setSaving(true)
    setSavedMsg('')
    try {
      await updateUserName(name)
      setSavedMsg('Profile updated.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateTicket(e) {
    e.preventDefault()
    setTicketMsg('')
    const res = await api.createSupportTicket(ticketForm)
    setTickets((prev) => [res.ticket, ...prev])
    setTicketForm({ subject: '', description: '' })
    setTicketMsg(`Support ticket ${res.ticket.ticket_id} created.`)
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">{profile?.name || 'Customer Profile'}</h1>
          <p className="text-sm text-neutral-500">{profile?.email || user.email}</p>
          <span className="mt-2 inline-block rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-xs font-medium capitalize text-neutral-700">
            Role: {profile?.role || 'customer'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/admin" className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50">
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveName} className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-neutral-900">Account Details</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-neutral-900 px-5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            {saving ? 'Saving...' : 'Save Name'}
          </button>
        </div>
        {savedMsg && <p className="mt-2 text-xs text-neutral-600">{savedMsg}</p>}
      </form>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <LifeBuoy className="h-5 w-5 text-neutral-700" />
          <h2 className="text-base font-semibold text-neutral-900">Support Requests</h2>
        </div>

        <form onSubmit={handleCreateTicket} className="mt-4 space-y-3">
          <input
            type="text"
            required
            placeholder="Subject (e.g. Return request for order)"
            value={ticketForm.subject}
            onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
            className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
          <textarea
            rows={3}
            required
            placeholder="Describe how we can help..."
            value={ticketForm.description}
            onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
            className="w-full rounded-xl border border-neutral-200 p-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Submit Support Ticket
          </button>
          {ticketMsg && <p className="text-xs text-neutral-600">{ticketMsg}</p>}
        </form>

        {tickets.length > 0 && (
          <div className="mt-6 space-y-3 border-t border-neutral-100 pt-4">
            {tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-neutral-200 p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-neutral-900">{t.subject}</span>
                  <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-xs capitalize text-neutral-700">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-600">{t.description}</p>
                {t.admin_reply && (
                  <p className="mt-2 rounded-lg bg-neutral-50 p-2 text-xs text-neutral-800">
                    <strong>Support Reply:</strong> {t.admin_reply}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
