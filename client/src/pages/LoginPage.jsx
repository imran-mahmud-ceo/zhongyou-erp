import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { Eye, EyeOff, Lock, User, ChevronDown, Layers } from 'lucide-react'
import axios from 'axios'

const ROLES = [
  'admin',
  'inventory_manager',
  'sales_officer',
  'purchase_officer',
  'accountant',
  'customer',
]

export default function LoginPage() {
  const staffRoles = ROLES.filter(r => r !== 'customer')
  const [loginMode, setLoginMode] = useState('staff')
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(staffRoles[0])
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { login } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!userId || !password) { setError('Please fill in all fields.'); return }
    setLoading(true); setError('')
    try {
      const res = await axios.post('/api/v1/auth/login', { email: userId, password })
      if (res.data.success) {
        // Pass both user object and JWT token
        login(res.data.user, res.data.accessToken)
        addToast(`Welcome back, ${res.data.user.name || userId}! 👋`, 'success')
        if (res.data.user.role === 'customer') {
          navigate('/customer-portal')
        } else if (res.data.user.role === 'inventory_manager') {
          navigate('/inventory')
        } else if (res.data.user.role === 'purchase_officer') {
          navigate('/purchase-orders')
        } else if (res.data.user.role === 'sales_officer') {
          navigate('/sales')
        } else {
          navigate('/')
        }
      } else {
        setError('Invalid credentials. Please try again.')
      }
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.message || err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* ── Left Brand Panel ── */}
      <div className="login-left textile-pattern">
        {/* Decorative circles */}
        {[...Array(3)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            width: `${220 + i * 100}px`, height: `${220 + i * 100}px`,
            borderRadius: '50%',
            border: `1px solid rgba(255,255,255,${0.04 - i * 0.01})`,
            top: `${-60 + i * 30}px`, right: `${-80 + i * 20}px`,
            pointerEvents: 'none',
          }} />
        ))}
        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Logo mark */}
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))',
            border: '1px solid rgba(255,255,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 28, backdropFilter: 'blur(8px)',
          }}>
            <Layers size={24} color="#FFFFFF" strokeWidth={1.5} />
          </div>

          <div style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.15em',
            color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', marginBottom: 12
          }}>
            Zhong You Textile Co. Ltd.
          </div>

          <h1 style={{
            color: '#FFFFFF', fontSize: 36, fontWeight: 700,
            letterSpacing: '-0.8px', lineHeight: 1.15, marginBottom: 16
          }}>
            Smart Textile<br />Operations
          </h1>

          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 14, lineHeight: 1.7, maxWidth: 320, marginBottom: 48 }}>
            Manage inventory, suppliers, customers, and sales — all in one elegant platform.
          </p>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 28 }}>
            {[
              { num: '500+', label: 'Fabric Types' },
              { num: '120+', label: 'Suppliers' },
              { num: '98%', label: 'On-Time Rate' },
            ].map(({ num, label }) => (
              <div key={label}>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.5px' }}>{num}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom badge */}
        <div style={{
          position: 'absolute', bottom: 28, left: 52,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }} />
          <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.3)' }}>
            Secured Enterprise Platform
          </span>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="login-right">
        <div className="anim-fade-up" style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ marginBottom: 36 }}>
            <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.4px', marginBottom: 6 }}>
              Sign in
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Access your ZhongYou ERP workspace
            </p>
          </div>

          {/* Slide Tab */}
          <div style={{
            display: 'flex', background: 'var(--surface2)', borderRadius: 'var(--r-md)',
            padding: 4, marginBottom: 24, position: 'relative'
          }}>
            <div style={{
              position: 'absolute', top: 4, bottom: 4, left: loginMode === 'staff' ? 4 : 'calc(50% + 2px)',
              width: 'calc(50% - 6px)', background: 'var(--surface)', borderRadius: 'calc(var(--r-md) - 2px)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              border: '1px solid var(--border)'
            }} />
            <button
              type="button"
              onClick={() => { setLoginMode('staff'); setRole(staffRoles[0]); }}
              style={{
                flex: 1, position: 'relative', zIndex: 1, padding: '10px 0',
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, color: loginMode === 'staff' ? 'var(--text-primary)' : 'var(--text-tertiary)',
                transition: 'color 0.3s'
              }}
            >
              Staff
            </button>
            <button
              type="button"
              onClick={() => { setLoginMode('customer'); setRole('Customer'); }}
              style={{
                flex: 1, position: 'relative', zIndex: 1, padding: '10px 0',
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, color: loginMode === 'customer' ? 'var(--text-primary)' : 'var(--text-tertiary)',
                transition: 'color 0.3s'
              }}
            >
              Customer
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Role selector */}
            {loginMode === 'staff' && (
              <div className="input-group">
                <label className="input-label">Role</label>
                <div style={{ position: 'relative' }}>
                  <select
                    className="input"
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    style={{ paddingRight: 36, appearance: 'none', cursor: 'pointer' }}
                  >
                    {staffRoles.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <ChevronDown size={15} style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none',
                  }} />
                </div>
              </div>
            )}

            {/* User ID */}
            <div className="input-group">
              <label className="input-label">User ID</label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{
                  position: 'absolute', left: 12, top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--text-tertiary)',
                }} />
                <input
                  className="input"
                  type="text"
                  placeholder="Enter your user ID"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                  style={{ paddingLeft: 36 }}
                  autoFocus
                />
              </div>
            </div>

            {/* Password */}
            <div className="input-group">
              <label className="input-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{
                  position: 'absolute', left: 12, top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--text-tertiary)',
                }} />
                <input
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingLeft: 36, paddingRight: 40 }}
                />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  style={{
                    position: 'absolute', right: 11, top: '50%',
                    transform: 'translateY(-50%)', background: 'none',
                    border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 2,
                  }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                padding: '10px 14px', borderRadius: 'var(--r-md)',
                background: 'var(--danger-light)', color: 'var(--danger)',
                fontSize: 13, border: '1px solid rgba(255,59,48,0.15)',
              }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', marginTop: 4, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>


        </div>
      </div>
    </div>
  )
}
