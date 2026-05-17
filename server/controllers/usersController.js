/**
 * usersController.js — User Management (Admin only)
 */
const bcrypt = require('bcryptjs');
const { prisma } = require('../utils/prisma');
const { asyncHandler } = require('../middleware/errorHandler');

/** GET /api/v1/users — List all users with pagination */
const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = {
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    }),
    ...(role && { role }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, role: true, avatar: true, isActive: true, department: true, phone: true, lastLogin: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ success: true, data: users, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } });
});

/** GET /api/v1/users/:id */
const getOne = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, role: true, avatar: true, isActive: true, department: true, phone: true, lastLogin: true, createdAt: true },
  });
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, data: user });
});

/** POST /api/v1/users — Create new user */
const create = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, phone } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Name, email, password and role are required.' });
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email: email.toLowerCase(), password: hashed, role, department, phone },
    select: { id: true, name: true, email: true, role: true, department: true, createdAt: true },
  });

  await prisma.activityLog.create({
    data: { userId: req.user.id, action: `Created user: ${name} (${role})`, module: 'User Management', ipAddress: req.ip },
  });

  res.status(201).json({ success: true, data: user, message: 'User created successfully.' });
});

/** PUT /api/v1/users/:id — Update user */
const update = asyncHandler(async (req, res) => {
  const { name, email, role, department, phone, isActive } = req.body;

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { name, email: email?.toLowerCase(), role, department, phone, isActive },
    select: { id: true, name: true, email: true, role: true, isActive: true, department: true, phone: true },
  });

  await prisma.activityLog.create({
    data: { userId: req.user.id, action: `Updated user: ${user.name}`, module: 'User Management', ipAddress: req.ip },
  });

  res.json({ success: true, data: user, message: 'User updated.' });
});

/** PATCH /api/v1/users/:id/toggle-status — Activate / Deactivate */
const toggleStatus = asyncHandler(async (req, res) => {
  const current = await prisma.user.findUnique({ where: { id: req.params.id }, select: { isActive: true, name: true } });
  if (!current) return res.status(404).json({ success: false, message: 'User not found.' });

  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: { isActive: !current.isActive },
    select: { id: true, isActive: true, name: true },
  });

  await prisma.activityLog.create({
    data: { userId: req.user.id, action: `${updated.isActive ? 'Activated' : 'Deactivated'} user: ${current.name}`, module: 'User Management', ipAddress: req.ip },
  });

  res.json({ success: true, data: updated, message: `User ${updated.isActive ? 'activated' : 'deactivated'}.` });
});

/** DELETE /api/v1/users/:id — Hard delete (super_admin only) */
const deleteUser = asyncHandler(async (req, res) => {
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'User deleted permanently.' });
});

/** GET /api/v1/users/activity-logs — Recent activity */
const getActivityLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, userId, module } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = {
    ...(userId && { userId }),
    ...(module && { module: { contains: module, mode: 'insensitive' } }),
  };

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, role: true, avatar: true } } },
    }),
    prisma.activityLog.count({ where }),
  ]);

  res.json({ success: true, data: logs, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
});

module.exports = { getAll, getOne, create, update, toggleStatus, delete: deleteUser, getActivityLogs };
