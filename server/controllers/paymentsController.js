const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');

const getCustomerPayments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, customerId, dateFrom, dateTo } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = { ...(customerId && { customerId }), ...(dateFrom && { paymentDate: { gte: new Date(dateFrom) } }), ...(dateTo && { paymentDate: { lte: new Date(dateTo) } }) };
  const [payments, total] = await Promise.all([
    prisma.customerPayment.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { customer: { select: { companyName: true, code: true } }, invoice: { select: { invoiceNumber: true } }, createdBy: { select: { name: true } } } }),
    prisma.customerPayment.count({ where }),
  ]);
  res.json({ success: true, data: payments, pagination: { page: parseInt(page), total } });
});

const recordCustomerPayment = asyncHandler(async (req, res) => {
  const { customerId, invoiceId, salesOrderId, paymentDate, amount, method, reference, bankAccount, notes } = req.body;
  if (!customerId || !paymentDate || !amount || !method) return res.status(400).json({ success: false, message: 'Customer, date, amount, and method required.' });

  const payment = await prisma.$transaction(async (tx) => {
    const pay = await tx.customerPayment.create({
      data: { customerId, invoiceId: invoiceId || null, salesOrderId: salesOrderId || null, paymentDate: new Date(paymentDate), amount: parseFloat(amount), method, reference, bankAccount, notes, createdById: req.user.id },
    });
    // Update invoice if linked
    if (invoiceId) {
      const inv = await tx.invoice.findUnique({ where: { id: invoiceId } });
      const newPaid = (inv.paidAmount || 0) + parseFloat(amount);
      const newStatus = newPaid >= inv.totalAmount ? 'PAID' : 'PARTIALLY_PAID';
      await tx.invoice.update({ where: { id: invoiceId }, data: { paidAmount: newPaid, status: newStatus } });
    }
    return pay;
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Recorded customer payment: ${amount} via ${method}`, module: 'Customer Payments', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: payment, message: 'Payment recorded.' });
});

const getAgingReport = asyncHandler(async (req, res) => {
  const today = new Date();
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } },
    include: { salesOrder: { include: { customer: { select: { companyName: true, code: true } } } } },
  });

  const aging = { '0-30': [], '31-60': [], '61-90': [], '90+': [] };
  invoices.forEach(inv => {
    const days = Math.ceil((today - new Date(inv.dueDate)) / 86400000);
    const outstanding = inv.totalAmount - inv.paidAmount;
    const entry = { invoiceNumber: inv.invoiceNumber, customer: inv.salesOrder.customer.companyName, daysOverdue: days, outstanding };
    if (days <= 30) aging['0-30'].push(entry);
    else if (days <= 60) aging['31-60'].push(entry);
    else if (days <= 90) aging['61-90'].push(entry);
    else aging['90+'].push(entry);
  });
  res.json({ success: true, data: aging });
});

const getOutstanding = asyncHandler(async (req, res) => {
  const result = await prisma.invoice.aggregate({ where: { status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } }, _sum: { totalAmount: true, paidAmount: true } });
  const total = (result._sum.totalAmount || 0) - (result._sum.paidAmount || 0);
  const overdue = await prisma.invoice.count({ where: { status: 'OVERDUE', dueDate: { lt: new Date() } } });
  // Auto mark overdue
  await prisma.invoice.updateMany({ where: { status: 'UNPAID', dueDate: { lt: new Date() } }, data: { status: 'OVERDUE' } });
  res.json({ success: true, data: { totalOutstanding: total, overdueCount: overdue } });
});

const getSupplierPayments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, supplierId } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = { ...(supplierId && { supplierId }) };
  const [payments, total] = await Promise.all([
    prisma.supplierPayment.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { supplier: { select: { name: true, code: true } }, lc: { select: { lcNumber: true } }, createdBy: { select: { name: true } } } }),
    prisma.supplierPayment.count({ where }),
  ]);
  res.json({ success: true, data: payments, pagination: { page: parseInt(page), total } });
});

const recordSupplierPayment = asyncHandler(async (req, res) => {
  const { supplierId, lcId, paymentType, amountUsd, amountBdt, paymentDate, beneficiaryBank, swiftCode, bankReference, notes } = req.body;
  if (!supplierId || !paymentType || !amountUsd || !paymentDate) return res.status(400).json({ success: false, message: 'Supplier, type, amount, date required.' });
  const payment = await prisma.supplierPayment.create({
    data: { supplierId, lcId: lcId || null, paymentType, amountUsd: parseFloat(amountUsd), amountBdt: amountBdt ? parseFloat(amountBdt) : null, paymentDate: new Date(paymentDate), beneficiaryBank, swiftCode, bankReference, proofDocUrl: req.file ? `/uploads/payment-proofs/${req.file.filename}` : null, notes, createdById: req.user.id },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Recorded supplier payment: USD ${amountUsd} to ${supplierId}`, module: 'Supplier Payments', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: payment, message: 'Supplier payment recorded.' });
});

const getInvoices = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, customerId } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = { ...(status && { status }), ...(customerId && { salesOrder: { customerId } }) };
  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { salesOrder: { include: { customer: { select: { companyName: true, code: true } } } }, payments: true } }),
    prisma.invoice.count({ where }),
  ]);
  res.json({ success: true, data: invoices, pagination: { page: parseInt(page), total } });
});

const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id }, include: { salesOrder: { include: { customer: true, items: { include: { fabricSku: true } } } }, payments: true } });
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found.' });
  res.json({ success: true, data: invoice });
});

const updateInvoiceStatus = asyncHandler(async (req, res) => {
  const invoice = await prisma.invoice.update({ where: { id: req.params.id }, data: { status: req.body.status } });
  res.json({ success: true, data: invoice });
});

module.exports = { getCustomerPayments, recordCustomerPayment, getAgingReport, getOutstanding, getSupplierPayments, recordSupplierPayment, getInvoices, getInvoice, updateInvoiceStatus };
