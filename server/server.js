/**
 * server.js — Zhong You Textile Co. Ltd. ERP
 * Main Express application entry point.
 * All routes prefixed /api/v1/
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const { logger } = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// ─── ENSURE UPLOAD DIRS EXIST ───────────────────────────
const uploadDirs = ['uploads/po-documents', 'uploads/lc-documents', 'uploads/payment-proofs', 'uploads/logos'];
uploadDirs.forEach(dir => { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); });

// ─── SECURITY MIDDLEWARE ─────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true, // Allow httpOnly cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Global rate limiter: 200 req/min per IP
app.use(rateLimit({ windowMs: 60 * 1000, max: 200, message: { success: false, message: 'Too many requests.' } }));

// ─── GENERAL MIDDLEWARE ──────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── HEALTH CHECK ────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Zhong You ERP', version: '2.0.0', timestamp: new Date().toISOString() });
});

// ─── API ROUTES (/api/v1/) ───────────────────────────────
const authRoutes          = require('./routes/auth');
const userRoutes          = require('./routes/users');
const supplierRoutes      = require('./routes/suppliers');
const purchaseOrderRoutes = require('./routes/purchaseOrders');
const lcRoutes            = require('./routes/lc');
const inventoryRoutes     = require('./routes/inventory');
const customerRoutes      = require('./routes/customers');
const salesOrderRoutes    = require('./routes/salesOrders');
const paymentRoutes       = require('./routes/payments');
const dashboardRoutes     = require('./routes/dashboard');
const reportRoutes        = require('./routes/reports');
const settingsRoutes      = require('./routes/settings');

app.use('/api/v1/auth',            authRoutes);
app.use('/api/v1/users',           userRoutes);
app.use('/api/v1/suppliers',       supplierRoutes);
app.use('/api/v1/purchase-orders', purchaseOrderRoutes);
app.use('/api/v1/lc',              lcRoutes);
app.use('/api/v1/inventory',       inventoryRoutes);
app.use('/api/v1/customers',       customerRoutes);
app.use('/api/v1/sales-orders',    salesOrderRoutes);
app.use('/api/v1/payments',        paymentRoutes);
app.use('/api/v1/dashboard',       dashboardRoutes);
app.use('/api/v1/reports',         reportRoutes);
app.use('/api/v1/settings',        settingsRoutes);
app.use('/api/v1/customer-portal', require('./routes/customer'));

// ─── 404 API HANDLER ─────────────────────────────────────
app.use('/api/', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found.` });
});

// ─── GLOBAL ERROR HANDLER ────────────────────────────────
app.use(errorHandler);

// ─── START SERVER ─────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  logger.info(`🚀 ZHONG YOU ERP — Server Active`);
  logger.info(`🔗 API:    http://localhost:${PORT}/api/v1/`);
  logger.info(`💊 Health: http://localhost:${PORT}/health`);
  logger.info(`🌍 Env:    ${process.env.NODE_ENV || 'development'}`);
  logger.info(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
});

module.exports = app;