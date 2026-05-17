import { useState, useEffect } from 'react'
import { Plus, Search, FileText, RefreshCw, Calendar, AlertTriangle, ShieldCheck, ExternalLink, DollarSign } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/UI/Modal'

const EMPTY_LC = { supplierId: '', lcNumber: '', issuingBank: '', beneficiaryBank: '', issueDate: new Date().toISOString().split('T')[0], expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], amount: '', terms: 'Irrevocable', status: 'ACTIVE' }

function LCExpiry({ days }) {
  if (days < 0)  return <span className="badge badge-danger">Expired</span>
  if (days < 10) return <span className="badge badge-warning">{days}d left</span>
  return <span className="badge badge-success">{days}d left</span>
}

export default function LCTrackingPage() {
  const [lcs, setLcs]           = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [openAdd, setOpenAdd]   = useState(false)
  const [form, setForm]         = useState(EMPTY_LC)
  const [saving, setSaving]     = useState(false)
  const [suppliers, setSuppliers] = useState([])
  
  const { addToast } = useToast()
  const { user }     = useAuth()

  const loadLcs = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/v1/lc')
      setLcs(res.data.data || [])
      const supRes = await axios.get('/api/v1/suppliers')
      setSuppliers(supRes.data.data || [])
    } catch (err) {
      addToast('Failed to load LC data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadLcs() }, [])

  const filtered = lcs.filter(l => {
    const supplierName = l.supplier?.name || ''
    const lcNum = l.lcNumber || ''
    return supplierName.toLowerCase().includes(search.toLowerCase()) || lcNum.toLowerCase().includes(search.toLowerCase())
  })

  const expiringSoon = lcs.filter(l => l.daysRemaining >= 0 && l.daysRemaining < 10)

  const handleSave = async () => {
    if (!form.supplierId || !form.lcNumber || !form.amount) {
      return addToast('Supplier, LC Number, and Value are required.', 'warning')
    }
    setSaving(true)
    try {
      await axios.post('/api/v1/lc', form)
      addToast('New LC opened successfully!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_LC)
      loadLcs()
    } catch (err) {
      addToast('Failed to open LC', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">LC Tracking</h1>
          <p className="page-subtitle">Import payments and Letter of Credit management</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'System Administrator' || user?.role === 'Finance Officer' || user?.role === 'Employee') && (
          <button className="btn btn-primary" onClick={() => setOpenAdd(true)}>
            <Plus size={15} /> Open New LC
          </button>
        )}
      </div>

      {/* Expiry Warning */}
      {expiringSoon.length > 0 && (
        <div className="anim-fade-up delay-1" style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '16px 20px', borderRadius: 'var(--r-lg)',
          background: 'var(--warning-light)', border: '1px solid rgba(255,159,10,0.2)',
          marginBottom: 20,
        }}>
          <AlertTriangle size={18} color="var(--warning)" />
          <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>
            <strong>{expiringSoon.length} Letter(s) of Credit</strong> are expiring within 10 days. Please arrange payment/extension.
          </span>
        </div>
      )}

      {/* Filters & Actions */}
      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search supplier or LC #…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-secondary" onClick={loadLcs}><RefreshCw size={14} /></button>
      </div>

      {/* LC Cards Grid */}
      <div className="grid-responsive anim-fade-up delay-2">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', gridColumn: '1 / -1' }}>Loading LC data...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', gridColumn: '1 / -1' }}>
            <FileText size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No active LCs found.
          </div>
        ) : filtered.map((l, i) => (
          <div key={l.id} className="card card-hover" style={{ padding: 22, animationDelay: `${0.05 * i}s` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700 }}>
                  {(l.supplier?.name || 'S').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{l.supplier?.name || 'Unknown Supplier'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>China Imports</div>
                </div>
              </div>
              <span className={`badge ${l.status === 'ACTIVE' ? 'badge-blue' : 'badge-success'}`}>{l.status}</span>
            </div>

            <div className="divider" style={{ margin: '14px 0' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>LC Number</span>
                <span style={{ color: 'var(--blue)', fontWeight: 700, fontFamily: 'monospace' }}>{l.lcNumber}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Total Value</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>${Number(l.amount || 0).toLocaleString()} USD</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Opening Bank</span>
                <span style={{ color: 'var(--text-secondary)' }}>{l.issuingBank || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Expiry Date</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: 'var(--text-primary)' }}>{l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : 'N/A'}</span>
                  <LCExpiry days={l.daysRemaining} />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', marginTop: 18, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Calendar size={12} /> Opened: {l.issueDate ? new Date(l.issueDate).toLocaleDateString() : 'N/A'}
               </div>
               <button className="btn btn-ghost btn-sm" style={{ color: 'var(--blue)' }} onClick={() => addToast('Viewing original LC document...', 'info')}>
                 View PDF <ExternalLink size={12} style={{ marginLeft: 4 }} />
               </button>
            </div>
          </div>
        ))}
      </div>

      {/* Open LC Modal */}
      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Open New Letter of Credit (LC)" size="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="input-group">
            <label className="input-label">Supplier *</label>
            <select className="input" value={form.supplierId} onChange={e => setForm(p => ({ ...p, supplierId: e.target.value }))}>
              <option value="">-- Select Supplier --</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label className="input-label">LC Number *</label>
              <input className="input" placeholder="LC-2024-XXXXX" value={form.lcNumber} onChange={e => setForm(p => ({ ...p, lcNumber: e.target.value }))} />
            </div>
            <div className="input-group">
              <label className="input-label">LC Value (USD) *</label>
              <div style={{ position: 'relative' }}>
                <DollarSign size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                <input className="input" type="number" placeholder="0.00" style={{ paddingLeft: 32 }} value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="input-group">
            <label className="input-label">Opening Bank *</label>
            <input className="input" placeholder="e.g. City Bank / HSBC" value={form.issuingBank} onChange={e => setForm(p => ({ ...p, issuingBank: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label className="input-label">Issue Date</label>
              <input className="input" type="date" value={form.issueDate} onChange={e => {
                const newIssueDate = new Date(e.target.value);
                const newExpiry = new Date(newIssueDate.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                setForm(p => ({ ...p, issueDate: e.target.value, expiryDate: newExpiry }))
              }} />
            </div>
            <div className="input-group">
              <label className="input-label">Expiry Date (Standard 90-Days)</label>
              <input className="input" type="date" value={form.expiryDate} onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))} />
            </div>
          </div>
          <div style={{ marginTop: 10, padding: 16, background: 'var(--surface2)', borderRadius: 12, display: 'flex', gap: 10, alignItems: 'center' }}>
            <ShieldCheck size={20} color="var(--success)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Based on international trade standards, the expiry date is pre-populated to 90 days from the Issue Date, but can be manually modified.</span>
          </div>
          <div className="modal-footer" style={{ marginTop: 10 }}>
             <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
             <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Opening LC...' : 'Open LC'}</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
