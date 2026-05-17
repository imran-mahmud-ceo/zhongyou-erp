import { useState, useEffect } from 'react'
import { Plus, Search, Truck, RefreshCw, Phone, MapPin } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/UI/Modal'

const EMPTY_SUPP = {
  name: '', company_name: '', email: '', mobile: '',
  main_category: 'Woven', sub_category: 'Solid Fabric'
}

const CATEGORIES = {
  'Woven': ['Yarn Dyed', 'Solid Fabric', 'Linen', 'Denim', 'Twill', 'Poplin', 'Oxford', 'Jacquard', 'Others'],
  'Knit': ['Single Jersey', 'Interlock', 'Rib', 'Fleece', 'Others'],
  'Sweater': ['12GG', '7GG', '5GG', 'Others']
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')

  const [openAdd, setOpenAdd] = useState(false)
  const [form, setForm] = useState(EMPTY_SUPP)
  const [saving, setSaving] = useState(false)

  const { addToast } = useToast()
  const { user } = useAuth()

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/v1/suppliers')
      setSuppliers(res.data.data || res.data)
    } catch {
      addToast('Failed to load suppliers', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = suppliers.filter(s => {
    const matchS = s.name?.toLowerCase().includes(search.toLowerCase()) ||
                   s.companyName?.toLowerCase().includes(search.toLowerCase())
    const matchC = catFilter === 'All' || s.category === catFilter
    return matchS && matchC
  })

  const handleSave = async () => {
    if (!form.name || !form.company_name) return addToast('Name and Company are required', 'warning')
    setSaving(true)
    try {
      const payload = {
        name: form.company_name,
        contactPerson: form.name,
        email: form.email || 'supplier@example.com',
        phone: form.mobile || 'N/A',
        country: 'China',
        fabricTypes: [form.main_category, form.sub_category]
      }
      await axios.post('/api/v1/suppliers', payload)
      addToast('Supplier added successfully!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_SUPP)
      loadData()
    } catch {
      addToast('Failed to add supplier', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Supplier Management</h1>
          <p className="page-subtitle">Textile mills, factories, and yarn suppliers</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
          {(user?.role === 'admin' || user?.role === 'manager' || user?.role === 'purchase_officer') && (
            <button className="btn btn-primary" onClick={() => setOpenAdd(true)}><Plus size={15} /> Add Supplier</button>
          )}
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search supplier or company…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['All', 'Woven', 'Knit', 'Sweater'].map(c => (
            <button key={c} onClick={() => setCatFilter(c)} className={catFilter === c ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-2">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', gridColumn: '1 / -1' }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', gridColumn: '1 / -1' }}>
            <Truck size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br />No suppliers found.
          </div>
        ) : filtered.map((s, i) => (
          <div key={s.id} className="card card-hover" style={{ padding: 22, animationDelay: `${0.05 * i}s` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--warning-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)', fontWeight: 700 }}>
                  {s.name?.charAt(0).toUpperCase() || 'S'}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{s.companyName || s.contactPerson}</div>
                </div>
              </div>
              <span className="badge badge-warning">{s.category || 'General'}</span>
            </div>

            <div className="divider" style={{ margin: '14px 0' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Country</span>
                <strong style={{ color: 'var(--text-primary)' }}>{s.country || 'China'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={14} /> Contact</span>
                <span>{s.mobile || s.phone || 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} /> Status</span>
                <span className={`badge badge-${s.status === 'ACTIVE' ? 'success' : 'neutral'}`}>{s.status || 'ACTIVE'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Supplier" size="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="input-group">
            <label className="input-label">Supplier Name *</label>
            <input className="input" placeholder="Contact Person Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Company Name *</label>
            <input className="input" placeholder="e.g. Guangzhou Textiles" value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Main Category</label>
              <select className="input" value={form.main_category} onChange={e => setForm(p => ({ ...p, main_category: e.target.value, sub_category: CATEGORIES[e.target.value][0] }))}>
                <option value="Woven">Woven</option>
                <option value="Knit">Knit</option>
                <option value="Sweater">Sweater</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Sub Category</label>
              <select className="input" value={form.sub_category} onChange={e => setForm(p => ({ ...p, sub_category: e.target.value }))}>
                {CATEGORIES[form.main_category].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input className="input" placeholder="supplier@factory.cn" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="input-group">
              <label className="input-label">Mobile</label>
              <input className="input" placeholder="+86 XXXXXXXXXX" value={form.mobile} onChange={e => setForm(p => ({ ...p, mobile: e.target.value }))} />
            </div>
          </div>
        </div>
        <div className="modal-footer" style={{ marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Add Supplier'}</button>
        </div>
      </Modal>

    </div>
  )
}
