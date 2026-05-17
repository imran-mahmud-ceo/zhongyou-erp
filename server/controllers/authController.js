/**
 * authController.js — Authentication Business Logic
 * Handles login, refresh tokens, OTP reset, profile management.
 */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { prisma } = require('../utils/prisma');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendPasswordResetOTP } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// In-memory OTP store (use Redis in production)
const otpStore = new Map();

/**
 * POST /api/v1/auth/login
 * Validates credentials, returns access + refresh tokens.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

  if (!user || !user.isActive) {
    return res.status(401).json({ success: false, message: 'Invalid credentials or account inactive.' });
  }

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  // Build token payload
  const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ id: user.id });

  // Update last login
  await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

  // Log activity
  await prisma.activityLog.create({
    data: { userId: user.id, action: 'Logged in', module: 'Auth', ipAddress: req.ip },
  });

  // Set refresh token as httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    success: true,
    accessToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
  });
});

/**
 * POST /api/v1/auth/refresh
 * Issues a new access token using the httpOnly refresh token cookie.
 */
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ success: false, message: 'No refresh token.' });

  const decoded = verifyRefreshToken(token);
  const user = await prisma.user.findUnique({ where: { id: decoded.id } });

  if (!user || !user.isActive) {
    return res.status(401).json({ success: false, message: 'User not found or inactive.' });
  }

  const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
  const accessToken = generateAccessToken(payload);

  res.json({ success: true, accessToken });
});

/**
 * POST /api/v1/auth/logout
 * Clears the refresh token cookie.
 */
const logout = asyncHandler(async (req, res) => {
  res.clearCookie('refreshToken');
  await prisma.activityLog.create({
    data: { userId: req.user.id, action: 'Logged out', module: 'Auth', ipAddress: req.ip },
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * POST /api/v1/auth/forgot-password
 * Generates a 6-digit OTP and emails it to the user.
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email required.' });

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  // Always respond success to prevent email enumeration
  if (!user) return res.json({ success: true, message: 'If this email exists, an OTP has been sent.' });

  // Generate 6-digit OTP
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes

  otpStore.set(email.toLowerCase(), { otp, expiry });

  await sendPasswordResetOTP(email, user.name, otp);

  res.json({ success: true, message: 'OTP sent to your email address.' });
});

/**
 * POST /api/v1/auth/reset-password
 * Verifies OTP and sets new password.
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ success: false, message: 'Email, OTP and new password required.' });
  }

  const stored = otpStore.get(email.toLowerCase());
  if (!stored || stored.otp !== otp || Date.now() > stored.expiry) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { email: email.toLowerCase() }, data: { password: hashed } });
  otpStore.delete(email.toLowerCase());

  res.json({ success: true, message: 'Password reset successfully.' });
});

/**
 * GET /api/v1/auth/me
 * Returns the authenticated user's profile.
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, role: true, avatar: true, department: true, phone: true, lastLogin: true, createdAt: true },
  });
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, data: user });
});

/**
 * PUT /api/v1/auth/profile
 * Updates name, phone, department.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, department } = req.body;
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: { name, phone, department },
    select: { id: true, name: true, email: true, role: true, avatar: true, department: true, phone: true },
  });
  res.json({ success: true, data: updated });
});

/**
 * PUT /api/v1/auth/change-password
 * Allows authenticated user to change their own password.
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Both current and new password required.' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return res.status(400).json({ success: false, message: 'Current password is incorrect.' });

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

  res.json({ success: true, message: 'Password changed successfully.' });
});

module.exports = { login, refresh, logout, forgotPassword, resetPassword, getMe, updateProfile, changePassword };
