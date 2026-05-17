/**
 * numbering.js — Auto-Number Generator
 * Generates sequential codes like PO-2025-0001, ZY-SUP-001
 * Uses NumberSeries table in DB with atomic increment.
 */
const { prisma } = require('./prisma');

/**
 * Generate next sequential number for a given module.
 * @param {string} module - e.g. 'PO', 'SO', 'INV', 'CUST', 'SUP', 'FAB'
 * @returns {string} formatted code
 */
const generateNumber = async (module) => {
  const year = new Date().getFullYear();

  // Upsert: find or create series record, then atomically increment
  const series = await prisma.numberSeries.upsert({
    where: { module },
    update: {
      // If year changed, reset counter
      lastNumber: { increment: 1 },
    },
    create: {
      module,
      prefix: getPrefix(module),
      lastNumber: 1,
      year,
    },
  });

  // If year rolled over, reset
  if (series.year !== year) {
    await prisma.numberSeries.update({
      where: { module },
      data: { year, lastNumber: 1 },
    });
    return formatNumber(module, year, 1);
  }

  return formatNumber(module, year, series.lastNumber);
};

/** Map module key to prefix string */
const getPrefix = (module) => {
  const prefixes = {
    PO: 'PO',
    SO: 'SO',
    INV: 'ZY-INV',
    CUST: 'ZY-CUST',
    SUP: 'ZY-SUP',
    FAB: 'ZY-FAB',
  };
  return prefixes[module] || module;
};

/** Format the final number string */
const formatNumber = (module, year, num) => {
  const padded = String(num).padStart(4, '0');
  switch (module) {
    case 'CUST': return `ZY-CUST-${padded}`;
    case 'SUP':  return `ZY-SUP-${padded}`;
    case 'FAB':  return `ZY-FAB-${padded}`;
    case 'PO':   return `PO-${year}-${padded}`;
    case 'SO':   return `SO-${year}-${padded}`;
    case 'INV':  return `ZY-INV-${year}-${padded}`;
    default:     return `${module}-${year}-${padded}`;
  }
};

module.exports = { generateNumber };
