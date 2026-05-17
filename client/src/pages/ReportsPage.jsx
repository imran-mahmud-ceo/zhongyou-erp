import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { TrendingUp, DollarSign, Activity, FileText } from 'lucide-react'
import axios from 'axios'
import { useToast } from '../contexts/ToastContext'

export default function ReportsPage() {
  const [summary, setSummary] = useState(null)
  const [profitLoss, setProfitLoss] = useState(null)
  const [monthlyData, setMonthlyData] = useState([])
  const [topCustomers, setTopCustomers] = useState([])
  const [loading, setLoading] = useState(true)

  const { addToast } = useToast()

  const loadData = async () => {
    setLoading(true)
    try {
      const [sum, pl, mo, tc] = await Promise.all([
        axios.get('/api/v1/dashboard/summary'),
        axios.get('/api/v1/reports/profit-loss'),
        axios.get('/api/v1/dashboard/charts/monthly'),
        axios.get('/api/v1/dashboard/charts/top-customers')
      ])
      setSummary(sum.data.data)
      setProfitLoss(pl.data.data)
      setMonthlyData(mo.data.data)
      setTopCustomers(tc.data.data)
    } catch {
      addToast('Failed to load report data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading Analytics...</div>

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Financial overview and performance metrics</p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid-responsive anim-fade-up delay-1" style={{ marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><DollarSign size={20} /></div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Revenue (All Time)</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>${(profitLoss?.revenue || 0).toLocaleString()}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--blue-light)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={20} /></div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Gross Profit (All Time)</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>${(profitLoss?.grossProfit || 0).toLocaleString()}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Activity size={20} /></div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Active POs</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{summary?.activePOs || 0}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }} className="anim-fade-up delay-2">
        {/* Monthly Revenue Chart */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 24 }}>Monthly Sales vs Purchase</h3>
          <div style={{ height: 300 }}>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                  <RechartsTooltip cursor={{ fill: 'var(--surface2)' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: 'var(--shadow-md)' }} />
                  <Bar dataKey="sales" fill="var(--blue)" radius={[4, 4, 0, 0]} name="Sales" />
                  <Bar dataKey="purchase" fill="var(--accent)" radius={[4, 4, 0, 0]} name="Purchase" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
               <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>No data available</div>
            )}
          </div>
        </div>

        {/* Top Customers Chart */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 24 }}>Top Customers</h3>
          <div style={{ height: 300 }}>
            {topCustomers.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCustomers} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                  <YAxis dataKey="companyName" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} width={120} />
                  <RechartsTooltip cursor={{ fill: 'var(--surface2)' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: 'var(--shadow-md)' }} />
                  <Bar dataKey="revenue" fill="var(--success)" radius={[0, 4, 4, 0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
               <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>No data available</div>
            )}
          </div>
        </div>
      </div>
      
    </div>
  )
}
