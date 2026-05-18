export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Lost'
export type LeadSource = 'Website' | 'Instagram' | 'Referral'
export type UserRole = 'admin' | 'sales'

export interface User {
  _id: string
  name: string
  email: string
  role: UserRole
}

export interface Lead {
  _id: string
  name: string
  email: string
  status: LeadStatus
  source: LeadSource
  notes?: string
  createdBy: { _id: string; name: string; email: string } | string
  createdAt: string
  updatedAt: string
}

export interface LeadFormData {
  name: string
  email: string
  status: LeadStatus
  source: LeadSource
  notes?: string
}

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
  pagination?: Pagination
  error?: string
}

export interface Stats {
  total: number
  byStatus: Record<string, number>
  bySource: Record<string, number>
}

export interface LeadFilters {
  page: number
  search: string
  status: string
  source: string
  sort: 'latest' | 'oldest'
}

export interface AuthState {
  user: User | null
  token: string | null
}
