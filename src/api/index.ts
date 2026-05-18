import type { LeadFormData, LeadFilters, ApiResponse, User, Lead, Stats } from '../types'

const BASE_URL = '/api'

// ─── Token helpers ────────────────────────────────────────────────────────────
export const getToken = (): string | null => localStorage.getItem('gf_token')
export const setToken = (t: string) => localStorage.setItem('gf_token', t)
export const removeToken = () => localStorage.removeItem('gf_token')
export const getStoredUser = (): User | null => {
  try { return JSON.parse(localStorage.getItem('gf_user') || 'null') } catch { return null }
}
export const setStoredUser = (u: User) => localStorage.setItem('gf_user', JSON.stringify(u))
export const removeStoredUser = () => localStorage.removeItem('gf_user')

// ─── Base fetch wrapper ───────────────────────────────────────────────────────
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  const data: ApiResponse<T> = await res.json()

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong')
  }

  return data
}

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authApi = {
  register: async (name: string, email: string, password: string) => {
    const res = await request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
    return res.data!
  },

  login: async (email: string, password: string) => {
    const res = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    return res.data!
  },

  me: async () => {
    const res = await request<User>('/auth/me')
    return res.data!
  },
}

// ─── Leads API ────────────────────────────────────────────────────────────────
export const leadsApi = {
  getAll: async (filters: Partial<LeadFilters>) => {
    const params = new URLSearchParams()
    if (filters.page) params.set('page', String(filters.page))
    if (filters.search) params.set('search', filters.search)
    if (filters.status) params.set('status', filters.status)
    if (filters.source) params.set('source', filters.source)
    if (filters.sort) params.set('sort', filters.sort)
    params.set('limit', '10')

    const res = await request<Lead[]>(`/leads?${params.toString()}`)
    return { data: res.data!, pagination: res.pagination! }
  },

  getById: async (id: string) => {
    const res = await request<Lead>(`/leads/${id}`)
    return res.data!
  },

  create: async (payload: LeadFormData) => {
    const res = await request<Lead>('/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return res.data!
  },

  update: async (id: string, payload: Partial<LeadFormData>) => {
    const res = await request<Lead>(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    return res.data!
  },

  delete: async (id: string) => {
    await request(`/leads/${id}`, { method: 'DELETE' })
  },

  getStats: async () => {
    const res = await request<Stats>('/leads/stats')
    return res.data!
  },

  exportCSV: async (filters: Partial<LeadFilters>) => {
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.status) params.set('status', filters.status)
    if (filters.source) params.set('source', filters.source)

    const token = getToken()
    const res = await fetch(`${BASE_URL}/leads/export/csv?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'gigflow_leads.csv'
    a.click()
    URL.revokeObjectURL(url)
  },
}
