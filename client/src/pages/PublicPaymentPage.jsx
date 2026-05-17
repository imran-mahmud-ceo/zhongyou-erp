import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle, CreditCard, Smartphone, Loader, ShieldCheck } from 'lucide-react'
import axios from 'axios'

const GATEWAYS = [
  { id: 'bkash', name: 'bKash', color: '#E2136E', bg: '#FDECF3', icon: Smartphone },
  { id: 'nagad', name: 'Nagad', color: '#ED3833', bg: '#FDEBEB', icon: Smartphone },
  { id: 'rocket', name: 'Rocket', color: '#8C1590', bg: '#F5E8F5', icon: Smartphone },
  { id: 'card', name: 'Card', color: '#1A1F71', bg: '#E9EAF3', icon: CreditCard },
]

export default function PublicPaymentPage() {
  const { orderId } = useParams()
  const [method, setMethod] = useState(GATEWAYS[0])
  const [step, setStep]     = useState(1) // 1: input, 2: processing, 3: success
  const [account, setAccount] = useState('')
  const [pin, setPin]       = useState('')

  // In a real app, we would fetch the order details from the backend using orderId.
  // For demo, we mock it based on ID.
  const amount = orderId === 'SO-2024-003' ? '340000' : '50000'

  useEffect(() => {
    // Reset state on load
    setStep(1)
    setAccount('')
    setPin('')
  }, [orderId])

  const handlePay = async () => {
    if (!account || !pin) return
    setStep(2)
    
    try {
      const numericAmount = parseFloat(amount);
      const trxId = 'TRX' + Date.now();

      await axios.post('/api/v1/payments/process', {
        order_id: orderId,
        amount: numericAmount,
        method: method.name,
        transaction_id: trxId
      })

      setTimeout(() => {
        setStep(3)
      }, 2000)

    } catch (err) {
      alert("Payment simulation failed: " + err.message)
      setStep(1)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f4f6f8', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '5vh' }}>
      
      {/* Header */}
      <div style={{ marginBottom: 30, textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{ width: 32, height: 32, background: 'var(--blue)', color: 'white', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>ZY</div>
          <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>ZhongYou Textile</h2>
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Secure Checkout Gateway</div>
      </div>

      {/* Main Card */}
      <div style={{ background: 'white', width: '100%', maxWidth: 440, borderRadius: 16, boxShadow: '0 12px 32px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        
        {/* Order Info */}
        <div style={{ background: '#fafafa', padding: '24px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>Order ID</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{orderId}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>Total Amount</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--blue)', marginTop: 2 }}>৳{parseFloat(amount).toLocaleString()}</div>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          {step === 1 && (
            <div className="anim-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Select Payment Method</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {GATEWAYS.map(g => (
                    <button
                      key={g.id}
                      onClick={() => setMethod(g)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: 14,
                        border: `1.5px solid ${method.id === g.id ? g.color : '#e0e0e0'}`,
                        borderRadius: 10, background: method.id === g.id ? g.bg : 'white',
                        cursor: 'pointer', transition: 'all 0.2s',
                      }}
                    >
                      <g.icon size={18} color={g.color} />
                      <span style={{ fontSize: 14, fontWeight: 600, color: method.id === g.id ? g.color : 'var(--text-primary)' }}>{g.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ height: 1, background: '#eee', margin: '8px 0' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="input-group">
                  <label className="input-label" style={{ fontSize: 13 }}>{method.name} Account / Card Number</label>
                  <input className="input" placeholder={method.id === 'card' ? 'XXXX XXXX XXXX XXXX' : '01XXXXXXXXX'} 
                        value={account} onChange={e => setAccount(e.target.value)} style={{ padding: '12px 14px', fontSize: 15 }} />
                </div>
                <div className="input-group">
                  <label className="input-label" style={{ fontSize: 13 }}>PIN / CVV</label>
                  <input className="input" type="password" placeholder="••••" 
                        value={pin} onChange={e => setPin(e.target.value)} style={{ padding: '12px 14px', fontSize: 15 }} />
                </div>
                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: 16, marginTop: 10, background: method.color, border: 'none' }}
                  onClick={handlePay}
                  disabled={!account || !pin}
                >
                  Pay ৳{parseFloat(amount).toLocaleString()} securely
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="anim-scale-in" style={{ padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
              <Loader size={48} color={method.color} style={{ animation: 'spin 1s linear infinite' }} />
              <div>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: 6, fontSize: 20 }}>Processing Payment</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Please do not close this window. Securely communicating with {method.name}...</p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="anim-scale-in" style={{ padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#E8F5E9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle size={36} color="#2E7D32" />
              </div>
              <div>
                <h3 style={{ color: '#2E7D32', marginBottom: 6, fontSize: 22 }}>Payment Successful!</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                  Your payment of ৳{parseFloat(amount).toLocaleString()} was received successfully.
                </p>
                <div style={{ marginTop: 24, padding: 16, background: '#f5f5f5', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                  You may now close this window. The merchant has been notified.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', background: '#fafafa', borderTop: '1px solid #eee', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12, color: 'var(--text-tertiary)' }}>
          <ShieldCheck size={14} color="#4CAF50" />
          Secured by SSLCommerz Simulation
        </div>

      </div>
    </div>
  )
}
