import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'
import { useState, useEffect } from 'react'
import axios from 'axios'
import Modal from '../UI/Modal'
import {
  LayoutDashboard, Package, Truck, Users, ShoppingCart,
  Settings, LogOut, Sun, Moon, ChevronRight, Shield, DollarSign, TrendingUp, FileText, ShoppingBag
} from 'lucide-react'
const NAV = [
  { to: '/accounting', label: 'Accounting', icon: FileText, roles: ['admin', 'accountant'] },
  { to: '/customers', label: 'Customers', icon: Users, roles: ['admin', 'sales_officer'] },
  { to: '/customer-portal', label: 'Fabric Catalog', icon: ShoppingBag, roles: ['customer'] },
  { to: '/inventory', label: 'Inventory', icon: Package, roles: ['inventory_manager', 'purchase_officer', 'sales_officer'] },
  { to: '/lc-tracking', label: 'LC Tracking', icon: Truck, roles: ['admin'] },
  { to: '/my-reports', label: 'My Reports', icon: TrendingUp, roles: ['sales_officer'] },
  { to: '/payments', label: 'Payments', icon: DollarSign, roles: ['admin', 'accountant'] },
  { to: '/purchase-orders', label: 'Purchase Orders', icon: Package, roles: ['purchase_officer'] },
  { to: '/review-queue', label: 'Review Queue', icon: FileText, roles: ['admin', 'accountant'] },
  { to: '/sales', label: 'Sales Orders', icon: ShoppingCart, roles: ['admin', 'sales_officer'] },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['admin', 'purchase_officer'] },
  { to: '/reports', label: 'System Analytics', icon: TrendingUp, roles: ['admin'] },
  { to: '/users', label: 'User Mgmt', icon: Shield, roles: ['admin'] },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const { addToast } = useToast()
  const navigate = useNavigate()

  // Change Password State
  const [openPass, setOpenPass] = useState(false)
  const [passForm, setPassForm] = useState({ current: '', new: '', confirm: '' })
  const [savingPass, setSavingPass] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleChangePassword = async () => {
    if (!passForm.current || !passForm.new) return addToast('All fields are required', 'warning')
    if (passForm.new !== passForm.confirm) return addToast('Passwords do not match', 'error')

    setSavingPass(true)
    try {
      await axios.post('/api/v1/auth/change-password', {
        username: user.username,
        currentPassword: passForm.current,
        newPassword: passForm.new
      })
      addToast('Password updated successfully!', 'success')
      setOpenPass(false)
      setPassForm({ current: '', new: '', confirm: '' })
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to change password', 'error')
    } finally {
      setSavingPass(false)
    }
  }

  const roleColors = {
    'System Administrator': '#0A84FF',
    'Purchase Manager': '#30D158',
    'Sales Manager': '#FF9F0A',
    'Inventory Manager': '#32ADE6',
    'Finance Officer': '#BF5AF2',
  }
  const roleColor = roleColors[user?.role] || 'var(--blue)'

  return (
    <aside className="sidebar anim-slide-left">
      {/* Logo */}
      <div className="sidebar-logo" style={{ marginBottom: '4px' }}>
        <div className="sidebar-logo-icon">ZY</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>
            ZhongYou
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', letterSpacing: '0.02em' }}>
            Textile ERP
          </div>
        </div>
      </div>

      <div className="divider" style={{ margin: '0 16px 4px' }} />

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Main Menu</div>
        {NAV.map(({ to, label, icon: Icon, exact, roles }) => {
          if (roles && !roles.includes(user?.role)) return null

          return (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-item-icon">
                <Icon size={16} strokeWidth={1.8} />
              </span>
              <span style={{ flex: 1 }}>{label}</span>
              <ChevronRight size={13} style={{ opacity: 0.3 }} />
            </NavLink>
          )
        })}

        <div className="nav-section-label" style={{ marginTop: '8px' }}>System</div>
        <div className="nav-item" onClick={toggle} style={{ cursor: 'pointer' }}>
          <span className="nav-item-icon">
            {dark ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
          </span>
          <span style={{ flex: 1 }}>{dark ? 'Light Mode' : 'Dark Mode'}</span>
          <div style={{
            width: 34, height: 20, borderRadius: 10,
            background: dark ? 'var(--blue)' : 'var(--surface3)',
            position: 'relative', transition: 'background 0.25s',
            flexShrink: 0,
          }}>
            <div style={{
              position: 'absolute', top: 3, left: dark ? 16 : 3,
              width: 14, height: 14, borderRadius: '50%',
              background: '#fff', transition: 'left 0.25s var(--ease-spring)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
            }} />
          </div>
        </div>
      </nav>

      {/* Footer — User */}
      <div className="sidebar-footer">
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 8px', borderRadius: 'var(--r-md)',
          marginBottom: 8,
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 'var(--r-sm)',
            background: roleColor + '22', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700, color: roleColor, flexShrink: 0,
          }}>
            {(user?.username || 'U')[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name || user?.username || 'User'}
            </div>
            <div style={{ fontSize: 11, color: roleColor, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.role || '—'}
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ padding: 6, minWidth: 0, color: 'var(--text-tertiary)' }}
            onClick={() => setOpenPass(true)}
            title="Account Settings"
          >
            <Settings size={14} />
          </button>
        </div>
        <button className="btn btn-ghost" onClick={handleLogout}
          style={{ width: '100%', justifyContent: 'center', gap: 7, color: 'var(--danger)', fontSize: 13 }}>
          <LogOut size={14} />
          Sign Out
        </button>
      </div>

      {/* Change Password Modal */}
      <Modal open={openPass} onClose={() => setOpenPass(false)} title="Security Settings" size="sm"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setOpenPass(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleChangePassword} disabled={savingPass}>{savingPass ? 'Updating...' : 'Change Password'}</button>
        </>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="input-group">
            <label className="input-label">Current Password</label>
            <input className="input" type="password" value={passForm.current} onChange={e => setPassForm(p => ({ ...p, current: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">New Password</label>
            <input className="input" type="password" value={passForm.new} onChange={e => setPassForm(p => ({ ...p, new: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">Confirm New Password</label>
            <input className="input" type="password" value={passForm.confirm} onChange={e => setPassForm(p => ({ ...p, confirm: e.target.value }))} />
          </div>
        </div>
      </Modal>

    </aside>
  )
}
