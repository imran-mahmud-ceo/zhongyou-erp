/**
 * purchaseOrdersController.js — Purchase Order CRUD + Workflow
 */
const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');
const { sendPOEmail } = require('../utils/email');
const fs = require('fs');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, supplierId, search, dateFrom, dateTo } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = {
    ...(status && { status }),
    ...(supplierId && { supplierId }),
    ...(search && { OR: [{ poNumber: { contains: search, mode: 'insensitive' } }, { lcNumber: { contains: search, mode: 'insensitive' } }] }),
    ...(dateFrom && { poDate: { gte: new Date(dateFrom) } }),
    ...(dateTo && { poDate: { lte: new Date(dateTo) } }),
  };
  const [orders, total] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' },
      include: { supplier: { select: { name: true, code: true, email: true } }, createdBy: { select: { name: true } }, approvedBy: { select: { name: true } }, _count: { select: { items: true } } },
    }),
    prisma.purchaseOrder.count({ where }),
  ]);
  res.json({ success: true, data: orders, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getOne = asyncHandler(async (req, res) => {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id: req.params.id },
    include: {
      supplier: true,
      items: true,
      createdBy: { select: { name: true, email: true } },
      approvedBy: { select: { name: true } },
      lcRecord: true,
    },
  });
  if (!po) return res.status(404).json({ success: false, message: 'Purchase Order not found.' });
  res.json({ success: true, data: po });
});

