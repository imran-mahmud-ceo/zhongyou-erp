import { useState, useEffect } from 'react'
import Modal from './Modal'
import { CheckCircle, CreditCard, Smartphone, Loader, X } from 'lucide-react'

const GATEWAYS = [
  { id: 'bkash', name: 'bKash', color: '#E2136E', bg: '#FDECF3', icon: Smartphone },
  { id: 'nagad', name: 'Nagad', color: '#ED3833', bg: '#FDEBEB', icon: Smartphone },
  { id: 'rocket', name: 'Rocket', color: '#8C1590', bg: '#F5E8F5', icon: Smartphone },
  { id: 'card', name: 'Card', color: '#1A1F71', bg: '#E9EAF3', icon: CreditCard },
]

export default function PaymentGatewayModal({ open, onClose, order, onPaymentSuccess }) {
  const [method, setMethod] = useState(GATEWAYS[0])
  const [step, setStep]     = useState(1) // 1: input, 2: processing, 3: success
  const [account, setAccount] = useState('')
  const [pin, setPin]       = useState('')

  useEffect(() => {
    if (open) { setStep(1); setAccount(''); setPin(''); setMethod(GATEWAYS[0]) }
  }, [open])

  const handlePay = () => {
    if (!account || !pin) return
    setStep(2)
    setTimeout(() => {
      setStep(3)
      setTimeout(() => {
        onPaymentSuccess({ method: method.name, transaction_id: 'TRX' + Date.now() })
      }, 1500)
    }, 2000)
  }

  if (!open || !order) return null

  return (
    <Modal open={open} onClose={step !== 2 ? onClose : () => {}} title="Complete Payment" size="md">
      {step === 1 && (
        <div className="anim-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Order Summary */}
          <div style={{ background: 'var(--surface2)', padding: 16, borderRadius: 'var(--r-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Paying for Order</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{order.id}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Amount Due</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--blue)', marginTop: 2 }}>{order.amount}</div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Select Payment Method</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {GATEWAYS.map(g => (
                <button
                  key={g.id}
                  onClick={() => setMethod(g)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: 14,
                    border: `1.5px solid ${method.id === g.id ? g.color : 'var(--border)'}`,
                    borderRadius: 'var(--r-md)', background: method.id === g.id ? g.bg : 'var(--surface)',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >
                  <g.icon size={18} color={g.color} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: method.id === g.id ? g.color : 'var(--text-primary)' }}>{g.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="divider" />

          {/* Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">{method.name} Account / Card Number</label>
              <input className="input" placeholder={method.id === 'card' ? 'XXXX XXXX XXXX XXXX' : '01XXXXXXXXX'} 
                     value={account} onChange={e => setAccount(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">PIN / CVV</label>
              <input className="input" type="password" placeholder="••••" 
                     value={pin} onChange={e => setPin(e.target.value)} />
            </div>
            <button 
              className="btn btn-primary btn-lg" 
              style={{ width: '100%', justifyContent: 'center', marginTop: 10, background: method.color }}
              onClick={handlePay}
              disabled={!account || !pin}
            >
              Pay {order.amount} securely
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="anim-scale-in" style={{ padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
          <Loader size={48} color={method.color} style={{ animation: 'spin 1s linear infinite' }} />
          <div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 6 }}>Processing Payment</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Please do not close this window. Securely communicating with {method.name}...</p>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="anim-scale-in" style={{ padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--success-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={32} color="var(--success)" />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 6 }}>Payment Successful!</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>The payment of {order.amount} was received via {method.name}.</p>
          </div>
        </div>
      )}
    </Modal>
  )
}
