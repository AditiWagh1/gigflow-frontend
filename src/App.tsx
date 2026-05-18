import { useState, useEffect, useCallback } from 'react'
import { useAuth } from './hooks/useAuth'
import { useDebounce } from './hooks/useDebounce'
import { leadsApi } from './api'
import type { Lead, LeadFormData, LeadFilters, Stats } from './types'

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUSES = ['New', 'Contacted', 'Qualified', 'Lost'] as const
const SOURCES = ['Website', 'Instagram', 'Referral'] as const

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  New:       { bg: '#E6F1FB', text: '#0C447C', border: '#378ADD' },
  Contacted: { bg: '#FAEEDA', text: '#633806', border: '#EF9F27' },
  Qualified: { bg: '#EAF3DE', text: '#27500A', border: '#639922' },
  Lost:      { bg: '#FCEBEB', text: '#791F1F', border: '#E24B4A' },
}
const SOURCE_ICONS: Record<string, string> = { Website: '🌐', Instagram: '📸', Referral: '🤝' }

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  card:       { background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-secondary)', borderRadius: 12, padding: '20px 24px' } as React.CSSProperties,
  statCard:   { background: 'var(--color-background-secondary)', borderRadius: 10, padding: '16px 20px', flex: 1 } as React.CSSProperties,
  btn:        { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: '0.5px solid var(--color-border-secondary)', background: 'transparent', color: 'var(--color-text-primary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' } as React.CSSProperties,
  btnPrimary: { background: '#185FA5', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 500, cursor: 'pointer' } as React.CSSProperties,
  btnDanger:  { background: '#A32D2D', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' } as React.CSSProperties,
  input:      { width: '100%', padding: '8px 12px', borderRadius: 8, border: '0.5px solid var(--color-border-secondary)', background: 'var(--color-background-primary)', color: 'var(--color-text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' } as React.CSSProperties,
  select:     { padding: '8px 12px', borderRadius: 8, border: '0.5px solid var(--color-border-secondary)', background: 'var(--color-background-primary)', color: 'var(--color-text-primary)', fontSize: 13, cursor: 'pointer' } as React.CSSProperties,
  modal:      { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 } as React.CSSProperties,
  modalBox:   { background: 'var(--color-background-primary)', borderRadius: 14, padding: 28, width: 480, maxWidth: '90vw', boxSizing: 'border-box' } as React.CSSProperties,
}

