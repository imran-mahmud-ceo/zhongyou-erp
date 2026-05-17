const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');

const getCompanyProfile = asyncHandler(async (req, res) => {
  let profile = await prisma.companyProfile.findFirst();
  if (!profile) {
    profile = await prisma.companyProfile.create({
      data: { name: 'Zhong You Textile Co. Ltd.', address: 'Dhaka, Bangladesh', email: 'info@zhongyou.com' },
    });
  }
  res.json({ success: true, data: profile });
});

const updateCompanyProfile = asyncHandler(async (req, res) => {
  const { name, address, swift, bankDetails, email, phone, website, vatNumber } = req.body;
  let profile = await prisma.companyProfile.findFirst();
  const data = { name, address, swift, bankDetails, email, phone, website, vatNumber, ...(req.file && { logo: `/uploads/logos/${req.file.filename}` }) };
  if (profile) {
    profile = await prisma.companyProfile.update({ where: { id: profile.id }, data });
  } else {
    profile = await prisma.companyProfile.create({ data });
  }
  res.json({ success: true, data: profile, message: 'Company profile updated.' });
});

const getExchangeRate = asyncHandler(async (req, res) => {
  const rate = await prisma.exchangeRate.findFirst({ orderBy: { createdAt: 'desc' } });
  res.json({ success: true, data: rate || { fromCcy: 'USD', toCcy: 'BDT', rate: 110 } });
});

const setExchangeRate = asyncHandler(async (req, res) => {
  const { fromCcy, toCcy, rate } = req.body;
  if (!rate) return res.status(400).json({ success: false, message: 'Rate required.' });
  const newRate = await prisma.exchangeRate.create({ data: { fromCcy: fromCcy || 'USD', toCcy: toCcy || 'BDT', rate: parseFloat(rate), setBy: req.user.id } });
  res.json({ success: true, data: newRate, message: 'Exchange rate updated.' });
});

const getNumberSeries = asyncHandler(async (req, res) => {
  const series = await prisma.numberSeries.findMany();
  res.json({ success: true, data: series });
});

const updateNumberSeries = asyncHandler(async (req, res) => {
  const { module } = req.params;
  const { prefix, lastNumber } = req.body;
  const series = await prisma.numberSeries.upsert({
    where: { module },
    update: { prefix, lastNumber: parseInt(lastNumber) },
    create: { module, prefix, lastNumber: parseInt(lastNumber) || 0, year: new Date().getFullYear() },
  });
  res.json({ success: true, data: series, message: 'Number series updated.' });
});

module.exports = { getCompanyProfile, updateCompanyProfile, getExchangeRate, setExchangeRate, getNumberSeries, updateNumberSeries };
