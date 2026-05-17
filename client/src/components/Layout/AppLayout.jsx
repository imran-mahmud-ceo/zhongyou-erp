import { useState, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import { Bell, Search, Settings, User, CheckCircle, AlertCircle, X, Camera } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Modal from '../UI/Modal'
import axios from 'axios'

const PAGE_TITLES = {
  '/':           { title: 'Dashboard',      sub: 'Overview of your operations' },
  '/inventory':  { title: 'Inventory',      sub: 'Manage fabric stock levels'   },
  '/suppliers':  { title: 'Suppliers & LC', sub: 'Supplier management & Letters of Credit' },
  '/customers':  { title: 'Customers',      sub: 'Customer directory & CRM'     },
  '/sales':      { title: 'Sales Orders',   sub: 'Track and manage orders'      },
  '/users':      { title: 'User Management',sub: 'System users and access control' },
}

function TopBar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { addToast } = useToast()
  const info = PAGE_TITLES[pathname] || { title: 'ZhongYou ERP', sub: '' }

  const [showNotifs, setShowNotifs] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const fileInputRef = useRef(null)

  const [profileForm, setProfileForm] = useState({ 
    name: user?.name || '', 
    email: user?.email || '', 
    phone: user?.phone || '',
    designation: user?.role === 'customer' ? 'Business Owner' : 'Executive',
    company: user?.role === 'customer' ? 'FashionHub Ltd.' : 'ZhongYou Textile',
    address: '123 Textile Avenue, Dhaka',
    bio: 'Dedicated to providing the best quality fabrics.',
    avatar: localStorage.getItem(`user_avatar_${user?.id}`) || ''
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' })

  const getRoleNotifications = (role) => {
    switch(role) {
      case 'admin': return [
        { id: 1, text: 'System backup completed successfully.', time: '10m ago', type: 'info' },
        { id: 2, text: '2 new purchase orders require your final approval.', time: '1h ago', type: 'alert' },
        { id: 3, text: '1 Letter of Credit (LC) is expiring within 10 days. Please arrange extension.', time: 'Just now', type: 'alert' }
      ];
      case 'purchase_officer': return [
        { id: 1, text: 'Supplier "TexFab" updated their delivery schedule.', time: '30m ago', type: 'info' },
        { id: 2, text: 'LC #7002 is arriving at the port today.', time: '2h ago', type: 'success' }
      ];
      case 'sales_officer': return [
        { id: 1, text: 'Customer "FashionHub" placed a new order.', time: '5m ago', type: 'success' },
        { id: 2, text: 'Payment verification pending for SO-2026-002.', time: '1h ago', type: 'alert' }
      ];
      case 'inventory_manager': return [
        { id: 1, text: 'SKU-202 (Silk) is running low on stock.', time: '15m ago', type: 'alert' },
        { id: 2, text: 'PO-2026-001 has been marked as received.', time: '3h ago', type: 'success' }
      ];
      case 'accountant': return [
        { id: 1, text: '3 payments pending your review.', time: '20m ago', type: 'alert' },
        { id: 2, text: 'Monthly tax report is ready to be generated.', time: '1d ago', type: 'info' }
      ];
      case 'customer': return [
        { id: 1, text: 'Your order SO-2026-002 is now PROCESSING.', time: '10m ago', type: 'success' },
        { id: 2, text: 'New premium fabrics added to the catalog!', time: '2d ago', type: 'info' }
      ];
      default: return [];
    }
  }

  const notifications = getRoleNotifications(user?.role)

  const handleSaveProfile = async () => {
    setSavingProfile(true)
    setTimeout(() => {
      localStorage.setItem(`user_avatar_${user?.id}`, profileForm.avatar)
      addToast('Profile updated successfully! (Simulation)', 'success')
      setSavingProfile(false)
      setShowProfile(false)
    }, 800)
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setProfileForm(prev => ({ ...prev, avatar: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <>
      <header className="topbar" style={{ position: 'relative' }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>
            {info.title}
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 1 }}>{info.sub}</div>
        </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginRight: 4 }}>{dateStr}</div>
        
        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => setShowNotifs(!showNotifs)}>
            <Bell size={17} />
            <span style={{
              position: 'absolute', top: 7, right: 7,
              width: 7, height: 7, borderRadius: '50%',
              background: 'var(--danger)',
              border: '1.5px solid var(--surface)',
            }} />
          </button>
          
          {showNotifs && (
            <div className="anim-fade-up" style={{
              position: 'absolute', top: 40, right: 0, width: 320,
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-lg)', zIndex: 50,
              overflow: 'hidden'
            }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface2)' }}>
                <strong style={{ fontSize: 14 }}>Notifications</strong>
                <span style={{ fontSize: 11, background: 'var(--blue)', color: 'white', padding: '2px 8px', borderRadius: 100 }}>{notifications.length} New</span>
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {notifications.length > 0 ? notifications.map(n => (
                  <div key={n.id} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 12, alignItems: 'flex-start' }} className="card-hover">
                    <div style={{ marginTop: 2 }}>
                      {n.type === 'success' ? <CheckCircle size={16} color="var(--success)" /> :
                       n.type === 'alert' ? <AlertCircle size={16} color="var(--warning)" /> :
                       <Bell size={16} color="var(--blue)" />}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 4, lineHeight: 1.4 }}>{n.text}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{n.time}</div>
                    </div>
                  </div>
                )) : (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>No new notifications</div>
                )}
              </div>
              <div style={{ padding: '8px 16px', textAlign: 'center', background: 'var(--surface2)', cursor: 'pointer', fontSize: 12, color: 'var(--blue)', fontWeight: 600 }} onClick={() => setShowNotifs(false)}>
                Mark all as read
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar */}
        <div style={{
          width: 32, height: 32, borderRadius: 'var(--r-sm)',
          background: profileForm.avatar ? 'transparent' : 'var(--accent-light)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 700, color: 'var(--accent)',
          cursor: 'pointer', overflow: 'hidden'
        }} onClick={() => setShowProfile(true)}>
          {profileForm.avatar ? (
            <img src={profileForm.avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            (user?.username || 'U')[0].toUpperCase()
          )}
        </div>
      </div>
      </header>

      {/* Profile Edit Modal */}
      <Modal open={showProfile} onClose={() => setShowProfile(false)} title="Edit Profile" size="md"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowProfile(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSaveProfile} disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            <div style={{ position: 'relative' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: profileForm.avatar ? 'transparent' : 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, color: 'var(--accent)', overflow: 'hidden' }}>
                {profileForm.avatar ? (
                  <img src={profileForm.avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (user?.username || 'U')[0].toUpperCase()
                )}
              </div>
              <div 
                style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} 
                className="card-hover"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={14} color="var(--text-secondary)" />
              </div>
              <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImageUpload} />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input className="input" value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Email Address</label>
              <input className="input" type="email" value={profileForm.email} onChange={e => setProfileForm({ ...profileForm, email: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label className="input-label">Phone Number</label>
              <input className="input" placeholder="e.g. +880..." value={profileForm.phone} onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Designation</label>
              <input className="input" value={profileForm.designation} onChange={e => setProfileForm({ ...profileForm, designation: e.target.value })} />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Company / Organization</label>
            <input className="input" value={profileForm.company} onChange={e => setProfileForm({ ...profileForm, company: e.target.value })} />
          </div>

          <div className="input-group">
            <label className="input-label">Full Address</label>
            <input className="input" value={profileForm.address} onChange={e => setProfileForm({ ...profileForm, address: e.target.value })} />
          </div>

          <div className="input-group">
            <label className="input-label">Bio / Notes</label>
            <textarea className="input" style={{ minHeight: 80, resize: 'vertical' }} value={profileForm.bio} onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })} />
          </div>
        </div>
      </Modal>
    </>
  )
}

export default function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <main className="page-body">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
