const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');
const ExcelJS = require('exceljs');

const getSummary = asyncHandler(async (req, res) => {
  const [totalSKUs, lowStock, stockValue] = await Promise.all([
    prisma.fabricSKU.count({ where: { isActive: true } }),
    prisma.fabricSKU.count({ where: { isActive: true, currentStock: { lte: prisma.fabricSKU.fields.minStockLevel } } }),
    prisma.fabricSKU.findMany({ where: { isActive: true }, select: { currentStock: true, costPrice: true } }),
  ]);
  const totalValue = stockValue.reduce((sum, s) => sum + (s.currentStock * (s.costPrice || 0)), 0);
  const lowStockItems = await prisma.fabricSKU.findMany({ where: { isActive: true }, select: { id: true, skuCode: true, name: true, currentStock: true, minStockLevel: true } });
  const actualLowStock = lowStockItems.filter(s => s.currentStock <= s.minStockLevel);
  res.json({ success: true, data: { totalSKUs, lowStockCount: actualLowStock.length, totalValueUSD: totalValue, lowStockItems: actualLowStock } });
});

const getAllSKUs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, category, minGsm, maxGsm } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where = {
    isActive: true,
    ...(category && { category }),
    ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { skuCode: { contains: search, mode: 'insensitive' } }, { color: { contains: search, mode: 'insensitive' } }, { composition: { contains: search, mode: 'insensitive' } }] }),
    ...(minGsm && { gsm: { gte: parseFloat(minGsm) } }),
    ...(maxGsm && { gsm: { lte: parseFloat(maxGsm) } }),
  };
  const [skus, total] = await Promise.all([
    prisma.fabricSKU.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' } }),
    prisma.fabricSKU.count({ where }),
  ]);
  res.json({ success: true, data: skus, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } });
});

const getSKU = asyncHandler(async (req, res) => {
  const sku = await prisma.fabricSKU.findUnique({ where: { id: req.params.id }, include: { stockLedger: { take: 20, orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } } } });
  if (!sku) return res.status(404).json({ success: false, message: 'SKU not found.' });
  res.json({ success: true, data: sku });
});

const createSKU = asyncHandler(async (req, res) => {
  const { name, category, composition, construction, width, gsm, color, unit, minStockLevel, costPrice, sellingPrice, warehouseLocation } = req.body;
  if (!name || !category) return res.status(400).json({ success: false, message: 'Name and category required.' });
  const skuCode = await generateNumber('FAB');
  const sku = await prisma.fabricSKU.create({
    data: { skuCode, name, category, composition, construction, width: width ? parseFloat(width) : null, gsm: gsm ? parseFloat(gsm) : null, color, unit: unit || 'yards', minStockLevel: parseFloat(minStockLevel) || 0, costPrice: costPrice ? parseFloat(costPrice) : null, sellingPrice: sellingPrice ? parseFloat(sellingPrice) : null, warehouseLocation },
  });
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Created Fabric SKU: ${skuCode} - ${name}`, module: 'Inventory', ipAddress: req.ip } });
  res.status(201).json({ success: true, data: sku, message: `SKU ${skuCode} created.` });
});

const updateSKU = asyncHandler(async (req, res) => {
  const { name, category, composition, construction, width, gsm, color, unit, minStockLevel, costPrice, sellingPrice, warehouseLocation, isActive } = req.body;
  const sku = await prisma.fabricSKU.update({
    where: { id: req.params.id },
    data: { name, category, composition, construction, width: width ? parseFloat(width) : undefined, gsm: gsm ? parseFloat(gsm) : undefined, color, unit, minStockLevel: minStockLevel ? parseFloat(minStockLevel) : undefined, costPrice: costPrice ? parseFloat(costPrice) : undefined, sellingPrice: sellingPrice ? parseFloat(sellingPrice) : undefined, warehouseLocation, isActive },
  });
  res.json({ success: true, data: sku, message: 'SKU updated.' });
});

const deleteSKU = asyncHandler(async (req, res) => {
  await prisma.fabricSKU.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true, message: 'SKU deactivated.' });
});

const getLowStock = asyncHandler(async (req, res) => {
  const skus = await prisma.fabricSKU.findMany({ where: { isActive: true } });
  const lowStock = skus.filter(s => s.currentStock <= s.minStockLevel);
  res.json({ success: true, data: lowStock });
});

const getLedger = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [ledger, total] = await Promise.all([
    prisma.stockLedger.findMany({ where: { fabricSkuId: req.params.skuId }, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } }),
    prisma.stockLedger.count({ where: { fabricSkuId: req.params.skuId } }),
  ]);
  res.json({ success: true, data: ledger, pagination: { page: parseInt(page), total } });
});

const receiveStock = asyncHandler(async (req, res) => {
  const { fabricSkuId, quantity, reference, warehouseLocation, notes } = req.body;
  if (!fabricSkuId || !quantity) return res.status(400).json({ success: false, message: 'SKU and quantity required.' });

  const sku = await prisma.fabricSKU.findUnique({ where: { id: fabricSkuId } });
  if (!sku) return res.status(404).json({ success: false, message: 'SKU not found.' });

  const newBalance = sku.currentStock + parseFloat(quantity);
  await prisma.$transaction([
    prisma.fabricSKU.update({ where: { id: fabricSkuId }, data: { currentStock: newBalance, ...(warehouseLocation && { warehouseLocation }) } }),
    prisma.stockLedger.create({ data: { fabricSkuId, txType: 'RECEIPT', reference, qtyIn: parseFloat(quantity), qtyOut: 0, balance: newBalance, notes, createdById: req.user.id } }),
  ]);
  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Stock received: ${quantity} ${sku.unit} of ${sku.skuCode}`, module: 'Inventory', ipAddress: req.ip } });
  res.json({ success: true, message: `${quantity} ${sku.unit} received. New balance: ${newBalance}.` });
});

