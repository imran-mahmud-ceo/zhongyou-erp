import { useState, useEffect } from 'react'
import { Plus, Search, FileText, Download, TrendingUp, RefreshCw, Box } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/UI/Modal'

const EMPTY_PO = {
  po_number: '', supplier_id: '', fabric_description: '', fabric_quality: '', 
  gsm: '', width: '', color: '', quantity: '', supplier_price: '', delivery_date: ''
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [openAdd, setOpenAdd] = useState(false)
  const [form, setForm] = useState(EMPTY_PO)
  const [saving, setSaving] = useState(false)
  const [viewPO, setViewPO] = useState(null)

  const { addToast } = useToast()
  const { user } = useAuth()

  const loadData = async () => {
    setLoading(true)
    try {
      const [poRes, suppRes] = await Promise.all([
        axios.get('/api/v1/purchase-orders'),
        axios.get('/api/v1/suppliers')
      ])
      setOrders(poRes.data.data || poRes.data)
      setSuppliers(suppRes.data.data || suppRes.data)
    } catch (err) {
      addToast('Failed to load data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = orders.filter(o => 
    o.poNumber?.toLowerCase().includes(search.toLowerCase()) ||
    o.supplier?.name?.toLowerCase().includes(search.toLowerCase())
  )

  const handleSave = async () => {
    if (!form.supplier_id || !form.quantity) {
      return addToast('Supplier and Quantity are required.', 'warning')
    }
    setSaving(true)
    try {
      const payload = {
        supplierId: form.supplier_id,
        poDate: new Date(),
        expectedDelivery: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        paymentMethod: 'TT',
        items: [{
          fabricDesc: form.fabric_description,
          quantity: parseFloat(form.quantity),
          unitPrice: parseFloat(form.supplier_price) || 0
        }]
      }
      await axios.post('/api/v1/purchase-orders', payload)
      addToast('Purchase Order created!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_PO)
      loadData()
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create PO', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Purchase Procurement</h1>
          <p className="page-subtitle">Manage fabric buying from suppliers (Inventory Auto-Bridge Enabled)</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
           <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
           {(user?.role === 'admin' || user?.role === 'manager' || user?.role === 'purchase_officer') && (
             <button className="btn btn-primary" onClick={() => setOpenAdd(true)}>
               <Plus size={15} /> Create Purchase Order
             </button>
           )}
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search PO # or Supplier…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card anim-fade-up delay-2" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Net Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 56, color: 'var(--text-tertiary)' }}>
                  <FileText size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No purchase orders found.
                </td></tr>
              ) : filtered.map(o => (
                <tr key={o.id}>
                  <td><strong style={{ color: 'var(--blue)' }}>{o.poNumber}</strong></td>
                  <td>{o.supplier?.name || '—'}</td>
                  <td><strong style={{ color: 'var(--text-primary)' }}>${Number(o.totalAmount).toLocaleString()}</strong></td>
                  <td><span className={`badge badge-${o.status === 'RECEIVED' ? 'success' : 'warning'}`}>{o.status}</span></td>
                  <td style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>{new Date(o.poDate).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-sm btn-secondary" onClick={() => setViewPO(o)}>
                      View <TrendingUp size={12} style={{ marginLeft: 4 }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal */}
      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Create Purchase Order (Supplier Buy)" size="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="input-group">
            <label className="input-label">Supplier *</label>
            <select className="input" value={form.supplier_id} onChange={e => setForm(p => ({ ...p, supplier_id: e.target.value }))}>
              <option value="">Select Supplier...</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="input-group">
            <label className="input-label">Fabric Name / Description *</label>
            <input className="input" placeholder="e.g. Premium Silk Blend" value={form.fabric_description} onChange={e => setForm(p => ({ ...p, fabric_description: e.target.value }))} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Quantity (yards) *</label>
              <input className="input" type="number" placeholder="0" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} />
            </div>
            <div className="input-group">
              <label className="input-label">Unit Price ($/yd)</label>
              <input className="input" type="number" step="0.01" value={form.supplier_price} onChange={e => setForm(p => ({ ...p, supplier_price: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--blue-light)', color: 'var(--blue)', padding: 12, borderRadius: 'var(--r-sm)', fontSize: 12, marginTop: 8 }}>
            <Box size={16} /> Submitting this PO will create a record in the system. Stock injection happens upon status update.
          </div>
        </div>

        <div className="modal-footer" style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Submit PO'}</button>
        </div>
      </Modal>

      {/* View PO Modal */}
      <Modal open={!!viewPO} onClose={() => setViewPO(null)} title="Purchase Order Details" size="sm">
        {viewPO && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--blue)' }}>{viewPO.poNumber}</div>
              <span className={`badge badge-${viewPO.status === 'RECEIVED' ? 'success' : 'warning'}`}>{viewPO.status}</span>
            </div>
            
            <div className="divider" />
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Supplier:</span> 
                <strong style={{ color: 'var(--text-primary)' }}>{viewPO.supplier?.name || 'N/A'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Net Amount:</span> 
                <strong style={{ color: 'var(--text-primary)' }}>${Number(viewPO.totalAmount).toFixed(2)}</strong>
              </div>
            </div>

            <div style={{ background: 'var(--surface2)', padding: 16, borderRadius: 'var(--r-md)', marginTop: 8 }}>
               <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Line Items</h4>
               {viewPO.items?.map((item, idx) => (
                 <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                   <span>{item.quantity} yds @ ${item.unitPrice}</span>
                   <strong>${item.totalPrice}</strong>
                 </div>
               ))}
            </div>
            
            <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
               <Download size={15} /> Download PDF
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
