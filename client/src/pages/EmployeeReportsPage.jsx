import { useState, useEffect } from 'react'
import axios from 'axios'
import { FileText, Send, Clock, CheckCircle, XCircle } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'

export default function EmployeeReportsPage() {
  const { user } = useAuth()
  const { addToast } = useToast()
  
  const [stats, setStats] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [recentSales, setRecentSales] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [reportMonth, setReportMonth] = useState(() => new Date().toISOString().slice(0, 7)) // YYYY-MM

  const loadData = async () => {
    try {
      const [st, sub, salesRes] = await Promise.all([
        axios.get('/api/v1/reports/dashboard-stats'),
        axios.get('/api/v1/reports/my-submissions'),
        axios.get('/api/v1/sales-orders?limit=5')
      ])
      setStats(st.data)
      setSubmissions(sub.data)
      setRecentSales(salesRes.data.data || [])
    } catch (err) {
      addToast(err.response?.data?.message || err.message || 'Failed to load dashboard', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const submitReport = async () => {
    if (!stats) return
    try {
      await axios.post('/api/v1/reports/submit', {
        report_month: reportMonth,
        total_sales: stats.totalRevenue,
        total_expenses: stats.totalExpenses || 0,
        net_profit: stats.totalProfit
      })
      addToast('Monthly Report Submitted to Accounts!', 'success')
      loadData()
    } catch {
      addToast('Failed to submit report', 'error')
    }
  }

  const submitOrder = async (orderId) => {
    try {
      await axios.patch(`/api/v1/sales-orders/${orderId}/submit`)
      addToast('Order submitted to Accounts/Admin for processing.', 'success')
      loadData()
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit order.', 'error')
    }
  }

  const getStatusBadge = (status) => {
    if (status === 'Approved') return <span className="badge badge-success"><CheckCircle size={12}/> Approved</span>
    if (status === 'Rejected') return <span className="badge badge-danger"><XCircle size={12}/> Rejected</span>
    if (status === 'Under Review') return <span className="badge badge-warning"><Clock size={12}/> Under Review</span>
    return <span className="badge badge-neutral"><Send size={12}/> Submitted</span>
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading Workspace...</div>

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">My Performance Dashboard</h1>
          <p className="page-subtitle">Private Workspace for {user?.name || user?.username || 'Employee'}</p>
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-1" style={{ marginBottom: 24 }}>
        <div className="card" style={{ padding: 24, border: '1px solid rgba(59, 130, 246, 0.2)' }}>
           <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--blue)', marginBottom: 12 }}>Month-to-Date Metrics</h3>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
             <div>
               <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Sales</div>
               <div style={{ fontSize: 20, fontWeight: 700 }}>${stats?.totalRevenue?.toLocaleString() || 0}</div>
             </div>
             <div>
               <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Net Profit</div>
               <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success)' }}>${stats?.totalProfit?.toLocaleString() || 0}</div>
             </div>
           </div>
           
           <div className="divider" style={{ margin: '20px 0' }} />
           
           <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
             <input type="month" className="input" value={reportMonth} onChange={e => setReportMonth(e.target.value)} style={{ flex: 1 }} />
             <button className="btn btn-primary" onClick={submitReport}><Send size={16} /> Submit to Accounts</button>
           </div>
           <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 8 }}>
             * Submitting will send a frozen snapshot of your metrics to the Account Manager.
           </div>
        </div>
      </div>

      <div className="card anim-fade-up delay-1" style={{ marginBottom: 24 }}>
        <div style={{ padding: 20, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--blue)" /> Recent Sales Orders
          </h3>
        </div>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Net Amount</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentSales.map(sale => (
                <tr key={sale.id}>
                  <td style={{ fontWeight: 500, color: 'var(--blue)' }}>{sale.soNumber}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{new Date(sale.soDate).toLocaleDateString()}</td>
                  <td>{sale.customer?.companyName || 'Unknown'}</td>
                  <td style={{ fontWeight: 500 }}>${sale.netAmount.toLocaleString()}</td>
                  <td>
                    <span className={`badge badge-${sale.status === 'COMPLETED' || sale.status === 'DELIVERED' ? 'success' : sale.status === 'DRAFT' ? 'neutral' : 'warning'}`}>
                      {sale.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {sale.status === 'DRAFT' && (
                      <button className="btn btn-primary btn-sm" onClick={() => submitOrder(sale.id)}>
                        <CheckCircle size={12} style={{ marginRight: 4 }} />
                        Approve & Report
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {recentSales.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: 'var(--text-tertiary)' }}>No recent sales found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card anim-fade-up delay-2">
        <div style={{ padding: 20, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--blue)" /> Submission History
          </h3>
        </div>
        
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Submitted On</th>
                <th>Sales Amount</th>
                <th>Net Profit</th>
                <th>Status</th>
                <th>Admin Notes</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map(s => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500 }}>{s.report_month}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{new Date(s.submitted_at).toLocaleDateString()}</td>
                  <td>${Number(s.total_sales).toLocaleString()}</td>
                  <td style={{ color: 'var(--success)', fontWeight: 500 }}>${Number(s.net_profit).toLocaleString()}</td>
                  <td>{getStatusBadge(s.status)}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13, maxWidth: 200, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {s.admin_notes || '-'}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: 'var(--text-tertiary)' }}>No reports submitted yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
