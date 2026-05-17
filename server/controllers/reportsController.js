const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const ExcelJS = require('exceljs');

const buildDateFilter = (dateFrom, dateTo, field = 'createdAt') => {
  if (!dateFrom && !dateTo) return {};
  const filter = {};
  if (dateFrom) filter.gte = new Date(dateFrom);
  if (dateTo) filter.lte = new Date(dateTo);
  return { [field]: filter };
};

const writeExcel = async (res, sheetName, columns, rows, filename) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.columns = columns;
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4F72' } };
  rows.forEach(r => ws.addRow(r));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
  await wb.xlsx.write(res);
  res.end();
};

const purchaseReport = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo, supplierId, status } = req.query;
  const where = { ...buildDateFilter(dateFrom, dateTo, 'poDate'), ...(supplierId && { supplierId }), ...(status && { status }) };
  const [orders, totals] = await Promise.all([
    prisma.purchaseOrder.findMany({ where, include: { supplier: { select: { name: true } } }, orderBy: { poDate: 'desc' } }),
    prisma.purchaseOrder.aggregate({ where, _sum: { totalAmount: true }, _count: true }),
  ]);
  if (req.query.export === 'excel') {
    return writeExcel(res, 'Purchase Report',
      [{ header: 'PO Number', key: 'poNumber', width: 16 }, { header: 'Supplier', key: 'supplier', width: 25 }, { header: 'Date', key: 'poDate', width: 14 }, { header: 'Status', key: 'status', width: 14 }, { header: 'Currency', key: 'currency', width: 10 }, { header: 'Amount', key: 'totalAmount', width: 14 }],
      orders.map(o => ({ ...o, supplier: o.supplier.name, poDate: new Date(o.poDate).toLocaleDateString() })),
      'purchase-report.xlsx'
    );
  }
  res.json({ success: true, data: orders, summary: { total: totals._sum.totalAmount || 0, count: totals._count } });
});

const salesReport = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo, customerId, status } = req.query;
  const where = { ...buildDateFilter(dateFrom, dateTo, 'soDate'), ...(customerId && { customerId }), ...(status && { status }) };
  const [orders, totals] = await Promise.all([
    prisma.salesOrder.findMany({ where, include: { customer: { select: { companyName: true } } }, orderBy: { soDate: 'desc' } }),
    prisma.salesOrder.aggregate({ where, _sum: { netAmount: true }, _count: true }),
  ]);
  if (req.query.export === 'excel') {
    return writeExcel(res, 'Sales Report',
      [{ header: 'SO Number', key: 'soNumber', width: 16 }, { header: 'Customer', key: 'customer', width: 28 }, { header: 'Date', key: 'soDate', width: 14 }, { header: 'Status', key: 'status', width: 16 }, { header: 'Net Amount (BDT)', key: 'netAmount', width: 16 }],
      orders.map(o => ({ ...o, customer: o.customer.companyName, soDate: new Date(o.soDate).toLocaleDateString() })),
      'sales-report.xlsx'
    );
  }
  res.json({ success: true, data: orders, summary: { total: totals._sum.netAmount || 0, count: totals._count } });
});

const inventoryReport = asyncHandler(async (req, res) => {
  const skus = await prisma.fabricSKU.findMany({ where: { isActive: true }, orderBy: { category: 'asc' } });
  const enriched = skus.map(s => ({ ...s, stockValue: s.currentStock * (s.costPrice || 0), isLowStock: s.currentStock <= s.minStockLevel }));
  const totalValue = enriched.reduce((sum, s) => sum + s.stockValue, 0);
  res.json({ success: true, data: enriched, summary: { totalSKUs: skus.length, totalValueUSD: totalValue, lowStockCount: enriched.filter(s => s.isLowStock).length } });
});

const lcStatusReport = asyncHandler(async (req, res) => {
  const lcs = await prisma.lCRecord.findMany({ include: { supplier: { select: { name: true } }, purchaseOrder: { select: { poNumber: true } } }, orderBy: { expiryDate: 'asc' } });
  const today = new Date();
  res.json({ success: true, data: lcs.map(lc => ({ ...lc, daysRemaining: Math.ceil((new Date(lc.expiryDate) - today) / 86400000) })) });
});