const issueStock = asyncHandler(async (req, res) => {
  const { fabricSkuId, quantity, reference, txType, notes } = req.body;
  if (!fabricSkuId || !quantity) return res.status(400).json({ success: false, message: 'SKU and quantity required.' });

  const sku = await prisma.fabricSKU.findUnique({ where: { id: fabricSkuId } });
  if (!sku) return res.status(404).json({ success: false, message: 'SKU not found.' });
  if (sku.currentStock < parseFloat(quantity)) return res.status(400).json({ success: false, message: `Insufficient stock. Available: ${sku.currentStock} ${sku.unit}.` });

  const newBalance = sku.currentStock - parseFloat(quantity);
  await prisma.$transaction([
    prisma.fabricSKU.update({ where: { id: fabricSkuId }, data: { currentStock: newBalance } }),
    prisma.stockLedger.create({ data: { fabricSkuId, txType: txType || 'ISSUE', reference, qtyIn: 0, qtyOut: parseFloat(quantity), balance: newBalance, notes, createdById: req.user.id } }),
  ]);
  res.json({ success: true, message: `${quantity} ${sku.unit} issued. New balance: ${newBalance}.` });
});

const adjustStock = asyncHandler(async (req, res) => {
  const { fabricSkuId, adjustmentQty, notes } = req.body;
  const sku = await prisma.fabricSKU.findUnique({ where: { id: fabricSkuId } });
  if (!sku) return res.status(404).json({ success: false, message: 'SKU not found.' });

  const adj = parseFloat(adjustmentQty);
  const newBalance = sku.currentStock + adj;
  if (newBalance < 0) return res.status(400).json({ success: false, message: 'Adjustment would result in negative stock.' });

  await prisma.$transaction([
    prisma.fabricSKU.update({ where: { id: fabricSkuId }, data: { currentStock: newBalance } }),
    prisma.stockLedger.create({ data: { fabricSkuId, txType: 'ADJUSTMENT', qtyIn: adj > 0 ? adj : 0, qtyOut: adj < 0 ? Math.abs(adj) : 0, balance: newBalance, notes: notes || 'Manual adjustment', createdById: req.user.id } }),
  ]);
  res.json({ success: true, message: `Stock adjusted. New balance: ${newBalance}.` });
});

const exportExcel = asyncHandler(async (req, res) => {
  const skus = await prisma.fabricSKU.findMany({ where: { isActive: true }, orderBy: { category: 'asc' } });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Inventory');
  ws.columns = [
    { header: 'SKU Code', key: 'skuCode', width: 15 }, { header: 'Name', key: 'name', width: 30 },
    { header: 'Category', key: 'category', width: 12 }, { header: 'Composition', key: 'composition', width: 15 },
    { header: 'GSM', key: 'gsm', width: 8 }, { header: 'Width', key: 'width', width: 8 },
    { header: 'Color', key: 'color', width: 12 }, { header: 'Stock', key: 'currentStock', width: 10 },
    { header: 'Unit', key: 'unit', width: 8 }, { header: 'Min Level', key: 'minStockLevel', width: 10 },
    { header: 'Cost (USD)', key: 'costPrice', width: 12 }, { header: 'Sale (BDT)', key: 'sellingPrice', width: 12 },
    { header: 'Location', key: 'warehouseLocation', width: 15 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4F72' } };
  skus.forEach(s => ws.addRow(s));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=inventory.xlsx');
  await wb.xlsx.write(res); res.end();
});

module.exports = { getSummary, getAllSKUs, getSKU, createSKU, updateSKU, deleteSKU, getLowStock, getLedger, receiveStock, issueStock, adjustStock, exportExcel };
