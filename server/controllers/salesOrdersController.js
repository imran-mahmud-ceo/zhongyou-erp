const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, customerId, search, dateFrom, dateTo } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = {
    ...(status && { status }), ...(customerId && { customerId }),
    ...(search && { OR: [{ soNumber: { contains: search, mode: 'insensitive' } }, { customer: { companyName: { contains: search, mode: 'insensitive' } } }] }),
    ...(dateFrom && { soDate: { gte: new Date(dateFrom) } }),
    ...(dateTo && { soDate: { lte: new Date(dateTo) } }),
    // Sales officers see only their own SOs
    ...(req.user.role === 'sales_officer' && { createdById: req.user.id }),
  };
  const [orders, total] = await Promise.all([
    prisma.salesOrder.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { customer: { select: { companyName: true, code: true } }, createdBy: { select: { name: true } }, approvedBy: { select: { name: true } }, _count: { select: { items: true } } } }),
    prisma.salesOrder.count({ where }),
  ]);
  res.json({ success: true, data: orders, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getOne = asyncHandler(async (req, res) => {
  const so = await prisma.salesOrder.findUnique({
    where: { id: req.params.id },
    include: { customer: true, items: { include: { fabricSku: true } }, invoices: { include: { payments: true } }, createdBy: { select: { name: true } }, approvedBy: { select: { name: true } } },
  });
  if (!so) return res.status(404).json({ success: false, message: 'Sales Order not found.' });
  res.json({ success: true, data: so });
});

const create = asyncHandler(async (req, res) => {
  const { customerId, soDate, expectedDelivery, deliveryAddress, paymentTerms, specialInstructions, internalNotes, items, discountAmount, vatAmount } = req.body;
  if (!customerId || !soDate || !expectedDelivery || !items?.length) return res.status(400).json({ success: false, message: 'Customer, dates, and items required.' });

  const parsedItems = typeof items === 'string' ? JSON.parse(items) : items;

  // Check stock availability for all items
  for (const item of parsedItems) {
    const sku = await prisma.fabricSKU.findUnique({ where: { id: item.fabricSkuId } });
    if (!sku) return res.status(400).json({ success: false, message: `SKU not found: ${item.fabricSkuId}` });
    if (sku.currentStock < parseFloat(item.quantity)) return res.status(400).json({ success: false, message: `Insufficient stock for ${sku.name}. Available: ${sku.currentStock} ${sku.unit}.` });
  }

  // Check customer credit limit
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  const outstanding = await prisma.invoice.aggregate({ where: { salesOrder: { customerId }, status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } }, _sum: { totalAmount: true, paidAmount: true } });
  const outstandingAmount = (outstanding._sum.totalAmount || 0) - (outstanding._sum.paidAmount || 0);

  const totalAmount = parsedItems.reduce((sum, i) => sum + (parseFloat(i.quantity) * parseFloat(i.unitPrice) * (1 - (parseFloat(i.discount) || 0) / 100)), 0);
  const netAmount = totalAmount - (parseFloat(discountAmount) || 0) + (parseFloat(vatAmount) || 0);

  if (customer.creditLimit > 0 && (outstandingAmount + netAmount) > customer.creditLimit) {
    return res.status(400).json({ success: false, message: `Credit limit exceeded. Outstanding: ${outstandingAmount.toFixed(2)}, Limit: ${customer.creditLimit}`, warning: true });
  }

  const soNumber = await generateNumber('SO');
  const so = await prisma.salesOrder.create({
    data: {
      soNumber, customerId, soDate: new Date(soDate), expectedDelivery: new Date(expectedDelivery),
      deliveryAddress, paymentTerms: paymentTerms || customer.paymentTerms,
      specialInstructions, internalNotes,
      totalAmount, discountAmount: parseFloat(discountAmount) || 0, vatAmount: parseFloat(vatAmount) || 0, netAmount,
      createdById: req.user.id,
      items: { create: parsedItems.map(i => ({ fabricSkuId: i.fabricSkuId, quantity: parseFloat(i.quantity), unitPrice: parseFloat(i.unitPrice), discount: parseFloat(i.discount) || 0, totalPrice: parseFloat(i.quantity) * parseFloat(i.unitPrice) * (1 - (parseFloat(i.discount) || 0) / 100) })) },
    },
    include: { items: true, customer: true },
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created SO: ${soNumber}`, module: 'Sales Orders', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: so, message: `Sales Order ${soNumber} created.` });
});

const update = asyncHandler(async (req, res) => {
  const existing = await prisma.salesOrder.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, message: 'SO not found.' });
  if (!['DRAFT', 'CONFIRMED'].includes(existing.status)) return res.status(400).json({ success: false, message: 'Only Draft or Confirmed SOs can be edited.' });
  const { soDate, expectedDelivery, deliveryAddress, paymentTerms, specialInstructions, internalNotes, items, discountAmount, vatAmount } = req.body;
  const parsedItems = typeof items === 'string' ? JSON.parse(items) : items;
  const totalAmount = parsedItems ? parsedItems.reduce((sum, i) => sum + parseFloat(i.quantity) * parseFloat(i.unitPrice) * (1 - (parseFloat(i.discount) || 0) / 100), 0) : existing.totalAmount;
  const netAmount = totalAmount - (parseFloat(discountAmount) || 0) + (parseFloat(vatAmount) || 0);
  const so = await prisma.salesOrder.update({
    where: { id: req.params.id },
    data: { soDate: soDate ? new Date(soDate) : undefined, expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : undefined, deliveryAddress, paymentTerms, specialInstructions, internalNotes, totalAmount, discountAmount: parseFloat(discountAmount) || 0, vatAmount: parseFloat(vatAmount) || 0, netAmount, ...(parsedItems && { items: { deleteMany: {}, create: parsedItems.map(i => ({ fabricSkuId: i.fabricSkuId, quantity: parseFloat(i.quantity), unitPrice: parseFloat(i.unitPrice), discount: parseFloat(i.discount) || 0, totalPrice: parseFloat(i.quantity) * parseFloat(i.unitPrice) * (1 - (parseFloat(i.discount) || 0) / 100) })) } }) },
    include: { items: true },
  });
  res.json({ success: true, data: so, message: 'SO updated.' });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const so = await prisma.salesOrder.findUnique({ where: { id: req.params.id }, include: { items: { include: { fabricSku: true } } } });
  if (!so) return res.status(404).json({ success: false, message: 'SO not found.' });

  // When delivered: deduct stock
  if (status === 'DELIVERED' && so.status !== 'DELIVERED') {
    await prisma.$transaction(async (tx) => {
      for (const item of so.items) {
        const sku = await tx.fabricSKU.findUnique({ where: { id: item.fabricSkuId } });
        if (sku.currentStock < item.quantity) throw new Error(`Insufficient stock for ${sku.name}`);
        const newBalance = sku.currentStock - item.quantity;
        await tx.fabricSKU.update({ where: { id: item.fabricSkuId }, data: { currentStock: newBalance } });
        await tx.stockLedger.create({ data: { fabricSkuId: item.fabricSkuId, txType: 'ISSUE', reference: so.soNumber, qtyIn: 0, qtyOut: item.quantity, balance: newBalance, notes: `Issued for SO ${so.soNumber}`, createdById: req.user.id } });
      }
      await tx.salesOrder.update({ where: { id: req.params.id }, data: { status, deliveredAt: new Date() } });
    });
  } else {
    await prisma.salesOrder.update({ where: { id: req.params.id }, data: { status } });
  }

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Updated SO ${so.soNumber} to ${status}`, module: 'Sales Orders', ipAddress: req.ip } });
  res.json({ success: true, message: `SO status updated to ${status}.` });
});

