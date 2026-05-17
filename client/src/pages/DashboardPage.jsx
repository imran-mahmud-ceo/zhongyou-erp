import { useAuth } from '../contexts/AuthContext'
import { Sparkles, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const roleColors = {
    'admin': '#0A84FF',
    'purchase_officer': '#30D158',
    'sales_officer': '#FF9F0A',
    'inventory_manager': '#32ADE6',
    'accountant': '#BF5AF2',
    'customer': '#e2136e'
  }
  
  const roleDisplayNames = {
    'admin': 'System Administrator',
    'purchase_officer': 'Purchase Officer',
    'sales_officer': 'Sales Executive',
    'inventory_manager': 'Inventory Manager',
    'accountant': 'Finance Officer',
    'customer': 'Valued Customer'
  }

  const defaultRoutes = {
    'admin': '/reports',
    'purchase_officer': '/purchase-orders',
    'sales_officer': '/sales',
    'inventory_manager': '/inventory',
    'accountant': '/review-queue',
    'customer': '/customer-portal'
  }

  const roleColor = roleColors[user?.role] || 'var(--blue)'
  const roleName = roleDisplayNames[user?.role] || user?.role?.replace('_', ' ').toUpperCase()
  const defaultRoute = defaultRoutes[user?.role] || '/'

  return (
    <div style={{ minHeight: 'calc(100vh - 100px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="anim-fade-up" style={{ textAlign: 'center', maxWidth: 600, padding: 40, background: 'var(--surface)', borderRadius: 32, boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <div style={{ width: 80, height: 80, borderRadius: 24, background: `${roleColor}15`, color: roleColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={40} />
          </div>
        </div>
        <h1 style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-1px', color: 'var(--text-primary)', marginBottom: 16 }}>
          Welcome, {user?.name || user?.username}
        </h1>
        <p style={{ fontSize: 20, color: 'var(--text-secondary)', marginBottom: 32 }}>
          You are signed in as <strong style={{ color: roleColor }}>{roleName}</strong>
        </p>
        
        <div style={{ padding: '24px', background: 'var(--surface2)', borderRadius: 16, border: '1px solid var(--border)', display: 'inline-block', marginBottom: 24 }}>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 14 }}>
            Use the sidebar menu on the left to navigate your authorized modules.
          </p>
        </div>

        <div>
          <button className="btn btn-primary" style={{ background: roleColor, padding: '12px 24px', fontSize: 16, borderRadius: 100 }} onClick={() => navigate(defaultRoute)}>
            Go to My Workspace <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
