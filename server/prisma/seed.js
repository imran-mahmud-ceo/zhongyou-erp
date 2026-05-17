/**
 * prisma/seed.js — Database Seed Script
 * Creates initial admin user, fabric categories, and sample data.
 * Run: npm run db:seed
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create admin user
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@zhongyou.com' },
    update: {},
    create: { name: 'System Admin', email: 'admin@zhongyou.com', password: adminPassword, role: 'admin', department: 'Management', isActive: true },
  });
  console.log(`✅ Admin user: admin@zhongyou.com / Admin@123`);

  // 2. Create sample users for each role
  const roles = [
    { name: 'Purchase Manager', email: 'purchase@zhongyou.com', role: 'purchase_officer', dept: 'Purchase' },
    { name: 'Sales Officer', email: 'sales@zhongyou.com', role: 'sales_officer', dept: 'Sales' },
    { name: 'Accountant', email: 'accounts@zhongyou.com', role: 'accountant', dept: 'Finance' },
    { name: 'General Manager', email: 'manager@zhongyou.com', role: 'manager', dept: 'Management' },
  ];
  for (const r of roles) {
    const pw = await bcrypt.hash('Pass@123', 12);
    await prisma.user.upsert({
      where: { email: r.email }, update: {},
      create: { name: r.name, email: r.email, password: pw, role: r.role, department: r.dept, isActive: true },
    });
    console.log(`✅ ${r.role}: ${r.email} / Pass@123`);
  }

  // 3. Number series
  const year = new Date().getFullYear();
  const series = [
    { module: 'PO', prefix: 'PO', lastNumber: 0, year },
    { module: 'SO', prefix: 'SO', lastNumber: 0, year },
    { module: 'INV', prefix: 'ZY-INV', lastNumber: 0, year },
    { module: 'CUST', prefix: 'ZY-CUST', lastNumber: 0, year },
    { module: 'SUP', prefix: 'ZY-SUP', lastNumber: 0, year },
    { module: 'FAB', prefix: 'ZY-FAB', lastNumber: 0, year },
  ];
  for (const s of series) {
    await prisma.numberSeries.upsert({ where: { module: s.module }, update: {}, create: s });
  }
  console.log('✅ Number series initialized');

  // 4. Company profile
  await prisma.companyProfile.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      name: 'Zhong You Textile Co. Ltd.',
      address: 'Dhaka, Bangladesh',
      email: 'info@zhongyou.com',
      phone: '+880-2-XXXXXXX',
      website: 'www.zhongyou.com',
      bankDetails: 'Dutch-Bangla Bank Ltd. | A/C: XXXXXXXXXXXX | SWIFT: DBBLBDDH',
    },
  });
  console.log('✅ Company profile created');

  // 5. Exchange rate
  await prisma.exchangeRate.create({ data: { fromCcy: 'USD', toCcy: 'BDT', rate: 110, setBy: admin.id } });
  console.log('✅ Exchange rate set: 1 USD = 110 BDT');

  // 6. Sample supplier
  const supplier = await prisma.supplier.upsert({
    where: { code: 'ZY-SUP-0001' },
    update: {},
    create: {
      code: 'ZY-SUP-0001', name: 'Shaoxing Textile Import & Export Co.', contactPerson: 'Mr. Wang Lei',
      phone: '+86-575-XXXXXXXX', email: 'wanglei@shaoxingtex.com', country: 'China',
      address: 'Shaoxing, Zhejiang Province, China', paymentTerms: 'LC at sight',
      fabricTypes: ['T/C', 'CVC', '100% Cotton', 'Linen'], website: 'www.shaoxingtex.com', status: 'ACTIVE',
    },
  });
  await prisma.numberSeries.update({ where: { module: 'SUP' }, data: { lastNumber: 1 } });
  console.log('✅ Sample supplier created');

  // 7. Sample customer
  await prisma.customer.upsert({
    where: { code: 'ZY-CUST-0001' },
    update: {},
    create: {
      code: 'ZY-CUST-0001', companyName: 'Dekko Accessories Ltd.', type: 'Garment Factory',
      contactPerson: 'Mr. Rafiqul Islam', phone: '+880-1XXXXXXXXX', email: 'procurement@dekko.com',
      address: 'Narayanganj, Dhaka', creditLimit: 5000000, paymentTerms: 'Net 30', status: 'ACTIVE',
    },
  });
  await prisma.numberSeries.update({ where: { module: 'CUST' }, data: { lastNumber: 1 } });
  console.log('✅ Sample customer created');

  // 8. Sample fabric SKUs
  const fabrics = [
    { skuCode: 'ZY-FAB-0001', name: '65/35 T/C Poplin', category: 'T/C', composition: '65% Polyester 35% Cotton', construction: '133x72', width: 58, gsm: 105, color: 'White', costPrice: 0.85, sellingPrice: 110, minStockLevel: 500 },
    { skuCode: 'ZY-FAB-0002', name: 'CVC Twill Fabric', category: 'CVC', composition: '60% Cotton 40% Polyester', construction: '108x56', width: 60, gsm: 185, color: 'Navy Blue', costPrice: 1.20, sellingPrice: 148, minStockLevel: 300 },
    { skuCode: 'ZY-FAB-0003', name: '100% Cotton Voile', category: 'Cotton', composition: '100% Cotton', construction: '84x80', width: 44, gsm: 65, color: 'Ecru', costPrice: 1.50, sellingPrice: 185, minStockLevel: 200 },
    { skuCode: 'ZY-FAB-0004', name: 'Denim Fabric 10oz', category: 'Denim', composition: '100% Cotton', construction: '3x1 Twill', width: 58, gsm: 340, color: 'Indigo', costPrice: 2.80, sellingPrice: 345, minStockLevel: 150 },
    { skuCode: 'ZY-FAB-0005', name: '100% Linen Plain', category: 'Linen', composition: '100% Linen', construction: '60x60', width: 56, gsm: 140, color: 'Natural', costPrice: 3.50, sellingPrice: 420, minStockLevel: 100 },
  ];

  for (const f of fabrics) {
    await prisma.fabricSKU.upsert({ where: { skuCode: f.skuCode }, update: {}, create: { ...f, currentStock: 1000, unit: 'yards' } });
  }
  await prisma.numberSeries.update({ where: { module: 'FAB' }, data: { lastNumber: 5 } });
  console.log('✅ 5 sample fabric SKUs created');

  console.log('\n🎉 Database seeded successfully!\n');
  console.log('Login credentials:');
  console.log('  Admin:    admin@zhongyou.com  /  Admin@123');
  console.log('  Manager:  manager@zhongyou.com / Pass@123');
  console.log('  Purchase: purchase@zhongyou.com / Pass@123');
  console.log('  Sales:    sales@zhongyou.com   / Pass@123');
  console.log('  Finance:  accounts@zhongyou.com / Pass@123');
}

main()
  .catch(e => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
