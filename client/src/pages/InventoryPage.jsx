import { useState, useEffect } from 'react'
import { Plus, Search, Filter, AlertTriangle, Package, CheckCircle, RefreshCw, BarChart2, Trash } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/UI/Modal'

const EMPTY_INV = { fabric_description: '', fabric_quality: '', color: '', gsm: '', width: '', total_quantity: '', buy_price: '' }

export default function InventoryPage() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [openAdd, setOpenAdd]   = useState(false)
  const [form, setForm]         = useState(EMPTY_INV)
  const [saving, setSaving]     = useState(false)
  const [pendingPOs, setPendingPOs] = useState([])

  const { addToast } = useToast()
  const { user } = useAuth()

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/v1/inventory/skus')
      setItems(res.data.data || res.data)
      if (user?.role === 'inventory_manager' || user?.role === 'admin') {
        try {
          const poRes = await axios.get('/api/v1/purchase-orders')
          const pos = poRes.data.data || poRes.data
          setPendingPOs(pos.filter(po => po.status !== 'RECEIVED' && po.status !== 'CANCELLED'))
        } catch(e) { console.error('Failed to load POs', e) }
      }
    } catch {
      addToast('Failed to load inventory', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = items.filter(i => 
    i.name?.toLowerCase().includes(search.toLowerCase()) || 
    i.category?.toLowerCase().includes(search.toLowerCase())
  )

  const handleApprovePO = async (id) => {
    try {
      await axios.patch(`/api/v1/purchase-orders/${id}/status`, { status: 'RECEIVED' })
      addToast('PO Received & Stock Updated!', 'success')
      loadData()
    } catch {
      addToast('Failed to receive PO', 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this stock item?')) return
    try {
      await axios.delete(`/api/v1/inventory/skus/${id}`)
      addToast('Stock deleted successfully!', 'success')
      loadData()
    } catch {
      addToast('Failed to delete stock', 'error')
    }
  }

  const handleSave = async () => {
    if (!form.fabric_description || !form.total_quantity) return addToast('Description and Quantity required', 'warning')
    setSaving(true)
    try {
      await axios.post('/api/v1/inventory/skus', {
        name: form.fabric_description,
        category: form.fabric_quality || 'General',
        color: form.color,
        gsm: parseFloat(form.gsm) || 0,
        width: parseFloat(form.width) || 0,
        currentStock: parseFloat(form.total_quantity),
        costPrice: parseFloat(form.buy_price) || 0,
        sellingPrice: parseFloat(form.buy_price) * 1.2 || 0,
        unit: 'yards'
      })
      addToast('Stock added successfully!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_INV)
      loadData()
    } catch {
      addToast('Failed to add stock', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Warehouse Inventory</h1>
          <p className="page-subtitle">Auto-synced from Purchase Orders</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
          {(user?.role === 'admin' || user?.role === 'inventory_manager') && (
            <button className="btn btn-primary" onClick={() => setOpenAdd(true)}><Plus size={15} /> Add SKU</button>
          )}
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search fabric name or category…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {pendingPOs.length > 0 && (
        <div className="card anim-fade-up delay-1" style={{ marginBottom: 20, borderLeft: '4px solid var(--warning)' }}>
          <h3 style={{ fontSize: 16, marginBottom: 12 }}>Pending Purchase Deliveries</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pendingPOs.map(po => (
              <div key={po.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface2)', padding: 12, borderRadius: 8 }}>
                <div>
                  <strong style={{ color: 'var(--blue)' }}>{po.poNumber}</strong>
                  <span style={{ fontSize: 13, color: 'var(--text-tertiary)', marginLeft: 12 }}>{po.items?.[0]?.fabricDesc || 'Fabric'} - {po.items?.[0]?.quantity} yds</span>
                </div>
                <button className="btn btn-sm btn-primary" onClick={() => handleApprovePO(po.id)}>Approve Receipt</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card anim-fade-up delay-2" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Fabric Details</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Cost Price</th>
                <th>Selling Price</th>
                <th>Unit</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 56, color: 'var(--text-tertiary)' }}>
                  <Package size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No inventory items found.
                </td></tr>
              ) : filtered.map(item => (
                <tr key={item.id}>
                  <td>
                    <span className="badge badge-neutral">{item.skuCode}</span>
                  </td>
                  <td>
                     <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                     <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{item.color} • {item.gsm} GSM</div>
                  </td>
                  <td>{item.category || 'N/A'}</td>
                  <td><strong style={{ color: item.currentStock < (item.minStockLevel || 100) ? 'var(--danger)' : 'var(--success)' }}>{Number(item.currentStock).toLocaleString()}</strong></td>
                  <td>${Number(item.costPrice).toFixed(2)}</td>
                  <td>${Number(item.sellingPrice || 0).toFixed(2)}</td>
                  <td>{item.unit || 'yards'}</td>
                  <td>
                    {(user?.role === 'admin' || user?.role === 'inventory_manager') && (
                      <button className="btn btn-sm btn-ghost" onClick={() => handleDelete(item.id)} style={{ color: 'var(--danger)', padding: '4px 8px' }} title="Delete SKU">
                        <Trash size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Manual Stock Override" size="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="input-group">
            <label className="input-label">Fabric Description *</label>
            <input className="input" placeholder="e.g. Cotton Spandex" value={form.fabric_description} onChange={e => setForm(p => ({...p, fabric_description: e.target.value}))} />
          </div>
          <div className="input-group">
            <label className="input-label">Quality</label>
            <input className="input" placeholder="Weave details..." value={form.fabric_quality} onChange={e => setForm(p => ({...p, fabric_quality: e.target.value}))} />
          </div>
          <div className="input-group">
            <label className="input-label">Color</label>
            <input className="input" placeholder="e.g. Navy Blue" value={form.color} onChange={e => setForm(p => ({...p, color: e.target.value}))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">GSM</label>
              <input className="input" type="number" placeholder="200" value={form.gsm} onChange={e => setForm(p => ({...p, gsm: e.target.value}))} />
            </div>
            <div className="input-group">
              <label className="input-label">Width</label>
              <input className="input" placeholder="e.g. 58/60&quot;" value={form.width} onChange={e => setForm(p => ({...p, width: e.target.value}))} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Current Stock (Yards) *</label>
              <input className="input" type="number" placeholder="0" value={form.total_quantity} onChange={e => setForm(p => ({...p, total_quantity: e.target.value}))} />
            </div>
            <div className="input-group">
              <label className="input-label">Buy Cost ($/yd)</label>
              <input className="input" type="number" step="0.01" value={form.buy_price} onChange={e => setForm(p => ({...p, buy_price: e.target.value}))} />
            </div>
          </div>
        </div>
        <div className="modal-footer" style={{ marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Add Manual Stock'}</button>
        </div>
      </Modal>

    </div>
  )
}