const customerOutstandingReport = asyncHandler(async (req, res) => {
  const customers = await prisma.customer.findMany({ where: { isDeleted: false }, select: { id: true, code: true, companyName: true, creditLimit: true, salesOrders: { select: { invoices: { select: { totalAmount: true, paidAmount: true, status: true } } } } } });
  const report = customers.map(c => {
    const allInvoices = c.salesOrders.flatMap(so => so.invoices).filter(i => ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'].includes(i.status));
    const totalOutstanding = allInvoices.reduce((sum, i) => sum + (i.totalAmount - i.paidAmount), 0);
    return { id: c.id, code: c.code, companyName: c.companyName, creditLimit: c.creditLimit, totalOutstanding, invoiceCount: allInvoices.length };
  }).filter(c => c.totalOutstanding > 0);
  res.json({ success: true, data: report });
});

const supplierPaymentReport = asyncHandler(async (req, res) => {
  const payments = await prisma.supplierPayment.findMany({ include: { supplier: { select: { name: true, code: true } }, lc: { select: { lcNumber: true } } }, orderBy: { paymentDate: 'desc' } });
  const totalUSD = payments.reduce((sum, p) => sum + p.amountUsd, 0);
  res.json({ success: true, data: payments, summary: { totalUSD } });
});

const profitLossReport = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;
  const [revenue, cogs] = await Promise.all([
    prisma.salesOrder.aggregate({ where: { ...buildDateFilter(dateFrom, dateTo, 'soDate'), status: { in: ['DELIVERED', 'COMPLETED'] } }, _sum: { netAmount: true } }),
    prisma.purchaseOrder.aggregate({ where: buildDateFilter(dateFrom, dateTo, 'poDate'), _sum: { totalAmount: true } }),
  ]);
  const r = revenue._sum.netAmount || 0, c = cogs._sum.totalAmount || 0;
  res.json({ success: true, data: { revenue: r, cogs: c, grossProfit: r - c, grossMargin: r > 0 ? ((r - c) / r * 100).toFixed(2) : 0 } });
});

const topCustomersReport = asyncHandler(async (req, res) => {
  const top = await prisma.salesOrder.groupBy({ by: ['customerId'], where: { status: { in: ['DELIVERED', 'COMPLETED'] } }, _sum: { netAmount: true }, _count: true, orderBy: { _sum: { netAmount: 'desc' } }, take: 10 });
  const enriched = await Promise.all(top.map(async t => ({ ...await prisma.customer.findUnique({ where: { id: t.customerId }, select: { companyName: true, code: true } }), revenue: t._sum.netAmount, orderCount: t._count })));
  res.json({ success: true, data: enriched });
});

const topSuppliersReport = asyncHandler(async (req, res) => {
  const top = await prisma.purchaseOrder.groupBy({ by: ['supplierId'], _sum: { totalAmount: true }, _count: true, orderBy: { _sum: { totalAmount: 'desc' } }, take: 10 });
  const enriched = await Promise.all(top.map(async t => ({ ...await prisma.supplier.findUnique({ where: { id: t.supplierId }, select: { name: true, code: true } }), totalPurchased: t._sum.totalAmount, orderCount: t._count })));
  res.json({ success: true, data: enriched });
});

const activityReport = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo, userId, module } = req.query;
  const where = { ...buildDateFilter(dateFrom, dateTo), ...(userId && { userId }), ...(module && { module: { contains: module, mode: 'insensitive' } }) };
  const logs = await prisma.activityLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200, include: { user: { select: { name: true, role: true } } } });
  res.json({ success: true, data: logs });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const sales = await prisma.salesOrder.aggregate({
    where: { createdById: req.user.id, soDate: { gte: startOfMonth } },
    _sum: { netAmount: true }
  });
  const totalRevenue = sales._sum.netAmount || 0;
  const totalProfit = totalRevenue * 0.15; // Mock 15% profit for employee reports
  res.json({ totalRevenue, totalExpenses: 0, totalProfit });
});

const getMySubmissions = asyncHandler(async (req, res) => {
  const reports = await prisma.employeeReport.findMany({
    where: { userId: req.user.id },
    orderBy: { submittedAt: 'desc' }
  });
  res.json(reports.map(r => ({
    id: r.id,
    report_month: r.reportMonth,
    submitted_at: r.submittedAt,
    total_sales: r.totalSales,
    net_profit: r.netProfit,
    status: r.status,
    admin_notes: r.adminNotes
  })));
});

const submitReport = asyncHandler(async (req, res) => {
  const { report_month, total_sales, total_expenses, net_profit } = req.body;
  const report = await prisma.employeeReport.create({
    data: {
      userId: req.user.id,
      reportMonth: report_month,
      totalSales: parseFloat(total_sales),
      totalExpenses: parseFloat(total_expenses),
      netProfit: parseFloat(net_profit),
      status: 'Submitted'
    }
  });
  res.json({ success: true, data: report });
});

const getReviewQueue = asyncHandler(async (req, res) => {
  const reports = await prisma.employeeReport.findMany({
    orderBy: { submittedAt: 'desc' },
    include: { user: { select: { name: true, email: true } } }
  });
  res.json(reports.map(r => ({
    id: r.id,
    employee_username: r.user.name || r.user.email,
    report_month: r.reportMonth,
    total_sales: r.totalSales,
    net_profit: r.netProfit,
    status: r.status,
    admin_notes: r.adminNotes
  })));
});

const updateReportStatus = asyncHandler(async (req, res) => {
  const { report_id, status, admin_notes } = req.body;
  const report = await prisma.employeeReport.update({
    where: { id: report_id },
    data: { status, adminNotes: admin_notes }
  });
  res.json({ success: true, data: report });
});

module.exports = { purchaseReport, salesReport, inventoryReport, lcStatusReport, customerOutstandingReport, supplierPaymentReport, profitLossReport, topCustomersReport, topSuppliersReport, activityReport, getDashboardStats, getMySubmissions, submitReport, getReviewQueue, updateReportStatus };
