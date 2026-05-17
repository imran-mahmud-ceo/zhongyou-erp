const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, supplierId } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const today = new Date();
  await prisma.lCRecord.updateMany({ where: { expiryDate: { lt: today }, status: 'ACTIVE' }, data: { status: 'EXPIRED' } });
  const where = { ...(status && { status }), ...(supplierId && { supplierId }) };
  const [lcs, total] = await Promise.all([
    prisma.lCRecord.findMany({ where, skip, take: parseInt(limit), orderBy: { expiryDate: 'asc' }, include: { supplier: { select: { name: true, code: true } }, purchaseOrder: { select: { poNumber: true } } } }),
    prisma.lCRecord.count({ where }),
  ]);
  const enriched = lcs.map(lc => ({ ...lc, daysRemaining: Math.ceil((new Date(lc.expiryDate) - today) / 86400000) }));
  res.json({ success: true, data: enriched, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getOne = asyncHandler(async (req, res) => {
  const lc = await prisma.lCRecord.findUnique({
    where: { id: req.params.id },
    include: { supplier: true, purchaseOrder: { include: { items: true } }, amendments: { orderBy: { amendDate: 'desc' } }, payments: true },
  });
  if (!lc) return res.status(404).json({ success: false, message: 'LC not found.' });
  res.json({ success: true, data: { ...lc, daysRemaining: Math.ceil((new Date(lc.expiryDate) - new Date()) / 86400000) } });
});

const create = asyncHandler(async (req, res) => {
  const { lcNumber, purchaseOrderId, supplierId, issuingBank, beneficiaryBank, amount, currency, issueDate, expiryDate, latestShipmentDate, tolerancePercent, terms, usanceDays, documentsRequired, notes } = req.body;
  if (!lcNumber || !supplierId || !issuingBank || !amount || !issueDate || !expiryDate || !terms) {
    return res.status(400).json({ success: false, message: 'Required fields missing.' });
  }
  const lc = await prisma.lCRecord.create({
    data: {
      lcNumber, supplierId, issuingBank, beneficiaryBank, currency: currency || 'USD',
      amount: parseFloat(amount), issueDate: new Date(issueDate), expiryDate: new Date(expiryDate),
      latestShipmentDate: latestShipmentDate ? new Date(latestShipmentDate) : null,
      tolerancePercent: parseFloat(tolerancePercent) || 5, terms,
      usanceDays: usanceDays ? parseInt(usanceDays) : null,
      documentsRequired: Array.isArray(documentsRequired) ? documentsRequired : [],
      documentUrl: req.file ? `/uploads/lc-documents/${req.file.filename}` : null,
      notes, ...(purchaseOrderId && { purchaseOrderId }),
    },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created LC: ${lcNumber}`, module: 'LC Tracking', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: lc, message: `LC ${lcNumber} created.` });
});

const update = asyncHandler(async (req, res) => {
  const { issuingBank, beneficiaryBank, amount, expiryDate, latestShipmentDate, tolerancePercent, terms, usanceDays, documentsRequired, notes, status } = req.body;
  const lc = await prisma.lCRecord.update({
    where: { id: req.params.id },
    data: { issuingBank, beneficiaryBank, amount: amount ? parseFloat(amount) : undefined, expiryDate: expiryDate ? new Date(expiryDate) : undefined, latestShipmentDate: latestShipmentDate ? new Date(latestShipmentDate) : undefined, tolerancePercent: tolerancePercent ? parseFloat(tolerancePercent) : undefined, terms, usanceDays: usanceDays ? parseInt(usanceDays) : undefined, documentsRequired: Array.isArray(documentsRequired) ? documentsRequired : undefined, documentUrl: req.file ? `/uploads/lc-documents/${req.file.filename}` : undefined, notes, status },
  });
  res.json({ success: true, data: lc, message: 'LC updated.' });
});

const addAmendment = asyncHandler(async (req, res) => {
  const { amendDate, description, newExpiry, newAmount } = req.body;
  const amendment = await prisma.lCAmendment.create({ data: { lcId: req.params.id, amendDate: new Date(amendDate), description, newExpiry: newExpiry ? new Date(newExpiry) : null, newAmount: newAmount ? parseFloat(newAmount) : null } });
  if (newExpiry || newAmount) {
    await prisma.lCRecord.update({ where: { id: req.params.id }, data: { status: 'AMENDED', ...(newExpiry && { expiryDate: new Date(newExpiry) }), ...(newAmount && { amount: parseFloat(newAmount) }) } });
  }
  res.status(201).json({ success: true, data: amendment });
});

const updateStatus = asyncHandler(async (req, res) => {
  const lc = await prisma.lCRecord.update({ where: { id: req.params.id }, data: { status: req.body.status } });
  res.json({ success: true, data: lc });
});

const getExpiring = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() + days);
  const lcs = await prisma.lCRecord.findMany({ where: { status: 'ACTIVE', expiryDate: { lte: cutoff, gte: new Date() } }, include: { supplier: { select: { name: true } } }, orderBy: { expiryDate: 'asc' } });
  res.json({ success: true, data: lcs });
});

const deleteLc = asyncHandler(async (req, res) => {
  await prisma.lCRecord.update({ where: { id: req.params.id }, data: { status: 'CANCELLED' } });
  res.json({ success: true, message: 'LC cancelled.' });
});

module.exports = { getAll, getOne, create, update, addAmendment, updateStatus, getExpiring, delete: deleteLc };
