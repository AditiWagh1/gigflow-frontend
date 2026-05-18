import { useState, useCallback } from 'react'
import { authApi, setToken, removeToken, setStoredUser, removeStoredUser, getStoredUser, getToken } from '../api'
import type { User } from '../types'

export function useAuth() {
  const [user, setUser] = useState<User | null>(() => getStoredUser())

  const login = useCallback(async (email: string, password: string) => {
    const { token, user } = await authApi.login(email, password)
    setToken(token)
    setStoredUser(user)
    setUser(user)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const { token, user } = await authApi.register(name, email, password)
    setToken(token)
    setStoredUser(user)
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    removeToken()
    removeStoredUser()
    setUser(null)
  }, [])

  const isAuthenticated = !!user && !!getToken()

  return { user, login, register, logout, isAuthenticated }
}
