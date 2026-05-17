import { useState, useEffect } from 'react'
import { Plus, Search, Shield, Trash2, Mail, Phone, RefreshCw } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/UI/Modal'

const ROLES = ['admin', 'manager', 'sales_officer', 'purchase_officer', 'accountant', 'super_admin']

export default function UsersPage() {
  const [usersList, setUsersList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [openAdd, setOpenAdd] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', role: 'sales_officer', full_name: '' })
  const [saving, setSaving] = useState(false)

  const { addToast } = useToast()

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/v1/users')
      setUsersList(res.data.data || res.data)
    } catch {
      addToast('Failed to load users', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = usersList.filter(u => 
    (u.email && u.email.toLowerCase().includes(search.toLowerCase())) || 
    (u.name && u.name.toLowerCase().includes(search.toLowerCase())) ||
    (u.role && u.role.toLowerCase().includes(search.toLowerCase()))
  )

  const handleAdd = async () => {
    if (!form.email || !form.password || !form.full_name) {
      return addToast('Email, password, and full name required', 'warning')
    }
    setSaving(true)
    try {
      const payload = {
        name: form.full_name,
        email: form.email,
        password: form.password,
        role: form.role
      }
      await axios.post('/api/v1/users', payload)
      addToast('User created successfully!', 'success')
      setOpenAdd(false)
      setForm({ email: '', password: '', role: 'sales_officer', full_name: '' })
      loadData()
    } catch {
      addToast('Failed to create user', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Manage system access and roles</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
          <button className="btn btn-primary" onClick={() => setOpenAdd(true)}>
            <Plus size={15} /> Add User
          </button>
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search users or roles…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card anim-fade-up delay-2" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User / Name</th>
                <th>Role & Access</th>
                <th>Email</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 56, color: 'var(--text-tertiary)' }}>
                  <Shield size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No users found.
                </td></tr>
              ) : filtered.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                        {(u.name || u.email || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.name || 'User'}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-neutral">{u.role}</span></td>
                  <td><span style={{ color: 'var(--text-secondary)' }}>{u.email || '—'}</span></td>
                  <td>
                    {u.status === 'ACTIVE' ? <span className="badge badge-success">Active</span> : <span className="badge badge-danger">Inactive</span>}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => addToast('Delete is restricted', 'info')}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Create New User" size="sm">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="input-group">
            <label className="input-label">Full Name *</label>
            <input className="input" placeholder="e.g. John Doe" value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Email *</label>
            <input className="input" type="email" placeholder="e.g. johndoe@zhongyou.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Temporary Password *</label>
            <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Role / Access Level *</label>
            <select className="input" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
              {['admin', 'manager', 'sales_officer', 'purchase_officer', 'accountant', 'customer'].map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="modal-footer" style={{ marginTop: 12 }}>
            <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAdd} disabled={saving}>{saving ? 'Creating...' : 'Create User'}</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
