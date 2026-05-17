/**
 * suppliersController.js — Supplier CRUD + Export
 */
const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');
const ExcelJS = require('exceljs');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, country, status } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = {
    isDeleted: false,
    ...(status && { status }),
    ...(country && { country }),
    ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { contactPerson: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] }),
  };
  const [suppliers, total] = await Promise.all([
    prisma.supplier.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { _count: { select: { purchaseOrders: true } } } }),
    prisma.supplier.count({ where }),
  ]);
  res.json({ success: true, data: suppliers, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getOne = asyncHandler(async (req, res) => {
  const supplier = await prisma.supplier.findFirst({
    where: { id: req.params.id, isDeleted: false },
    include: {
      purchaseOrders: { take: 10, orderBy: { createdAt: 'desc' } },
      lcRecords: { take: 10, orderBy: { issueDate: 'desc' } },
      supplierPayments: { take: 10, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
  res.json({ success: true, data: supplier });
});

const create = asyncHandler(async (req, res) => {
  const { name, contactPerson, phone, email, country, address, paymentTerms, fabricTypes, website, notes, status } = req.body;
  if (!name || !contactPerson || !phone || !email || !country) {
    return res.status(400).json({ success: false, message: 'Name, contact person, phone, email, and country are required.' });
  }
  const code = await generateNumber('SUP');
  const supplier = await prisma.supplier.create({
    data: { code, name, contactPerson, phone, email, country, address, paymentTerms, fabricTypes: Array.isArray(fabricTypes) ? fabricTypes : [], website, notes, status: status || 'ACTIVE' },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created supplier: ${name} (${code})`, module: 'Supplier Management', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: supplier, message: 'Supplier created successfully.' });
});

const update = asyncHandler(async (req, res) => {
  const { name, contactPerson, phone, email, country, address, paymentTerms, fabricTypes, website, notes, status } = req.body;
  const supplier = await prisma.supplier.update({
    where: { id: req.params.id },
    data: { name, contactPerson, phone, email, country, address, paymentTerms, fabricTypes: Array.isArray(fabricTypes) ? fabricTypes : undefined, website, notes, status },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Updated supplier: ${supplier.name}`, module: 'Supplier Management', ipAddress: req.ip } });
  res.json({ success: true, data: supplier, message: 'Supplier updated.' });
});

const toggleStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const supplier = await prisma.supplier.update({ where: { id: req.params.id }, data: { status } });
  res.json({ success: true, data: supplier });
});

const softDelete = asyncHandler(async (req, res) => {
  await prisma.supplier.update({ where: { id: req.params.id }, data: { isDeleted: true, status: 'INACTIVE' } });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Deleted supplier ID: ${req.params.id}`, module: 'Supplier Management', ipAddress: req.ip } });
  res.json({ success: true, message: 'Supplier deleted.' });
});

const exportExcel = asyncHandler(async (req, res) => {
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, orderBy: { name: 'asc' } });
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Suppliers');
  sheet.columns = [
    { header: 'Code', key: 'code', width: 15 }, { header: 'Name', key: 'name', width: 30 },
    { header: 'Contact Person', key: 'contactPerson', width: 20 }, { header: 'Phone', key: 'phone', width: 18 },
    { header: 'Email', key: 'email', width: 25 }, { header: 'Country', key: 'country', width: 15 },
    { header: 'Fabric Types', key: 'fabricTypes', width: 30 }, { header: 'Status', key: 'status', width: 10 },
  ];
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4F72' } };
  suppliers.forEach(s => sheet.addRow({ ...s, fabricTypes: (s.fabricTypes || []).join(', ') }));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=suppliers.xlsx');
  await workbook.xlsx.write(res);
  res.end();
});

module.exports = { getAll, getOne, create, update, toggleStatus, softDelete, exportExcel };
