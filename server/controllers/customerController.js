const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateNumber } = require('../utils/numbering');

const getCatalog = asyncHandler(async (req, res) => {
  const skus = await prisma.fabricSKU.findMany({
    where: { isActive: true },
    select: { id: true, skuCode: true, name: true, category: true, color: true, currentStock: true, sellingPrice: true, unit: true }
  });
  res.json({ success: true, data: skus });
});

const placeOrder = asyncHandler(async (req, res) => {
  const { items, paymentMethod } = req.body; // items: [{ fabricSkuId, quantity, unitPrice }]
  if (!items || !items.length) return res.status(400).json({ success: false, message: 'Cart is empty.' });

  // Find or create customer based on logged in user
  let customer = await prisma.customer.findFirst({ where: { email: req.user.email } });
  if (!customer) {
    const code = await generateNumber('CUST');
    customer = await prisma.customer.create({
      data: {
        code,
        companyName: req.user.name + ' Company',
        type: 'Trading',
        contactPerson: req.user.name,
        phone: req.user.phone || '000000000',
        email: req.user.email,
        assignedToId: req.user.id // Assign to self or a default sales officer
      }
    });
  }

  let totalAmount = 0;
  for (let item of items) totalAmount += (item.quantity * item.unitPrice);

  const soNumber = await generateNumber('SO');
  const so = await prisma.salesOrder.create({
    data: {
      soNumber,
      customerId: customer.id,
      soDate: new Date(),
      expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      paymentTerms: paymentMethod || 'Prepaid',
      status: 'PROCESSING', // Paid/Processing
      totalAmount,
      netAmount: totalAmount,
      createdById: req.user.id,
      items: {
        create: items.map(i => ({
          fabricSkuId: i.fabricSkuId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          totalPrice: i.quantity * i.unitPrice
        }))
      }
    }
  });

  await prisma.activityLog.create({ data: { userId: req.user.id, action: `Customer placed Order ${soNumber}`, module: 'Customer Portal', ipAddress: req.ip } });

  res.json({ success: true, message: 'Order placed successfully.', data: so });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const customer = await prisma.customer.findFirst({ where: { email: req.user.email } });
  if (!customer) return res.json({ success: true, data: [] });

  const orders = await prisma.salesOrder.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: 'desc' },
    include: { items: { include: { fabricSku: { select: { name: true } } } } }
  });
  
  res.json({ success: true, data: orders });
});

module.exports = { getCatalog, placeOrder, getMyOrders };
