const { prisma } = require('./utils/prisma');

async function test() {
  try {
    const orders = await prisma.salesOrder.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { soNumber: true, soDate: true, netAmount: true, status: true, createdById: true, createdBy: { select: { email: true } } }
    });
    console.log("Recent 5 Sales Orders:", JSON.stringify(orders, null, 2));
    
    // check users
    const users = await prisma.user.findMany({ select: { id: true, email: true, role: true }});
    console.log("Users:", users);

  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}
test();
