import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import LoginPage from './pages/LoginPage'
import AppLayout from './components/Layout/AppLayout'
import DashboardPage from './pages/DashboardPage'
import InventoryPage from './pages/InventoryPage'
import SuppliersPage from './pages/SuppliersPage'
import CustomersPage from './pages/CustomersPage'
import SalesPage from './pages/SalesPage'
import UsersPage from './pages/UsersPage'
import PublicPaymentPage from './pages/PublicPaymentPage'
import PurchaseOrdersPage from './pages/PurchaseOrdersPage'
import LCTrackingPage from './pages/LCTrackingPage'
import PaymentsPage from './pages/PaymentsPage'
import ReportsPage from './pages/ReportsPage'
import EmployeeReportsPage from './pages/EmployeeReportsPage'
import AccountsReviewPage from './pages/AccountsReviewPage'
import AccountingPage from './pages/AccountingPage'
import CustomerPortalPage from './pages/CustomerPortalPage'
import { ShieldAlert } from 'lucide-react'

const ROLE_ACCESS = {
  '/purchase-orders': ['purchase_officer'],
  '/lc-tracking': ['admin'],
  '/payments': ['admin', 'accountant'],
  '/reports': ['admin'],
  '/my-reports': ['sales_officer'],
  '/review-queue': ['admin', 'accountant'],
  '/accounting': ['admin', 'accountant'],
  '/customer-portal': ['customer'],
  '/inventory': ['inventory_manager', 'purchase_officer', 'sales_officer'],
  '/suppliers': ['admin', 'purchase_officer'],
  '/customers': ['admin', 'sales_officer'],
  '/sales': ['admin', 'sales_officer'],
  '/users': ['admin'],
}

function RoleRoute({ path, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />

  const allowedRoles = ROLE_ACCESS[path]
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <ShieldAlert size={64} color="var(--danger)" style={{ marginBottom: 16 }} />
        <h2 style={{ fontSize: 24, color: 'var(--text-primary)', marginBottom: 8 }}>403 Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Your role ({user.role}) does not have permission to view this page.</p>
      </div>
    )
  }
  return children
}

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/pay/:orderId" element={<PublicPaymentPage />} />
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />

        {/* Protected ERP Routes */}
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="purchase-orders" element={<RoleRoute path="/purchase-orders"><PurchaseOrdersPage /></RoleRoute>} />
          <Route path="lc-tracking" element={<RoleRoute path="/lc-tracking"><LCTrackingPage /></RoleRoute>} />
          <Route path="payments" element={<RoleRoute path="/payments"><PaymentsPage /></RoleRoute>} />
          <Route path="reports" element={<RoleRoute path="/reports"><ReportsPage /></RoleRoute>} />
          <Route path="my-reports" element={<RoleRoute path="/my-reports"><EmployeeReportsPage /></RoleRoute>} />
          <Route path="review-queue" element={<RoleRoute path="/review-queue"><AccountsReviewPage /></RoleRoute>} />
          <Route path="accounting" element={<RoleRoute path="/accounting"><AccountingPage /></RoleRoute>} />
          <Route path="customer-portal" element={<RoleRoute path="/customer-portal"><CustomerPortalPage /></RoleRoute>} />
          <Route path="inventory" element={<RoleRoute path="/inventory"><InventoryPage /></RoleRoute>} />
          <Route path="suppliers" element={<RoleRoute path="/suppliers"><SuppliersPage /></RoleRoute>} />
          <Route path="customers" element={<RoleRoute path="/customers"><CustomersPage /></RoleRoute>} />
          <Route path="sales" element={<RoleRoute path="/sales"><SalesPage /></RoleRoute>} />
          <Route path="users" element={<RoleRoute path="/users"><UsersPage /></RoleRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
