import { useState, useEffect } from 'react'
import { Search, ShoppingBag, ArrowRight, ShieldCheck, CheckCircle2, Clock, Package, CreditCard, Smartphone } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import axios from 'axios'

export default function CustomerPortalPage() {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [booking, setBooking] = useState(null)
  const [catalog, setCatalog] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState('')
  
  // Payment Gateway States
  const [paymentStep, setPaymentStep] = useState(0) // 0: Checkout, 1: SSLCommerz Options, 2: MFS Number, 3: MFS OTP, 4: MFS PIN, 5: Card Error
  const [mfsType, setMfsType] = useState('bKash') // 'bKash', 'Nagad', 'Rocket'
  const [bkashNumber, setBkashNumber] = useState('')
  const [bkashOtp, setBkashOtp] = useState('')
  const [bkashPin, setBkashPin] = useState('')
  const [processing, setProcessing] = useState(false)

  // USD to BDT Exchange Rate
  const EXCHANGE_RATE = 118.50

  const loadData = async () => {
    try {
      const [catRes, ordRes] = await Promise.all([
        axios.get('/api/v1/customer-portal/catalog'),
        axios.get('/api/v1/customer-portal/orders')
      ])
      setCatalog(catRes.data.data || [])
      setOrders(ordRes.data.data || [])
    } catch (e) {
      addToast('Failed to load portal data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const handleBook = (f) => {
    setBooking(f)
    setQty('')
    setPaymentStep(0)
    setBkashNumber('')
    setBkashOtp('')
    setBkashPin('')
  }

  const submitBooking = async () => {
    setProcessing(true)
    try {
      await axios.post('/api/v1/customer-portal/orders', {
        items: [{ fabricSkuId: booking.id, quantity: parseFloat(qty), unitPrice: booking.sellingPrice || 0 }],
        paymentMethod: `${mfsType} (SSLCommerz)`
      })
      addToast('Payment Successful! Order Confirmed.', 'success')
      setBooking(null)
      loadData()
    } catch (e) {
      addToast('Failed to place order', 'error')
    } finally {
      setProcessing(false)
    }
  }

  const handleProceedToPayment = () => {
    if (!qty || isNaN(qty) || parseFloat(qty) <= 0) return addToast('Please enter a valid quantity', 'warning')
    setPaymentStep(1) // Go to SSLCommerz
  }

  return (
    <div>
      <div className="page-header anim-fade-up">
        <div>
          <h1 className="page-title">Fabric Catalog & My Orders</h1>
          <p className="page-subtitle">Welcome back, {user?.name || 'Customer'}. Browse fabrics and track your orders.</p>
        </div>
      </div>

      {orders.length > 0 && (
        <div className="card anim-fade-up" style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>My Recent Orders</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td><strong style={{ color: 'var(--blue)' }}>{o.soNumber}</strong></td>
                    <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td>${o.netAmount.toFixed(2)}</td>
                    <td>{o.paymentTerms}</td>
                    <td><span className={`badge badge-${o.status === 'PROCESSING' ? 'warning' : 'success'}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="anim-fade-up delay-1" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div className="search-bar" style={{ maxWidth: 400 }}>
          <Search size={14} color="var(--text-tertiary)" />
          <input placeholder="Search catalog by name or type…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="grid-responsive anim-fade-up delay-2">
        {loading ? <p>Loading catalog...</p> : catalog.filter(f => f.name.toLowerCase().includes(search.toLowerCase())).map(f => (
          <div key={f.id} className="card card-hover" style={{ overflow: 'hidden' }}>
            <div style={{ height: 120, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={40} color="var(--text-tertiary)" />
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{f.name}</h3>
                  <div style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 2 }}>{f.category} • {f.color}</div>
                </div>
                <span className={`badge badge-${f.currentStock > 0 ? 'success' : 'danger'}`}>
                  {f.currentStock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
              <div className="divider" style={{ margin: '16px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Price / {f.unit}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--blue)' }}>${(f.sellingPrice || 0).toFixed(2)}</div>
                </div>
                {f.currentStock > 0 && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleBook(f)}>Order Now</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {booking && paymentStep === 0 && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card anim-fade-up" style={{ width: '100%', maxWidth: 500, padding: 24 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Checkout</h2>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>You are ordering <strong>{booking.name}</strong> at ${booking.sellingPrice}/{booking.unit}. Available Stock: {booking.currentStock} {booking.unit}</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="input-group">
                <label className="input-label">Required Quantity ({booking.unit}) *</label>
                <input className="input" type="number" placeholder="e.g. 100" value={qty} onChange={e => setQty(e.target.value)} max={booking.currentStock} />
              </div>

              <div style={{ background: 'var(--surface2)', padding: 16, borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Total Amount</span>
                  <strong style={{ fontSize: 18 }}>${qty && !isNaN(qty) ? (parseFloat(qty) * booking.sellingPrice).toFixed(2) : '0.00'}</strong>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setBooking(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleProceedToPayment} disabled={!qty || parseFloat(qty) > booking.currentStock}>
                Pay ${(qty && !isNaN(qty) ? parseFloat(qty) * booking.sellingPrice : 0).toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SSLCommerz Mock Gateway */}
      {booking && paymentStep > 0 && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card anim-fade-up" style={{ width: '100%', maxWidth: 450, padding: 0, overflow: 'hidden', border: '1px solid var(--border)' }}>
            
            {/* Header */}
            <div style={{ background: '#f8f9fa', padding: '16px 20px', borderBottom: '1px solid #e9ecef', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ color: '#1a1a1a' }}>SSLCOMMERZ</strong>
                <div style={{ fontSize: 12, color: '#6c757d' }}>ZhongYou Textile ERP</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ color: '#e2136e', fontSize: 18 }}>৳{((parseFloat(qty) * booking.sellingPrice) * EXCHANGE_RATE).toFixed(2)} BDT</strong>
                <div style={{ fontSize: 11, color: '#6c757d' }}>${(parseFloat(qty) * booking.sellingPrice).toFixed(2)} USD</div>
              </div>
            </div>

            <div style={{ padding: 24 }}>
              {paymentStep === 1 && (
                <div className="anim-fade-up">
                  <h3 style={{ fontSize: 16, marginBottom: 16, textAlign: 'center', color: '#495057' }}>Select Payment Method</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <button className="btn btn-ghost" style={{ border: '1px solid #dee2e6', height: 80, display: 'flex', flexDirection: 'column', gap: 8 }} onClick={() => setPaymentStep(6)}>
                      <CreditCard size={24} color="#0d6efd" />
                      <span style={{ fontSize: 12, color: '#495057' }}>Cards (Visa/MC)</span>
                    </button>
                    <button className="btn btn-ghost" style={{ border: '1px solid #e2136e', height: 80, display: 'flex', flexDirection: 'column', gap: 8, background: '#fff0f5' }} onClick={() => { setMfsType('bKash'); setPaymentStep(2); }}>
                      <Smartphone size={24} color="#e2136e" />
                      <span style={{ fontSize: 12, color: '#e2136e', fontWeight: 600 }}>bKash</span>
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <button className="btn btn-ghost" style={{ border: '1px solid #f68c1e', height: 80, display: 'flex', flexDirection: 'column', gap: 8, background: '#fff7ed' }} onClick={() => { setMfsType('Nagad'); setPaymentStep(2); }}>
                      <Smartphone size={24} color="#f68c1e" />
                      <span style={{ fontSize: 12, color: '#f68c1e', fontWeight: 600 }}>Nagad</span>
                    </button>
                    <button className="btn btn-ghost" style={{ border: '1px solid #8c3494', height: 80, display: 'flex', flexDirection: 'column', gap: 8, background: '#fdf5ff' }} onClick={() => { setMfsType('Rocket'); setPaymentStep(2); }}>
                      <Smartphone size={24} color="#8c3494" />
                      <span style={{ fontSize: 12, color: '#8c3494', fontWeight: 600 }}>Rocket</span>
                    </button>
                  </div>
                  <button className="btn btn-secondary" style={{ width: '100%', marginTop: 24 }} onClick={() => setPaymentStep(0)}>Cancel Payment</button>
                </div>
              )}

              {paymentStep === 2 && (
                <div className="anim-fade-up" style={{ textAlign: 'center' }}>
                  <h3 style={{ color: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', marginBottom: 20, fontSize: 24, fontWeight: 800 }}>{mfsType}</h3>
                  <p style={{ fontSize: 14, color: '#495057', marginBottom: 16 }}>Enter your {mfsType} Account Number</p>
                  <input className="input" style={{ textAlign: 'center', fontSize: 18, letterSpacing: 2, padding: 12 }} placeholder="01X XXXX XXXX" value={bkashNumber} onChange={e => setBkashNumber(e.target.value)} />
                  <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPaymentStep(1)}>Back</button>
                    <button className="btn" style={{ flex: 1, background: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', color: 'white' }} onClick={() => {
                      if(bkashNumber.length < 11) return addToast('Enter valid 11 digit number', 'warning')
                      setPaymentStep(3)
                      addToast(`${mfsType} OTP sent to your number!`, 'info')
                    }}>Confirm</button>
                  </div>
                </div>
              )}

              {paymentStep === 3 && (
                <div className="anim-fade-up" style={{ textAlign: 'center' }}>
                  <h3 style={{ color: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', marginBottom: 20, fontSize: 24, fontWeight: 800 }}>{mfsType}</h3>
                  <p style={{ fontSize: 14, color: '#495057', marginBottom: 16 }}>Enter {mfsType} Verification Code (OTP)</p>
                  <input className="input" style={{ textAlign: 'center', fontSize: 18, letterSpacing: 4, padding: 12 }} placeholder="- - - - - -" value={bkashOtp} onChange={e => setBkashOtp(e.target.value)} maxLength={6} />
                  <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPaymentStep(2)}>Back</button>
                    <button className="btn" style={{ flex: 1, background: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', color: 'white' }} onClick={() => {
                      if(bkashOtp.length < 4) return addToast('Enter valid OTP', 'warning')
                      setPaymentStep(4)
                    }}>Confirm</button>
                  </div>
                </div>
              )}

              {paymentStep === 4 && (
                <div className="anim-fade-up" style={{ textAlign: 'center' }}>
                  <h3 style={{ color: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', marginBottom: 20, fontSize: 24, fontWeight: 800 }}>{mfsType}</h3>
                  <p style={{ fontSize: 14, color: '#495057', marginBottom: 16 }}>Enter PIN to complete payment</p>
                  <input className="input" type="password" style={{ textAlign: 'center', fontSize: 24, letterSpacing: 6, padding: 12 }} placeholder="•••••" value={bkashPin} onChange={e => setBkashPin(e.target.value)} maxLength={5} />
                  <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPaymentStep(3)}>Back</button>
                    <button className="btn" style={{ flex: 1, background: mfsType === 'Nagad' ? '#f68c1e' : mfsType === 'Rocket' ? '#8c3494' : '#e2136e', color: 'white' }} onClick={() => {
                      if(bkashPin.length < 4) return addToast('Enter valid PIN', 'warning')
                      submitBooking()
                    }}>
                      {processing ? 'Processing...' : `Pay ৳${((parseFloat(qty) * booking.sellingPrice) * EXCHANGE_RATE).toFixed(2)}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Card Entry Form */}
              {paymentStep === 6 && (
                <div className="anim-fade-up">
                  <div style={{ display: 'flex', gap: 8, marginBottom: 16, justifyContent: 'center' }}>
                    <div style={{ background: '#00579f', color: '#fff', fontSize: 10, fontWeight: 'bold', padding: '4px 8px', borderRadius: 4 }}>VISA</div>
                    <div style={{ background: '#eb001b', color: '#fff', fontSize: 10, fontWeight: 'bold', padding: '4px 8px', borderRadius: 4 }}>MasterCard</div>
                    <div style={{ background: '#0070ce', color: '#fff', fontSize: 10, fontWeight: 'bold', padding: '4px 8px', borderRadius: 4 }}>AMEX</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                      <input className="input" placeholder="Enter Card Number" maxLength={19} style={{ letterSpacing: 1 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <input className="input" placeholder="Valid till (MM/YY)" style={{ flex: 1, textAlign: 'center' }} maxLength={5} />
                      <input className="input" type="password" placeholder="CVV/CVC" style={{ flex: 1, textAlign: 'center' }} maxLength={4} />
                    </div>
                    <div>
                      <input className="input" placeholder="Card Holder Name" />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPaymentStep(1)}>Back</button>
                    <button className="btn btn-primary" style={{ flex: 2 }} onClick={() => {
                      setProcessing(true)
                      setTimeout(() => {
                        setProcessing(false)
                        setPaymentStep(5)
                      }, 1500)
                    }}>
                      {processing ? 'Processing...' : `PAY ৳${((parseFloat(qty) * booking.sellingPrice) * EXCHANGE_RATE).toFixed(2)} BDT`}
                    </button>
                  </div>
                </div>
              )}

              {/* Card Error Page */}
              {paymentStep === 5 && (
                <div className="anim-fade-up" style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#f8d7da', color: '#dc3545', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <ShieldCheck size={32} />
                  </div>
                  <h3 style={{ fontSize: 20, color: '#dc3545', marginBottom: 8 }}>Payment Failed</h3>
                  <p style={{ color: '#6c757d', marginBottom: 24 }}>The Visa/Mastercard transaction was declined by your bank. Please try using a Mobile Financial Service (MFS) like bKash, Nagad, or Rocket.</p>
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setPaymentStep(1)}>Try Another Method</button>
                </div>
              )}
            </div>
            
            <div style={{ background: '#f8f9fa', padding: '12px', textAlign: 'center', fontSize: 11, color: '#adb5bd', borderTop: '1px solid #e9ecef' }}>
              Secured by SSLCOMMERZ
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