const create = asyncHandler(async (req, res) => {
  const { supplierId, poDate, expectedDelivery, portOfLoading, portOfDischarge, incoterms, currency, exchangeRate, paymentMethod, lcNumber, remarks, items } = req.body;
  if (!supplierId || !poDate || !expectedDelivery || !paymentMethod || !items?.length) {
    return res.status(400).json({ success: false, message: 'Supplier, dates, payment method, and at least one item are required.' });
  }
  const parsedItems = typeof items === 'string' ? JSON.parse(items) : items;
  const totalAmount = parsedItems.reduce((sum, item) => sum + (parseFloat(item.quantity) * parseFloat(item.unitPrice)), 0);
  const poNumber = await generateNumber('PO');

  const po = await prisma.purchaseOrder.create({
    data: {
      poNumber, supplierId, poDate: new Date(poDate), expectedDelivery: new Date(expectedDelivery),
      portOfLoading, portOfDischarge, incoterms, currency: currency || 'USD',
      exchangeRate: parseFloat(exchangeRate) || 1, paymentMethod, lcNumber, remarks,
      totalAmount,
      piDocumentUrl: req.file ? `/uploads/po-documents/${req.file.filename}` : null,
      createdById: req.user.id,
      items: {
        create: parsedItems.map(i => ({
          fabricDesc: i.fabricDesc, composition: i.composition, construction: i.construction,
          width: parseFloat(i.width) || null, gsm: parseFloat(i.gsm) || null, color: i.color,
          quantity: parseFloat(i.quantity), unit: i.unit || 'yards',
          unitPrice: parseFloat(i.unitPrice), totalPrice: parseFloat(i.quantity) * parseFloat(i.unitPrice),
        })),
      },
    },
    include: { items: true, supplier: true },
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created PO: ${poNumber}`, module: 'Purchase Orders', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: po, message: `Purchase Order ${poNumber} created.` });
});

const update = asyncHandler(async (req, res) => {
  const { supplierId, poDate, expectedDelivery, portOfLoading, portOfDischarge, incoterms, currency, exchangeRate, paymentMethod, lcNumber, remarks, items } = req.body;
  const existing = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, message: 'PO not found.' });
  if (!['DRAFT', 'SENT'].includes(existing.status)) {
    return res.status(400).json({ success: false, message: 'Only Draft or Sent POs can be edited.' });
  }
  const parsedItems = typeof items === 'string' ? JSON.parse(items) : items;
  const totalAmount = parsedItems ? parsedItems.reduce((sum, i) => sum + parseFloat(i.quantity) * parseFloat(i.unitPrice), 0) : existing.totalAmount;

  const po = await prisma.purchaseOrder.update({
    where: { id: req.params.id },
    data: {
      supplierId, poDate: poDate ? new Date(poDate) : undefined, expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : undefined,
      portOfLoading, portOfDischarge, incoterms, currency, exchangeRate: parseFloat(exchangeRate) || undefined,
      paymentMethod, lcNumber, remarks, totalAmount,
      piDocumentUrl: req.file ? `/uploads/po-documents/${req.file.filename}` : undefined,
      ...(parsedItems && { items: { deleteMany: {}, create: parsedItems.map(i => ({ fabricDesc: i.fabricDesc, composition: i.composition, construction: i.construction, width: parseFloat(i.width) || null, gsm: parseFloat(i.gsm) || null, color: i.color, quantity: parseFloat(i.quantity), unit: i.unit || 'yards', unitPrice: parseFloat(i.unitPrice), totalPrice: parseFloat(i.quantity) * parseFloat(i.unitPrice) })) } }),
    },
    include: { items: true, supplier: true },
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Updated PO: ${po.poNumber}`, module: 'Purchase Orders', ipAddress: req.ip } });
  res.json({ success: true, data: po, message: 'Purchase Order updated.' });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['DRAFT', 'SENT', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED', 'RECEIVED', 'CANCELLED'];
  if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status.' });

  const po = await prisma.purchaseOrder.update({ where: { id: req.params.id }, data: { status }, include: { supplier: true, items: true } });

  if (status === 'RECEIVED') {
    for (const item of po.items) {
      let sku = await prisma.fabricSKU.findFirst({
        where: { name: item.fabricDesc }
      });
      
      if (!sku) {
        const skuCode = await generateNumber('FAB');
        sku = await prisma.fabricSKU.create({
          data: {
            skuCode,
            name: item.fabricDesc,
            category: 'Imported',
            composition: item.composition,
            construction: item.construction,
            width: item.width,
            gsm: item.gsm,
            color: item.color,
            unit: item.unit || 'yards',
            currentStock: 0,
            costPrice: item.unitPrice,
            sellingPrice: item.unitPrice * 1.2,
          }
        });
      }

      const newBalance = sku.currentStock + item.quantity;
      await prisma.$transaction([
        prisma.fabricSKU.update({ where: { id: sku.id }, data: { currentStock: newBalance } }),
        prisma.stockLedger.create({
          data: {
            fabricSkuId: sku.id,
            txType: 'RECEIPT',
            reference: po.poNumber,
            qtyIn: item.quantity,
            qtyOut: 0,
            balance: newBalance,
            notes: `Auto-injected from PO ${po.poNumber}`,
            createdById: req.user.id
          }
        })
      ]);
    }
  }

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Updated PO ${po.poNumber} status to ${status}`, module: 'Purchase Orders', ipAddress: req.ip } });
  res.json({ success: true, data: po, message: `PO status updated to ${status}.` });
});

const approve = asyncHandler(async (req, res) => {
  const po = await prisma.purchaseOrder.update({
    where: { id: req.params.id },
    data: { approvedById: req.user.id, status: 'SENT' },
    include: { supplier: true },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Approved PO: ${po.poNumber}`, module: 'Purchase Orders', ipAddress: req.ip } });
  res.json({ success: true, data: po, message: `PO ${po.poNumber} approved and marked as Sent.` });
});

const emailSupplier = asyncHandler(async (req, res) => {
  const po = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id }, include: { supplier: true } });
  if (!po) return res.status(404).json({ success: false, message: 'PO not found.' });
  await sendPOEmail(po.supplier.email, po, po.piDocumentUrl ? `${process.cwd()}${po.piDocumentUrl}` : null);
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Emailed PO ${po.poNumber} to ${po.supplier.email}`, module: 'Purchase Orders', ipAddress: req.ip } });
  res.json({ success: true, message: `PO emailed to ${po.supplier.email}.` });
});

const deletePO = asyncHandler(async (req, res) => {
  const po = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id } });
  if (!po) return res.status(404).json({ success: false, message: 'PO not found.' });
  if (po.status !== 'DRAFT') return res.status(400).json({ success: false, message: 'Only Draft POs can be deleted.' });
  await prisma.purchaseOrder.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Purchase Order deleted.' });
});

module.exports = { getAll, getOne, create, update, updateStatus, approve, emailSupplier, delete: deletePO };