const approve = asyncHandler(async (req, res) => {
  const so = await prisma.salesOrder.update({ where: { id: req.params.id }, data: { approvedById: req.user.id, status: 'CONFIRMED' }, include: { customer: true } });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Approved SO: ${so.soNumber}`, module: 'Sales Orders', ipAddress: req.ip } });
  res.json({ success: true, data: so, message: `SO ${so.soNumber} approved.` });
});

const generateInvoice = asyncHandler(async (req, res) => {
  const so = await prisma.salesOrder.findUnique({ where: { id: req.params.id }, include: { customer: true, invoices: true } });
  if (!so) return res.status(404).json({ success: false, message: 'SO not found.' });
  if (so.invoices.length > 0) return res.status(400).json({ success: false, message: 'Invoice already exists for this order.' });

  const invoiceNumber = await generateNumber('INV');
  const dueDate = new Date();
  const terms = so.paymentTerms?.match(/\d+/);
  dueDate.setDate(dueDate.getDate() + (terms ? parseInt(terms[0]) : 30));

  const invoice = await prisma.invoice.create({
    data: { invoiceNumber, salesOrderId: so.id, invoiceDate: new Date(), dueDate, totalAmount: so.netAmount, status: 'UNPAID' },
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Generated Invoice ${invoiceNumber} for SO ${so.soNumber}`, module: 'Sales Orders', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: invoice, message: `Invoice ${invoiceNumber} generated.` });
});

const downloadInvoicePDF = asyncHandler(async (req, res) => {
  res.json({ success: false, message: 'PDF generation requires Puppeteer. Configure CHROMIUM_PATH in .env to enable.' });
});

const downloadChallan = asyncHandler(async (req, res) => {
  res.json({ success: false, message: 'Delivery challan PDF - configure Puppeteer to enable.' });
});

const deleteSO = asyncHandler(async (req, res) => {
  const so = await prisma.salesOrder.findUnique({ where: { id: req.params.id } });
  if (!so) return res.status(404).json({ success: false, message: 'SO not found.' });
  if (so.status !== 'DRAFT') return res.status(400).json({ success: false, message: 'Only Draft SOs can be deleted.' });
  await prisma.salesOrder.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Sales Order deleted.' });
});

const submitSO = asyncHandler(async (req, res) => {
  const existing = await prisma.salesOrder.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, message: 'SO not found.' });
  if (existing.status !== 'DRAFT') return res.status(400).json({ success: false, message: 'Only Draft SOs can be processed.' });
  
  const so = await prisma.salesOrder.update({
    where: { id: req.params.id },
    data: { status: 'CONFIRMED', approvedById: req.user.id }
  });
  
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Approved SO: ${so.soNumber} and Reported to Accounts`, module: 'Sales Orders', ipAddress: req.ip } });
  res.json({ success: true, data: so, message: `Sales Order ${so.soNumber} approved & reported.` });
});

module.exports = { getAll, getOne, create, update, updateStatus, approve, generateInvoice, downloadInvoicePDF, downloadChallan, delete: deleteSO, submit: submitSO };
