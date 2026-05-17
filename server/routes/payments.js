/**
 * routes/payments.js — Customer & Supplier Payment Routes
 */
const express = require('express');
const router = express.Router();
const paymentsController = require('../controllers/paymentsController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/payment-proofs'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `PAY-${Date.now()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authenticate);

// Customer Payments (Receivables)
router.get('/customer', authorize(ROLES.FINANCE_MANAGER), paymentsController.getCustomerPayments);
router.post('/customer', authorize(ROLES.FINANCE), paymentsController.recordCustomerPayment);
router.get('/customer/aging', authorize(ROLES.FINANCE_MANAGER), paymentsController.getAgingReport);
router.get('/customer/outstanding', authorize(ROLES.FINANCE_MANAGER), paymentsController.getOutstanding);

// Supplier Payments (Payables)
router.get('/supplier', authorize(ROLES.FINANCE_MANAGER), paymentsController.getSupplierPayments);
router.post('/supplier', authorize(ROLES.FINANCE), upload.single('proofDocument'), paymentsController.recordSupplierPayment);

// Invoices
router.get('/invoices', authorize(ROLES.FINANCE_MANAGER), paymentsController.getInvoices);
router.get('/invoices/:id', authorize(ROLES.FINANCE_MANAGER), paymentsController.getInvoice);
router.patch('/invoices/:id/status', authorize(ROLES.FINANCE), paymentsController.updateInvoiceStatus);

module.exports = router;
