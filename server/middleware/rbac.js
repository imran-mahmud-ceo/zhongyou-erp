/**
 * rbac.js — Role-Based Access Control Middleware
 * Usage: router.get('/route', authenticate, authorize(['admin','manager']), controller)
 */

/**
 * Authorizes request if user's role is in the allowed list.
 * @param {string[]} roles - Array of allowed role strings
 */
const authorize = (roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated.' });
  }

  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}`
    });
  }

  next();
};

// Pre-defined role groups for convenience
const ROLES = {
  ALL: ['super_admin', 'admin', 'inventory_manager', 'sales_officer', 'purchase_officer', 'accountant'],
  ADMIN_ONLY: ['super_admin', 'admin'],
  ADMIN_INVENTORY: ['super_admin', 'admin', 'inventory_manager'],
  PURCHASE: ['super_admin', 'admin', 'inventory_manager', 'purchase_officer'],
  SALES: ['super_admin', 'admin', 'sales_officer'],
  FINANCE: ['super_admin', 'admin', 'accountant'],
  FINANCE_MANAGER: ['super_admin', 'admin', 'accountant'],
};

module.exports = { authorize, ROLES };
