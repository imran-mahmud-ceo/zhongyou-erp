import { useState, useEffect } from 'react'
import { Plus, Search, Mail, Phone, MapPin, Building, ChevronRight, Users, CheckCircle, RefreshCw } from 'lucide-react'
import Modal from '../components/UI/Modal'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'

const EMPTY_CUSTOMER = { company_name: '', contact_person: '', phone: '', email: '', type: 'Wholesale' }

export default function CustomersPage() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  
  const [openAdd, setOpenAdd]     = useState(false)
  const [form, setForm]           = useState(EMPTY_CUSTOMER)
  const [saving, setSaving]       = useState(false)
  const [viewCustomer, setViewCustomer] = useState(null)

  const { addToast } = useToast()
  const { user } = useAuth()
  const types = ['All', 'Wholesale', 'Retail', 'Export']

  const loadCustomers = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/v1/customers')
      setCustomers(res.data.data || res.data)
    } catch (err) {
      addToast('Failed to load customers', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCustomers() }, [])

  const filtered = customers.filter(c => {
    const matchS = c.companyName?.toLowerCase().includes(search.toLowerCase()) || 
                   (c.contactPerson && c.contactPerson.toLowerCase().includes(search.toLowerCase())) ||
                   (c.mobile && c.mobile.includes(search))
    const matchT = typeFilter === 'All' || c.type === typeFilter
    return matchS && matchT
  })

  const handleSave = async () => {
    if (!form.company_name) return addToast('Company name is required', 'warning')
    setSaving(true)
    try {
      const payload = {
        companyName: form.company_name,
        contactPerson: form.contact_person,
        mobile: form.phone,
        email: form.email,
        address: form.address,
        type: form.type
      }
      await axios.post('/api/v1/customers', payload)
      addToast('Customer added successfully!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_CUSTOMER)
      loadCustomers()
    } catch (err) {
      addToast('Failed to add customer', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">{customers.length} registered clients</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={loadCustomers}><RefreshCw size={14} /></button>
          {(user?.role === 'admin' || user?.role === 'manager' || user?.role === 'sales_officer') && (
            <button className="btn btn-primary" onClick={() => setOpenAdd(true)}>
              <Plus size={15} /> Add Customer
            </button>
          )}
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ maxWidth: 360 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search by name, contact, or phone…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {types.map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={typeFilter === t ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-2">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', gridColumn: '1 / -1' }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', gridColumn: '1 / -1' }}>
             <Users size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No customers found.
          </div>
        ) : filtered.map((c, i) => (
          <div key={c.id} className="card card-hover" style={{ padding: 20, animationDelay: `${0.05 * i}s` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--blue)', fontWeight: 700, fontSize: 18 }}>
                  {c.companyName?.charAt(0) || 'C'}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{c.companyName}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{c.contactPerson || 'No Contact Person'}</div>
                </div>
              </div>
              <span className="badge badge-blue">{c.type}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Phone size={14} color="var(--text-tertiary)" /> {c.mobile || '—'}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Mail size={14} color="var(--text-tertiary)" /> {c.email || '—'}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MapPin size={14} color="var(--text-tertiary)" /> {c.address || 'Dhaka, Bangladesh'}</div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>ID: #{c.id}</span>
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ color: 'var(--blue)' }}
                onClick={() => setViewCustomer(c)}
              >
                View Details <ChevronRight size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>


      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add New Customer"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Customer'}</button>
        </>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="input-group">
            <label className="input-label">Company Name *</label>
            <input className="input" placeholder="e.g. Apex Garments Ltd." value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Contact Person</label>
            <input className="input" placeholder="e.g. Mr. Rahim" value={form.contact_person} onChange={e => setForm(p => ({ ...p, contact_person: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Phone</label>
              <input className="input" placeholder="+8801XXXXXXXXX" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input className="input" placeholder="email@company.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
          </div>
          <div className="input-group">
             <label className="input-label">Address</label>
             <input className="input" placeholder="Full Address" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Customer Type</label>
            <select className="input" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
              <option value="Wholesale">Wholesale</option>
              <option value="Retail">Retail</option>
              <option value="Export">Export</option>
            </select>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Profile" size="md">
        {viewCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>
                {viewCustomer.company_name.charAt(0)}
              </div>
              <div>
                <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginBottom: 4 }}>{viewCustomer.company_name}</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-blue">{viewCustomer.type}</span>
                  <span style={{ fontSize: 13, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}>ID #{viewCustomer.id}</span>
                </div>
              </div>
            </div>
            
            <div className="divider" />
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Contact Person</div>
                <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 500 }}>{viewCustomer.contact_person || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Location</div>
                <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 500 }}>{viewCustomer.address || 'Dhaka, Bangladesh'}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Phone</div>
                <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 500 }}>{viewCustomer.phone || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Email</div>
                <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 500 }}>{viewCustomer.email || 'N/A'}</div>
              </div>
            </div>

            <div style={{ marginTop: 10, background: 'var(--surface2)', padding: 16, borderRadius: 'var(--r-md)' }}>
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Recent Orders</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--blue)', fontWeight: 600 }}>SO-2024-081</span>
                  <span style={{ color: 'var(--text-secondary)' }}>Premium Cotton Twill (1500 yds)</span>
                  <span className="badge badge-success"><CheckCircle size={10} style={{ marginRight: 4 }}/> Delivered</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  )
}
