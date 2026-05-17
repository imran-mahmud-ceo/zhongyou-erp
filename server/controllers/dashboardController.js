const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');

const getSummary = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [suppliers, activePOs, customers, activeLCs, lowStockItems, monthlyRevenue, pendingInvoices] = await Promise.all([
    prisma.supplier.count({ where: { isDeleted: false, status: 'ACTIVE' } }),
    prisma.purchaseOrder.count({ where: { status: { in: ['SENT', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED'] } } }),
    prisma.customer.count({ where: { isDeleted: false, status: 'ACTIVE' } }),
    prisma.lCRecord.count({ where: { status: 'ACTIVE' } }),
    prisma.fabricSKU.findMany({ where: { isActive: true }, select: { currentStock: true, minStockLevel: true } }),
    prisma.salesOrder.aggregate({ where: { status: { in: ['DELIVERED', 'COMPLETED'] }, deliveredAt: { gte: startOfMonth } }, _sum: { netAmount: true } }),
    prisma.invoice.aggregate({ where: { status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } }, _sum: { totalAmount: true, paidAmount: true } }),
  ]);

  const lowStockCount = lowStockItems.filter(s => s.currentStock <= s.minStockLevel).length;
  const pendingPayments = (pendingInvoices._sum.totalAmount || 0) - (pendingInvoices._sum.paidAmount || 0);

  // Role-filtered response
  const data = { revenueThisMonth: monthlyRevenue._sum.netAmount || 0, pendingPayments };
  if (['super_admin', 'admin', 'inventory_manager'].includes(role)) Object.assign(data, { suppliers, activePOs, customers, activeLCs, lowStockCount });
  if (['purchase_officer'].includes(role)) Object.assign(data, { suppliers, activePOs, activeLCs });
  if (['sales_officer'].includes(role)) Object.assign(data, { customers });

  res.json({ success: true, data });
});

const getMonthlySalesVsPurchase = asyncHandler(async (req, res) => {
  const months = 6;
  const results = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const label = start.toLocaleString('default', { month: 'short', year: 'numeric' });
    const [sales, purchase] = await Promise.all([
      prisma.salesOrder.aggregate({ where: { soDate: { gte: start, lte: end } }, _sum: { netAmount: true } }),
      prisma.purchaseOrder.aggregate({ where: { poDate: { gte: start, lte: end } }, _sum: { totalAmount: true } }),
    ]);
    results.push({ month: label, sales: sales._sum.netAmount || 0, purchase: purchase._sum.totalAmount || 0 });
  }
  res.json({ success: true, data: results });
});

const getTopCustomers = asyncHandler(async (req, res) => {
  const customers = await prisma.salesOrder.groupBy({
    by: ['customerId'],
    where: { status: { in: ['DELIVERED', 'COMPLETED'] } },
    _sum: { netAmount: true },
    orderBy: { _sum: { netAmount: 'desc' } },
    take: 5,
  });
  const enriched = await Promise.all(customers.map(async c => {
    const customer = await prisma.customer.findUnique({ where: { id: c.customerId }, select: { companyName: true, code: true } });
    return { ...customer, revenue: c._sum.netAmount };
  }));
  res.json({ success: true, data: enriched });
});

const getInventoryByCategory = asyncHandler(async (req, res) => {
  const skus = await prisma.fabricSKU.findMany({ where: { isActive: true }, select: { category: true, currentStock: true, costPrice: true } });
  const byCategory = {};
  skus.forEach(s => {
    if (!byCategory[s.category]) byCategory[s.category] = { count: 0, totalStock: 0, totalValue: 0 };
    byCategory[s.category].count++;
    byCategory[s.category].totalStock += s.currentStock;
    byCategory[s.category].totalValue += s.currentStock * (s.costPrice || 0);
  });
  const data = Object.entries(byCategory).map(([category, vals]) => ({ category, ...vals }));
  res.json({ success: true, data });
});

const getAlerts = asyncHandler(async (req, res) => {
  const today = new Date();
  const in7Days = new Date(); in7Days.setDate(today.getDate() + 7);

  const [expiringLCs, lowStockItems, overdueInvoices] = await Promise.all([
    prisma.lCRecord.findMany({ where: { status: 'ACTIVE', expiryDate: { lte: in7Days, gte: today } }, include: { supplier: { select: { name: true } } }, orderBy: { expiryDate: 'asc' } }),
    prisma.fabricSKU.findMany({ where: { isActive: true } }).then(skus => skus.filter(s => s.currentStock <= s.minStockLevel)),
    prisma.invoice.findMany({ where: { status: { in: ['UNPAID', 'OVERDUE'] }, dueDate: { lt: today } }, include: { salesOrder: { include: { customer: { select: { companyName: true } } } } }, take: 10 }),
  ]);

  res.json({
    success: true,
    data: {
      expiringLCs: expiringLCs.map(lc => ({ id: lc.id, lcNumber: lc.lcNumber, supplier: lc.supplier.name, expiryDate: lc.expiryDate, daysRemaining: Math.ceil((new Date(lc.expiryDate) - today) / 86400000) })),
      lowStockItems: lowStockItems.slice(0, 10),
      overdueInvoices: overdueInvoices.map(inv => ({ id: inv.id, invoiceNumber: inv.invoiceNumber, customer: inv.salesOrder.customer.companyName, amount: inv.totalAmount - inv.paidAmount, daysOverdue: Math.ceil((today - new Date(inv.dueDate)) / 86400000) })),
    },
  });
});

const getRecentActivity = asyncHandler(async (req, res) => {
  const logs = await prisma.activityLog.findMany({ take: 10, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, avatar: true, role: true } } } });
  res.json({ success: true, data: logs });
});

module.exports = { getSummary, getMonthlySalesVsPurchase, getTopCustomers, getInventoryByCategory, getAlerts, getRecentActivity };