const badge = (status: string): React.CSSProperties => ({
  display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 500,
  background: STATUS_COLORS[status]?.bg || '#f0f0f0',
  color: STATUS_COLORS[status]?.text || '#333',
  border: `0.5px solid ${STATUS_COLORS[status]?.border || '#ccc'}`,
})

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, background: type === 'success' ? '#27500A' : '#791F1F', color: '#fff', padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 500, zIndex: 2000 }}>
      {msg}
    </div>
  )
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }: { onAuth: ReturnType<typeof useAuth> }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    setError(''); setLoading(true)
    try {
      if (mode === 'login') await onAuth.login(form.email, form.password)
      else { if (!form.name.trim()) throw new Error('Name required'); await onAuth.register(form.name, form.email, form.password) }
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'An error occurred') }
    finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ ...S.card, width: 400, maxWidth: '90vw' }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px', marginBottom: 4 }}>⚡ GigFlow</div>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>Smart Leads Dashboard</div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {(['login', 'register'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)} style={{ ...S.btn, background: mode === m ? '#E6F1FB' : 'transparent', color: mode === m ? '#185FA5' : 'var(--color-text-secondary)', flex: 1, justifyContent: 'center' }}>
              {m === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>
        {mode === 'register' && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Full Name</label>
            <input style={S.input} placeholder="Your Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Email</label>
          <input style={S.input} type="email" placeholder="you@company.io" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Password</label>
          <input style={S.input} type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handle()} />
        </div>
        {error && <div style={{ padding: '8px 12px', background: '#FCEBEB', color: '#791F1F', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}
        <button style={{ ...S.btnPrimary, width: '100%', justifyContent: 'center', padding: '11px', opacity: loading ? 0.7 : 1 } as React.CSSProperties} onClick={handle} disabled={loading}>
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </div>
    </div>
  )
}

// ─── Lead Form Modal ──────────────────────────────────────────────────────────
function LeadModal({ lead, onSave, onClose }: { lead?: Lead; onSave: (data: LeadFormData) => Promise<void>; onClose: () => void }) {
  const [form, setForm] = useState<LeadFormData>({ name: lead?.name || '', email: lead?.email || '', status: lead?.status || 'New', source: lead?.source || 'Website', notes: lead?.notes || '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name required'
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Valid email required'
    return e
  }

  const handle = async () => {
    const e = validate(); setErrors(e)
    if (Object.keys(e).length) return
    setLoading(true)
    try { await onSave(form); onClose() }
    catch (err: unknown) { setErrors({ submit: err instanceof Error ? err.message : 'Failed to save' }) }
    finally { setLoading(false) }
  }

  return (
    <div style={S.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={S.modalBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{lead ? 'Edit Lead' : 'Add New Lead'}</h3>
          <button onClick={onClose} style={{ ...S.btn, padding: '4px 8px' }}>✕</button>
        </div>
        {[{ label: 'Full Name', field: 'name' as const, type: 'text', placeholder: 'Rahul Sharma' }, { label: 'Email', field: 'email' as const, type: 'email', placeholder: 'rahul@company.io' }].map(({ label, field, type, placeholder }) => (
          <div key={field} style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>{label}</label>
            <input style={{ ...S.input, borderColor: errors[field] ? '#E24B4A' : undefined }} type={type} placeholder={placeholder} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
            {errors[field] && <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 4 }}>{errors[field]}</div>}
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Status</label>
            <select style={{ ...S.select, width: '100%' }} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as LeadFormData['status'] }))}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Source</label>
            <select style={{ ...S.select, width: '100%' }} value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value as LeadFormData['source'] }))}>
              {SOURCES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Notes (optional)</label>
          <textarea style={{ ...S.input, resize: 'vertical', minHeight: 72 } as React.CSSProperties} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any additional notes..." />
        </div>
        {errors.submit && <div style={{ padding: '8px 12px', background: '#FCEBEB', color: '#791F1F', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>{errors.submit}</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button style={S.btn} onClick={onClose}>Cancel</button>
          <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 } as React.CSSProperties} onClick={handle} disabled={loading}>{loading ? 'Saving...' : lead ? 'Update Lead' : 'Create Lead'}</button>
        </div>
      </div>
    </div>
  )
}

// ─── Lead Detail Modal ────────────────────────────────────────────────────────
function LeadDetail({ lead, onClose, onEdit }: { lead: Lead; onClose: () => void; onEdit: (l: Lead) => void }) {
  const createdByName = typeof lead.createdBy === 'object' ? lead.createdBy.name : 'Unknown'
  return (
    <div style={S.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...S.modalBox, width: 420 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Lead Details</h3>
          <button onClick={onClose} style={{ ...S.btn, padding: '4px 8px' }}>✕</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, paddingBottom: 20, borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, color: '#185FA5' }}>
            {lead.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{lead.name}</div>
            <div style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>{lead.email}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
          {[
            ['Status', <span style={badge(lead.status)}>{lead.status}</span>],
            ['Source', `${SOURCE_ICONS[lead.source]} ${lead.source}`],
            ['Created', new Date(lead.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })],
            ['Added by', createdByName],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 4 }}>{k}</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{v}</div>
            </div>
          ))}
        </div>
        {lead.notes && <div style={{ padding: '12px 14px', background: 'var(--color-background-secondary)', borderRadius: 8, fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 16 }}>{lead.notes}</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button style={S.btn} onClick={onClose}>Close</button>
          <button style={S.btnPrimary} onClick={() => { onClose(); onEdit(lead) }}>Edit Lead</button>
        </div>
      </div>
    </div>
  )
}

