import { useState, useEffect } from 'react'
import { Search, DollarSign, RefreshCw, CheckCircle, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  
  const { addToast } = useToast()

  const loadData = async () => {
    setLoading(true)
    try {
      const [custRes, supRes] = await Promise.all([
        axios.get('/api/v1/payments/customer'),
        axios.get('/api/v1/payments/supplier')
      ])
      
      const customerPayments = (custRes.data.data || []).map(p => ({
        id: p.id,
        reference: p.reference || p.id.substring(0,8),
        party: p.customer?.companyName || 'Unknown Customer',
        type: 'Incoming',
        method: p.method,
        amount: p.amount,
        date: p.paymentDate,
        notes: p.notes
      }))

      const supplierPayments = (supRes.data.data || []).map(p => ({
        id: p.id,
        reference: p.bankReference || p.id.substring(0,8),
        party: p.supplier?.name || 'Unknown Supplier',
        type: 'Outgoing',
        method: p.paymentType,
        amount: p.amountUsd,
        date: p.paymentDate,
        notes: p.notes
      }))

      const combined = [...customerPayments, ...supplierPayments].sort((a, b) => new Date(b.date) - new Date(a.date))
      setPayments(combined)
    } catch {
      addToast('Failed to load payments', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = payments.filter(p =>
    p.reference?.toLowerCase().includes(search.toLowerCase()) ||
    p.party?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Payment Tracking</h1>
          <p className="page-subtitle">Centralized view of all incoming and outgoing payments</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}><RefreshCw size={14} /></button>
      </div>

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 380 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search by Ref or Party Name…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card anim-fade-up delay-2" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Reference</th>
                <th>Party (Customer/Supplier)</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 56, color: 'var(--text-tertiary)' }}>
                  <DollarSign size={32} style={{ opacity: 0.4, marginBottom: 12 }} /><br/>No payments found.
                </td></tr>
              ) : filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    {p.type === 'Incoming' ? 
                      <span className="badge badge-success"><ArrowDownLeft size={12} style={{ marginRight: 4 }}/> Incoming</span> : 
                      <span className="badge badge-danger"><ArrowUpRight size={12} style={{ marginRight: 4 }}/> Outgoing</span>
                    }
                  </td>
                  <td><strong style={{ color: 'var(--blue)', fontFamily: 'monospace' }}>{p.reference}</strong></td>
                  <td style={{ fontWeight: 500 }}>{p.party}</td>
                  <td>{p.method}</td>
                  <td><strong style={{ color: 'var(--text-primary)' }}>${Number(p.amount).toLocaleString()}</strong></td>
                  <td style={{ color: 'var(--text-tertiary)' }}>{new Date(p.date).toLocaleDateString()}</td>
                  <td><span className="badge badge-success"><CheckCircle size={10} style={{ marginRight: 4 }} />Completed</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
