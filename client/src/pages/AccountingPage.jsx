import { useState } from 'react'
import { DollarSign, CheckCircle, Clock, Search, FileText } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/UI/Modal'

const INVOICES = [
  { id: 'INV-2024-001', customer: 'Apex Garments Ltd.', amount: 45000, date: '2024-05-10', status: 'Pending' },
  { id: 'INV-2024-002', customer: 'Blue Textiles', amount: 12500, date: '2024-05-09', status: 'Paid' },
  { id: 'INV-2024-003', customer: 'Orient Sourcing', amount: 8900, date: '2024-05-05', status: 'Overdue' }
]

export default function AccountingPage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [viewInvoice, setViewInvoice] = useState(null)

  const handlePay = () => {
    addToast('Invoice marked as Paid!', 'success')
    setViewInvoice(null)
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Accounting & Invoicing</h1>
          <p className="page-subtitle">Manage accounts receivable and generate invoices</p>
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-1" style={{ marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>Total Outstanding</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--danger)' }}>$53,900.00</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>Collected this Month</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>$12,500.00</div>
        </div>
      </div>

      <div className="card anim-fade-up delay-2">
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Recent Invoices</h3>
          <div className="search-bar" style={{ width: 250, margin: 0 }}>
             <Search size={14} color="var(--text-tertiary)" />
             <input placeholder="Search invoices..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {INVOICES.map(inv => (
                <tr key={inv.id}>
                  <td><strong style={{ color: 'var(--blue)' }}>{inv.id}</strong></td>
                  <td>{inv.customer}</td>
                  <td>{inv.date}</td>
                  <td><strong>${inv.amount.toLocaleString()}</strong></td>
                  <td>
                    <span className={`badge ${inv.status === 'Paid' ? 'badge-success' : inv.status === 'Overdue' ? 'badge-danger' : 'badge-warning'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td><button className="btn btn-sm btn-secondary" onClick={() => setViewInvoice(inv)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!viewInvoice} onClose={() => setViewInvoice(null)} title="Invoice Details" size="sm">
        {viewInvoice && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{viewInvoice.id}</span>
                <span className={`badge ${viewInvoice.status === 'Paid' ? 'badge-success' : viewInvoice.status === 'Overdue' ? 'badge-danger' : 'badge-warning'}`}>{viewInvoice.status}</span>
             </div>
             <div className="divider" />
             <div style={{ display: 'flex', justifyContent: 'space-between' }}>
               <span style={{ color: 'var(--text-secondary)' }}>Customer</span>
               <strong style={{ color: 'var(--text-primary)' }}>{viewInvoice.customer}</strong>
             </div>
             <div style={{ display: 'flex', justifyContent: 'space-between' }}>
               <span style={{ color: 'var(--text-secondary)' }}>Total Amount</span>
               <strong style={{ color: 'var(--text-primary)', fontSize: 18 }}>${viewInvoice.amount.toLocaleString()}</strong>
             </div>
             <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
               <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}><FileText size={16} /> PDF</button>
               {viewInvoice.status !== 'Paid' && (
                 <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={handlePay}><CheckCircle size={16} /> Mark Paid</button>
               )}
             </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