// ─── Stats Panel ──────────────────────────────────────────────────────────────
function StatsPanel({ stats }: { stats: Stats | null }) {
  if (!stats) return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
      {Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ ...S.statCard, height: 72, opacity: 0.4 }} />)}
    </div>
  )
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 12 }}>
        <div style={S.statCard}>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 6 }}>Total Leads</div>
          <div style={{ fontSize: 26, fontWeight: 700 }}>{stats.total}</div>
        </div>
        {STATUSES.map(s => (
          <div key={s} style={{ ...S.statCard, borderLeft: `3px solid ${STATUS_COLORS[s].border}` }}>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 6 }}>{s}</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{stats.byStatus[s] || 0}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        {SOURCES.map(s => (
          <div key={s} style={S.statCard}>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 6 }}>{SOURCE_ICONS[s]} {s}</div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>{stats.bySource[s] || 0} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-text-tertiary)' }}>leads</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Leads Table ──────────────────────────────────────────────────────────────
function LeadsTable({ leads, onView, onEdit, onDelete, userRole, loading }: {
  leads: Lead[]; onView: (l: Lead) => void; onEdit: (l: Lead) => void
  onDelete: (id: string) => void; userRole: string; loading: boolean
}) {
  if (loading) return <div style={{ ...S.card, textAlign: 'center', padding: 48, color: 'var(--color-text-secondary)' }}>Loading leads...</div>
  if (!leads.length) return (
    <div style={{ ...S.card, textAlign: 'center', padding: 48 }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
      <div style={{ color: 'var(--color-text-secondary)' }}>No leads found. Try adjusting your filters.</div>
    </div>
  )
  return (
    <div style={{ ...S.card, padding: 0, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
            {['Lead', 'Status', 'Source', 'Added', 'Actions'].map(h => (
              <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, i) => (
            <tr key={lead._id} style={{ borderBottom: i < leads.length - 1 ? '0.5px solid var(--color-border-tertiary)' : 'none' }}>
              <td style={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#185FA5', flexShrink: 0 }}>
                    {lead.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                  </div>
                  <div>
                    <div style={{ fontWeight: 500 }}>{lead.name}</div>
                    <div style={{ color: 'var(--color-text-tertiary)', fontSize: 12 }}>{lead.email}</div>
                  </div>
                </div>
              </td>
              <td style={{ padding: '12px 16px' }}><span style={badge(lead.status)}>{lead.status}</span></td>
              <td style={{ padding: '12px 16px', color: 'var(--color-text-secondary)' }}>{SOURCE_ICONS[lead.source]} {lead.source}</td>
              <td style={{ padding: '12px 16px', color: 'var(--color-text-tertiary)' }}>{new Date(lead.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
              <td style={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button style={{ ...S.btn, padding: '5px 10px', fontSize: 12 }} onClick={() => onView(lead)}>View</button>
                  <button style={{ ...S.btn, padding: '5px 10px', fontSize: 12 }} onClick={() => onEdit(lead)}>Edit</button>
                  {userRole === 'admin' && <button style={{ ...S.btnDanger, padding: '5px 10px', fontSize: 12 }} onClick={() => onDelete(lead._id)}>Del</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────
function Pagination({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
    if (totalPages <= 5) return i + 1
    if (page <= 3) return i + 1
    if (page >= totalPages - 2) return totalPages - 4 + i
    return page - 2 + i
  })
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
      <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, total)} of {total} leads
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button style={S.btn} onClick={() => onPage(page - 1)} disabled={page === 1}>←</button>
        {pages.map(p => (
          <button key={p} style={{ ...S.btn, background: p === page ? '#E6F1FB' : 'transparent', color: p === page ? '#185FA5' : 'var(--color-text-primary)', fontWeight: p === page ? 600 : 400 }} onClick={() => onPage(p)}>{p}</button>
        ))}
        <button style={S.btn} onClick={() => onPage(page + 1)} disabled={page === totalPages}>→</button>
      </div>
    </div>
  )
}

// ─── Leads Page ───────────────────────────────────────────────────────────────
function LeadsPage({ userRole }: { userRole: string }) {
  const [leads, setLeads] = useState<Lead[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState<Omit<LeadFilters, 'page'>>({ search: '', status: '', source: '', sort: 'latest' })
  const [modal, setModal] = useState<'form' | null>(null)
  const [editLead, setEditLead] = useState<Lead | undefined>()
  const [viewLead, setViewLead] = useState<Lead | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const debouncedSearch = useDebounce(filters.search, 400)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [leadsRes, statsRes] = await Promise.all([
        leadsApi.getAll({ page, search: debouncedSearch, status: filters.status, source: filters.source, sort: filters.sort }),
        leadsApi.getStats(),
      ])
      setLeads(leadsRes.data)
      setTotalPages(leadsRes.pagination.totalPages)
      setTotal(leadsRes.pagination.total)
      setStats(statsRes)
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load leads', 'error')
    } finally { setLoading(false) }
  }, [page, debouncedSearch, filters.status, filters.source, filters.sort])

  useEffect(() => { setPage(1) }, [debouncedSearch, filters.status, filters.source, filters.sort])
  useEffect(() => { fetchData() }, [fetchData])

  const handleSave = async (form: LeadFormData) => {
    if (editLead) { await leadsApi.update(editLead._id, form); showToast('Lead updated!') }
    else { await leadsApi.create(form); showToast('Lead created!') }
    await fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this lead?')) return
    try { await leadsApi.delete(id); showToast('Lead deleted'); await fetchData() }
    catch (err: unknown) { showToast(err instanceof Error ? err.message : 'Failed to delete', 'error') }
  }

  const handleExport = async () => {
    try { await leadsApi.exportCSV({ search: debouncedSearch, status: filters.status, source: filters.source }); showToast('CSV exported!') }
    catch { showToast('Export failed', 'error') }
  }

  const pill = (label: string, active: boolean, onClick: () => void) => (
    <button onClick={onClick} style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: active ? 600 : 400, border: `0.5px solid ${active ? '#185FA5' : 'var(--color-border-secondary)'}`, background: active ? '#E6F1FB' : 'var(--color-background-secondary)', color: active ? '#185FA5' : 'var(--color-text-secondary)', cursor: 'pointer', userSelect: 'none' } as React.CSSProperties}>{label}</button>
  )

  return (
    <div>
      <StatsPanel stats={stats} />
      <div style={{ ...S.card, marginBottom: 16, padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' as const }}>
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-tertiary)' }}>🔍</span>
            <input style={{ ...S.input, paddingLeft: 30 }} placeholder="Search by name or email…" value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          </div>
          <select style={S.select} value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value as 'latest' | 'oldest' }))}>
            <option value="latest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
          <button style={S.btn} onClick={handleExport}>⬇ Export CSV</button>
          <button style={S.btnPrimary} onClick={() => { setEditLead(undefined); setModal('form') }}>+ Add Lead</button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' as const, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>Status:</span>
          {pill('All', !filters.status, () => setFilters(f => ({ ...f, status: '' })))}
          {STATUSES.map(s => pill(s, filters.status === s, () => setFilters(f => ({ ...f, status: f.status === s ? '' : s }))))}
          <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)', marginLeft: 8 }}>Source:</span>
          {SOURCES.map(s => pill(`${SOURCE_ICONS[s]} ${s}`, filters.source === s, () => setFilters(f => ({ ...f, source: f.source === s ? '' : s }))))}
        </div>
      </div>

      <LeadsTable leads={leads} onView={setViewLead} onEdit={l => { setEditLead(l); setModal('form') }} onDelete={handleDelete} userRole={userRole} loading={loading} />
      <Pagination page={page} totalPages={totalPages} total={total} onPage={setPage} />

      {modal === 'form' && <LeadModal lead={editLead} onSave={handleSave} onClose={() => { setModal(null); setEditLead(undefined) }} />}
      {viewLead && <LeadDetail lead={viewLead} onClose={() => setViewLead(null)} onEdit={l => { setViewLead(null); setEditLead(l); setModal('form') }} />}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  )
}

// ─── Analytics Page ───────────────────────────────────────────────────────────
function AnalyticsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  useEffect(() => { leadsApi.getStats().then(setStats).catch(console.error) }, [])
  if (!stats) return <div style={{ color: 'var(--color-text-secondary)' }}>Loading analytics...</div>

  const maxStatus = Math.max(...Object.values(stats.byStatus), 1)
  const maxSource = Math.max(...Object.values(stats.bySource), 1)
  const conversionRate = stats.total ? Math.round((stats.byStatus['Qualified'] || 0) / stats.total * 100) : 0
  const lostRate = stats.total ? Math.round((stats.byStatus['Lost'] || 0) / stats.total * 100) : 0

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
      <div style={S.card}>
        <div style={{ fontWeight: 600, marginBottom: 20, fontSize: 14 }}>Lead Status Breakdown</div>
        {STATUSES.map(s => (
          <div key={s} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>{s}</span>
              <span style={{ fontWeight: 600 }}>{stats.byStatus[s] || 0}</span>
            </div>
            <div style={{ height: 8, borderRadius: 4, background: 'var(--color-background-secondary)', overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 4, width: `${((stats.byStatus[s] || 0) / maxStatus) * 100}%`, background: STATUS_COLORS[s].border, transition: 'width 0.6s ease' }} />
            </div>
          </div>
        ))}
      </div>
      <div style={S.card}>
        <div style={{ fontWeight: 600, marginBottom: 20, fontSize: 14 }}>Leads by Source</div>
        {SOURCES.map(s => (
          <div key={s} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>{SOURCE_ICONS[s]} {s}</span>
              <span style={{ fontWeight: 600 }}>{stats.bySource[s] || 0}</span>
            </div>
            <div style={{ height: 8, borderRadius: 4, background: 'var(--color-background-secondary)', overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 4, width: `${((stats.bySource[s] || 0) / maxSource) * 100}%`, background: '#378ADD', transition: 'width 0.6s ease' }} />
            </div>
          </div>
        ))}
      </div>
      <div style={S.card}>
        <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Key Metrics</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {([['Total Leads', stats.total, '#185FA5'], ['Qualified', stats.byStatus['Qualified'] || 0, '#3B6D11'], ['Conversion Rate', `${conversionRate}%`, '#3B6D11'], ['Lost Rate', `${lostRate}%`, '#A32D2D']] as const).map(([label, val, color]) => (
            <div key={label} style={S.statCard}>
              <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color }}>{val}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={S.card}>
        <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Pipeline Health</div>
        <div style={{ display: 'flex', height: 120, gap: 8, alignItems: 'flex-end' }}>
          {STATUSES.map(s => {
            const pct = stats.total ? Math.round(((stats.byStatus[s] || 0) / stats.total) * 100) : 0
            return (
              <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: STATUS_COLORS[s].text }}>{pct}%</div>
                <div style={{ width: '100%', height: `${Math.max(pct, 4)}%`, background: STATUS_COLORS[s].bg, border: `1px solid ${STATUS_COLORS[s].border}`, borderRadius: '4px 4px 0 0', minHeight: 4 }} />
                <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', textAlign: 'center' }}>{s}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Settings Page ────────────────────────────────────────────────────────────
function SettingsPage({ user }: { user: { name: string; email: string; role: string } }) {
  return (
    <div style={{ maxWidth: 600 }}>
      <div style={{ ...S.card, marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 16 }}>Account</div>
        {[['Name', user.name], ['Email', user.email], ['Role', user.role.charAt(0).toUpperCase() + user.role.slice(1)]].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '0.5px solid var(--color-border-tertiary)', fontSize: 14 }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{k}</span>
            <span style={{ fontWeight: 500 }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={S.card}>
        <div style={{ fontWeight: 600, marginBottom: 16 }}>Permissions</div>
        {[['View Leads', true], ['Create Leads', true], ['Edit Leads', true], ['Delete Leads', user.role === 'admin'], ['Export CSV', true], ['Manage Users', user.role === 'admin']].map(([label, allowed]) => (
          <div key={String(label)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '0.5px solid var(--color-border-tertiary)', fontSize: 14 }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
            <span style={{ fontSize: 12, fontWeight: 500, color: allowed ? '#27500A' : '#791F1F', background: allowed ? '#EAF3DE' : '#FCEBEB', padding: '3px 10px', borderRadius: 20 }}>{allowed ? '✓ Allowed' : '✕ Restricted'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const auth = useAuth()
  const [tab, setTab] = useState('leads')

  if (!auth.isAuthenticated) return <AuthScreen onAuth={auth} />

  const navItems = [
    { id: 'leads', icon: '👥', label: 'All Leads' },
    { id: 'analytics', icon: '📊', label: 'Analytics' },
    { id: 'settings', icon: '⚙️', label: 'Settings' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      {/* Sidebar */}
      <nav style={{ width: 220, minHeight: '100vh', background: 'var(--color-background-primary)', borderRight: '0.5px solid var(--color-border-secondary)', display: 'flex', flexDirection: 'column', padding: '0 0 24px' }}>
        <div style={{ padding: '20px 20px 16px', borderBottom: '0.5px solid var(--color-border-tertiary)', marginBottom: 8 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.5px' }}>⚡ GigFlow</div>
          <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginTop: 2 }}>Lead Management</div>
        </div>
        {navItems.map(item => (
          <div key={item.id} onClick={() => setTab(item.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 20px', fontSize: 14, fontWeight: tab === item.id ? 500 : 400, color: tab === item.id ? '#185FA5' : 'var(--color-text-secondary)', background: tab === item.id ? '#E6F1FB' : 'transparent', borderLeft: tab === item.id ? '3px solid #185FA5' : '3px solid transparent', cursor: 'pointer', userSelect: 'none' } as React.CSSProperties}>
            <span>{item.icon}</span> {item.label}
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--color-border-tertiary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#185FA5' }}>
              {auth.user!.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{auth.user!.name}</div>
              <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', textTransform: 'capitalize' }}>{auth.user!.role}</div>
            </div>
          </div>
          <button style={{ ...S.btn, width: '100%', justifyContent: 'center', fontSize: 12 } as React.CSSProperties} onClick={auth.logout}>Sign Out</button>
        </div>
      </nav>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header style={{ background: 'var(--color-background-primary)', borderBottom: '0.5px solid var(--color-border-secondary)', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{tab === 'leads' ? 'All Leads' : tab === 'analytics' ? 'Analytics' : 'Settings'}</div>
            <div style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>Manage and track your pipeline</div>
          </div>
          <span style={{ fontSize: 12, fontWeight: 500, background: auth.user!.role === 'admin' ? '#E6F1FB' : '#EAF3DE', color: auth.user!.role === 'admin' ? '#0C447C' : '#27500A', padding: '3px 10px', borderRadius: 20 }}>
            {auth.user!.role}
          </span>
        </header>
        <div style={{ padding: 24, flex: 1, background: 'var(--color-background-tertiary)' }}>
          {tab === 'leads' && <LeadsPage userRole={auth.user!.role} />}
          {tab === 'analytics' && <AnalyticsPage />}
          {tab === 'settings' && <SettingsPage user={auth.user!} />}
        </div>
      </div>
    </div>
  )
}
