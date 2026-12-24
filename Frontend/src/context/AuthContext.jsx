import { useCallback, useEffect, useMemo, useState } from 'react'
import AuthContext from './AuthContext.js'
import { apiRequest, getStoredToken, setStoredToken, setUnauthorizedHandler } from '../lib/api.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  const signOut = useCallback(() => {
    setStoredToken(null)
    setUser(null)
    setUnreadCount(0)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [signOut])

  const refreshUnreadCount = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadCount(0)
      return
    }
    try {
      const result = await apiRequest('/api/portal/notifications')
      setUnreadCount(result.unreadCount || 0)
    } catch {
      // Ignore silent badge refresh errors
    }
  }, [])

  useEffect(() => {
    if (!getStoredToken()) return

    apiRequest('/api/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        return refreshUnreadCount()
      })
      .catch(() => {
        setStoredToken(null)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [refreshUnreadCount])

  const signIn = useCallback(async (email, password) => {
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(result.token)
    setUser(result.user)
    void refreshUnreadCount()
    return result.user
  }, [refreshUnreadCount])

  const signUp = useCallback(async (name, email, password, extra = {}) => {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ name, email, password, ...extra }),
    })
    setStoredToken(result.token)
    setUser(result.user)
    setUnreadCount(0)
    return result.user
  }, [])

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      unreadCount,
      setUnreadCount,
      refreshUnreadCount,
      signIn,
      signUp,
      signOut,
      updateUser,
    }),
    [user, loading, unreadCount, refreshUnreadCount, signIn, signUp, signOut, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
