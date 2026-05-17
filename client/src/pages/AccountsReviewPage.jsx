import { useState, useEffect } from 'react'
import axios from 'axios'
import { FileText, CheckCircle, XCircle, Clock, Save, BarChart } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

export default function AccountsReviewPage() {
  const { addToast } = useToast()
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [editingId, setEditingId] = useState(null)
  const [editStatus, setEditStatus] = useState('')
  const [editNotes, setEditNotes] = useState('')

  const loadData = async () => {
    try {
      const res = await axios.get('/api/v1/reports/review-queue')
      setQueue(res.data.data || res.data)
    } catch {
      addToast('Failed to load review queue', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const handleEdit = (report) => {
    setEditingId(report.id)
    setEditStatus(report.status)
    setEditNotes(report.admin_notes || '')
  }

  const saveStatus = async (id) => {
    try {
      await axios.post('/api/v1/reports/update-status', {
        report_id: id,
        status: editStatus,
        admin_notes: editNotes
      })
      addToast('Report status updated', 'success')
      setEditingId(null)
      loadData()
    } catch {
      addToast('Failed to update status', 'error')
    }
  }

  const totalApprovedProfit = queue
    .filter(q => q.status === 'Approved')
    .reduce((acc, curr) => acc + Number(curr.net_profit), 0)

  const getStatusBadge = (status) => {
    if (status === 'Approved') return <span className="badge badge-success"><CheckCircle size={12}/> Approved</span>
    if (status === 'Rejected') return <span className="badge badge-danger"><XCircle size={12}/> Rejected</span>
    if (status === 'Under Review') return <span className="badge badge-warning"><Clock size={12}/> Under Review</span>
    return <span className="badge badge-neutral">Submitted</span>
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading Review Queue...</div>

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Financial Review Queue</h1>
          <p className="page-subtitle">Review, approve, and aggregate employee monthly submissions</p>
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-1" style={{ marginBottom: 24 }}>
        <div className="card" style={{ padding: 24, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BarChart size={20} /></div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>Approved Company Net Profit</div>
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--text-primary)' }}>${totalApprovedProfit.toLocaleString()}</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 8 }}>
            * Only Approved submissions are calculated in the total office net profit.
          </div>
        </div>
      </div>

      <div className="card anim-fade-up delay-2">
        <div style={{ padding: 20, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--blue)" /> Submitted Reports Queue
          </h3>
          <span className="badge badge-neutral">{queue.length} Total Submissions</span>
        </div>
        
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Month</th>
                <th>Sales Amount</th>
                <th>Net Profit</th>
                <th>Status</th>
                <th>Action / Notes</th>
              </tr>
            </thead>
            <tbody>
              {queue.map(q => (
                <tr key={q.id}>
                  <td style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                      {q.employee_username.charAt(0).toUpperCase()}
                    </div>
                    {q.employee_username}
                  </td>
                  <td>{q.report_month}</td>
                  <td>${Number(q.total_sales).toLocaleString()}</td>
                  <td style={{ color: 'var(--success)', fontWeight: 500 }}>${Number(q.net_profit).toLocaleString()}</td>
                  
                  {editingId === q.id ? (
                    <>
                      <td>
                        <select className="input" style={{ padding: '6px 12px', height: 'auto' }} value={editStatus} onChange={e => setEditStatus(e.target.value)}>
                          <option>Submitted</option>
                          <option>Under Review</option>
                          <option>Approved</option>
                          <option>Rejected</option>
                        </select>
                      </td>
                      <td style={{ display: 'flex', gap: 8 }}>
                        <input className="input" style={{ padding: '6px 12px', height: 'auto', flex: 1 }} placeholder="Feedback notes..." value={editNotes} onChange={e => setEditNotes(e.target.value)} />
                        <button className="btn btn-primary btn-sm" onClick={() => saveStatus(q.id)}><Save size={14}/> Save</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{getStatusBadge(q.status)}</td>
                      <td style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 200, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{q.admin_notes || '-'}</span>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(q)}>Review</button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {queue.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: 'var(--text-tertiary)' }}>Review queue is empty.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
