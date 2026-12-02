import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth, isFirebaseWebConfigured } from '../firebase/config'
import { api } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseWebConfigured || !auth) {
      setLoading(false)
      return undefined
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser)
      if (fbUser) {
        try {
          const res = await api.getMe()
          setProfile(res.user)
        } catch {
          setProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
            role: 'customer',
          })
        }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => unsub()
  }, [])

  async function login(email, password) {
    if (!auth) throw new Error('Firebase Web Auth is not configured in .env.')
    const cred = await signInWithEmailAndPassword(auth, email, password)
    try {
      const res = await api.getMe()
      setProfile(res.user)
    } catch {
      // Fallback handled by listener
    }
    return cred.user
  }

  async function signup(name, email, password) {
    if (!auth) throw new Error('Firebase Web Auth is not configured in .env.')
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (name) {
      await updateProfile(cred.user, { displayName: name })
    }
    try {
      const res = await api.syncProfile(name || email.split('@')[0])
      setProfile(res.user)
    } catch {
      // Fallback handled by listener
    }
    return cred.user
  }

  async function logout() {
    if (!auth) return
    await signOut(auth)
    setUser(null)
    setProfile(null)
  }

  async function updateUserName(name) {
    if (!auth?.currentUser) return
    await updateProfile(auth.currentUser, { displayName: name })
    const res = await api.syncProfile(name)
    setProfile(res.user)
  }

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
    isFirebaseConfigured: isFirebaseWebConfigured,
    login,
    signup,
    logout,
    updateUserName,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
