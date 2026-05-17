const { prisma } = require('./utils/prisma');

async function test() {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    console.log("Checking Sales Order aggregation...");
    const sales = await prisma.salesOrder.aggregate({
      where: { createdById: 'some-id', soDate: { gte: startOfMonth } },
      _sum: { netAmount: true }
    });
    console.log("Sales aggregate success:", sales);

    console.log("Checking Employee Report findMany...");
    const reports = await prisma.employeeReport.findMany({
      where: { userId: 'some-id' },
      orderBy: { submittedAt: 'desc' }
    });
    console.log("Employee Report success:", reports.length);

  } catch (err) {
    console.error("Prisma Error:", err);
  } finally {
    await prisma.$disconnect();
  }
}
test();
