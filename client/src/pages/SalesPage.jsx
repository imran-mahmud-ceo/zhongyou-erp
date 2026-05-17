import { useState, useEffect } from 'react'
import { Plus, Search, FileText, CheckCircle2, TrendingUp, RefreshCw, Calculator, ShoppingBag, Package } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/UI/Modal'

const EMPTY_SALE = {
  order_number: '', inventory_id: '', customer_id: '', customer_name: '', quantity: '', selling_price: ''
}

export default function SalesPage() {
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [openAdd, setOpenAdd] = useState(false)
  const [form, setForm] = useState(EMPTY_SALE)
  const [saving, setSaving] = useState(false)
  const [viewOrder, setViewOrder] = useState(null)

  const { addToast } = useToast()
  const { user } = useAuth()

  const loadData = async () => {
    setLoading(true)
    try {
      const [ordRes, cusRes, invRes] = await Promise.all([
        axios.get('/api/v1/sales-orders'),
        axios.get('/api/v1/customers'),
        axios.get('/api/v1/inventory/skus')
      ])
      setOrders(ordRes.data.data || ordRes.data)
      setCustomers(cusRes.data.data || cusRes.data)
      setInventory((invRes.data.data || invRes.data).filter(i => i.currentStock > 0))
    } catch {
      addToast('Failed to load sales data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = orders.filter(o =>
    o.soNumber?.toLowerCase().includes(search.toLowerCase()) ||
    o.customer?.companyName?.toLowerCase().includes(search.toLowerCase())
  )

  const selectedInventory = inventory.find(i => i.id === form.inventory_id || i.id.toString() === form.inventory_id)
  const availableQty = selectedInventory ? selectedInventory.currentStock : 0
  const costPrice = selectedInventory ? selectedInventory.costPrice : 0

  const s_qty = Number(form.quantity) || 0
  const s_price = Number(form.selling_price) || 0
  const sales_amount = s_qty * s_price
  const purchase_cost = s_qty * costPrice
  const netProfit = sales_amount - purchase_cost

  const handleCustomerChange = (e) => {
    const custId = e.target.value
    const cust = customers.find(c => c.id === custId || c.id.toString() === custId)
    setForm(p => ({ ...p, customer_id: custId, customer_name: cust ? cust.companyName : '' }))
  }

  const handleSave = async () => {
    if (!form.order_number || !form.customer_id || !form.inventory_id || !form.quantity || !form.selling_price) {
      return addToast('All fields are required.', 'warning')
    }
    if (Number(form.quantity) > availableQty) {
      return addToast(`Quantity exceeds available stock (${availableQty} yds).`, 'error')
    }

    setSaving(true)
    try {
      // The backend expects specific fields. Mapping form to backend fields.
      const payload = {
        customerId: form.customer_id,
        soDate: new Date(),
        expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week default
        items: [{
          fabricSkuId: form.inventory_id,
          quantity: Number(form.quantity),
          unitPrice: Number(form.selling_price),
          discount: 0
        }]
      }
      await axios.post('/api/v1/sales-orders', payload)
      addToast('Sales Order created!', 'success')
      setOpenAdd(false)
      setForm(EMPTY_SALE)
      loadData()
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create sales order', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Sales Execution</h1>
          <p className="page-subtitle">Admin controlled sales. Deducts stock directly from Inventory.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
          <button className="btn btn-primary" onClick={() => setOpenAdd(true)}>
            <Plus size={15} /> Execute Sale
          </button>
        </div>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search Order # or Customer…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card anim-fade-up delay-2" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Qty Sold</th>
                <th>Sales Value</th>
                <th>Net Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 56, color: 'var(--text-tertiary)' }}>
                  <ShoppingBag size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br />No sales orders found.
                </td></tr>
              ) : filtered.map(o => (
                <tr key={o.id}>
                  <td><strong style={{ color: 'var(--blue)' }}>{o.soNumber}</strong></td>
                  <td>{o.customer?.companyName || '—'}</td>
                  <td>{o.items?.reduce((acc, item) => acc + item.quantity, 0).toLocaleString() || 0} yds</td>
                  <td><strong style={{ color: 'var(--text-primary)' }}>${Number(o.totalAmount).toLocaleString()}</strong></td>
                  <td><strong style={{ color: 'var(--success)' }}>${Number(o.netAmount).toLocaleString()}</strong></td>
                  <td><span className={`badge badge-${o.status === 'DELIVERED' ? 'success' : 'warning'}`}>{o.status}</span></td>
                  <td>
                    <button className="btn btn-sm btn-secondary" onClick={() => setViewOrder(o)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Execute Sale from Inventory" size="lg">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: 14, color: 'var(--text-primary)', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>Order Details</h3>
            <div className="input-group">
              <label className="input-label">Order Number *</label>
              <input className="input" placeholder="e.g. SO-2024-001" value={form.order_number} onChange={e => setForm(p => ({ ...p, order_number: e.target.value }))} />
            </div>
            <div className="input-group">
              <label className="input-label">Customer *</label>
              <select className="input" value={form.customer_id} onChange={handleCustomerChange}>
                <option value="">Select Customer...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Select Inventory Stock *</label>
              <select className="input" value={form.inventory_id} onChange={e => setForm(p => ({ ...p, inventory_id: e.target.value }))}>
                <option value="">Select available fabric...</option>
                {inventory.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Avail: {i.currentStock} yd) - Buy Cost: ${i.costPrice}/yd
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Quantity to Sell *</label>
                <input className="input" type="number" max={availableQty} placeholder="0" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} />
                {selectedInventory && <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>Max: {availableQty} yds</div>}
              </div>
              <div className="input-group">
                <label className="input-label">Selling Price ($/yd) *</label>
                <input className="input" type="number" step="0.01" placeholder="0.00" value={form.selling_price} onChange={e => setForm(p => ({ ...p, selling_price: e.target.value }))} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: 14, color: 'var(--text-primary)', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>Financials & Automation</h3>

            <div style={{ background: 'var(--blue-light)', color: 'var(--blue)', padding: 12, borderRadius: 'var(--r-sm)', fontSize: 12, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <Package size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>The system will automatically deduct {s_qty || 0} yards from the inventory stock upon submission. Cost basis is locked from original purchase.</div>
            </div>

            <div style={{ background: 'var(--surface2)', padding: 16, borderRadius: 'var(--r-md)', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)' }}>
                <span>Total Revenue:</span> <strong>${sales_amount.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)' }}>
                <span>Cost of Goods (Auto):</span> <strong>${purchase_cost.toLocaleString()}</strong>
              </div>
              <div className="divider" />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: netProfit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>
                <span>Net Profit:</span> <span>${netProfit.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-secondary" onClick={() => setOpenAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || s_qty <= 0 || s_qty > availableQty}>{saving ? 'Saving...' : 'Execute Sale'}</button>
        </div>
      </Modal>

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title="Sales Order Details" size="sm">
        {viewOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--blue)' }}>{viewOrder.soNumber}</div>
            </div>
            <div className="divider" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Customer:</span>
                <strong style={{ color: 'var(--text-primary)' }}>{viewOrder.customer?.companyName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Quantity:</span>
                <strong style={{ color: 'var(--text-primary)' }}>{viewOrder.items?.reduce((acc, item) => acc + item.quantity, 0).toLocaleString()} yds</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-tertiary)' }}>Total Amount:</span>
                <strong style={{ color: 'var(--text-primary)' }}>${Number(viewOrder.totalAmount).toFixed(2)}</strong>
              </div>
            </div>
            <div style={{ background: 'var(--surface2)', padding: 16, borderRadius: 'var(--r-md)', marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, color: 'var(--success)' }}>
                <span>Net Amount</span>
                <span>${Number(viewOrder.netAmount).toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
