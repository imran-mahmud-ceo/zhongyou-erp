const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, type, status } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = { isDeleted: false, ...(status && { status }), ...(type && { type }), ...(search && { OR: [{ companyName: { contains: search, mode: 'insensitive' } }, { contactPerson: { contains: search, mode: 'insensitive' } }, { code: { contains: search, mode: 'insensitive' } }] }) };
  const [customers, total] = await Promise.all([
    prisma.customer.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { assignedTo: { select: { name: true } }, _count: { select: { salesOrders: true } } } }),
    prisma.customer.count({ where }),
  ]);
  res.json({ success: true, data: customers, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getOne = asyncHandler(async (req, res) => {
  const customer = await prisma.customer.findFirst({
    where: { id: req.params.id, isDeleted: false },
    include: { assignedTo: { select: { name: true, email: true } }, salesOrders: { take: 10, orderBy: { createdAt: 'desc' } }, commLogs: { take: 10, orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } } },
  });
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });
  const outstanding = await prisma.invoice.aggregate({ where: { salesOrder: { customerId: req.params.id }, status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } }, _sum: { totalAmount: true, paidAmount: true } });
  const outstandingAmount = (outstanding._sum.totalAmount || 0) - (outstanding._sum.paidAmount || 0);
  res.json({ success: true, data: { ...customer, outstandingAmount } });
});

const create = asyncHandler(async (req, res) => {
  const { companyName, type, contactPerson, designation, phone, whatsapp, email, address, billingAddress, binNumber, tinNumber, creditLimit, paymentTerms, assignedToId, notes, status } = req.body;
  if (!companyName || !type || !contactPerson || !phone || !email) return res.status(400).json({ success: false, message: 'Required fields missing.' });
  const code = await generateNumber('CUST');
  const customer = await prisma.customer.create({ data: { code, companyName, type, contactPerson, designation, phone, whatsapp, email, address, billingAddress, binNumber, tinNumber, creditLimit: parseFloat(creditLimit) || 0, paymentTerms: paymentTerms || 'Net 30', assignedToId, notes, status: status || 'ACTIVE' } });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created customer: ${companyName} (${code})`, module: 'Customer Management', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: customer, message: 'Customer created.' });
});

const update = asyncHandler(async (req, res) => {
  const { companyName, type, contactPerson, designation, phone, whatsapp, email, address, billingAddress, binNumber, tinNumber, creditLimit, paymentTerms, assignedToId, notes, status } = req.body;
  const customer = await prisma.customer.update({ where: { id: req.params.id }, data: { companyName, type, contactPerson, designation, phone, whatsapp, email, address, billingAddress, binNumber, tinNumber, creditLimit: creditLimit ? parseFloat(creditLimit) : undefined, paymentTerms, assignedToId, notes, status } });
  res.json({ success: true, data: customer, message: 'Customer updated.' });
});

const updateStatus = asyncHandler(async (req, res) => {
  const customer = await prisma.customer.update({ where: { id: req.params.id }, data: { status: req.body.status } });
  res.json({ success: true, data: customer });
});

const softDelete = asyncHandler(async (req, res) => {
  await prisma.customer.update({ where: { id: req.params.id }, data: { isDeleted: true, status: 'INACTIVE' } });
  res.json({ success: true, message: 'Customer deleted.' });
});

const getCommLogs = asyncHandler(async (req, res) => {
  const logs = await prisma.commLog.findMany({ where: { customerId: req.params.id }, orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } });
  res.json({ success: true, data: logs });
});

const addCommLog = asyncHandler(async (req, res) => {
  const { type, note, followUpDate } = req.body;
  if (!type || !note) return res.status(400).json({ success: false, message: 'Type and note required.' });
  const log = await prisma.commLog.create({ data: { customerId: req.params.id, type, note, followUpDate: followUpDate ? new Date(followUpDate) : null, createdById: req.user.id } });
  res.status(201).json({ success: true, data: log });
});

const exportExcel = asyncHandler(async (req, res) => {
  const ExcelJS = require('exceljs');
  const customers = await prisma.customer.findMany({ where: { isDeleted: false }, orderBy: { companyName: 'asc' } });
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Customers');
  ws.columns = [{ header: 'Code', key: 'code', width: 14 }, { header: 'Company', key: 'companyName', width: 30 }, { header: 'Type', key: 'type', width: 18 }, { header: 'Contact', key: 'contactPerson', width: 20 }, { header: 'Phone', key: 'phone', width: 16 }, { header: 'Email', key: 'email', width: 25 }, { header: 'Status', key: 'status', width: 12 }];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4F72' } };
  customers.forEach(c => ws.addRow(c));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=customers.xlsx');
  await wb.xlsx.write(res); res.end();
});

module.exports = { getAll, getOne, create, update, updateStatus, softDelete, getCommLogs, addCommLog, exportExcel };
