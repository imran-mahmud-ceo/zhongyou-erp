/**
 * routes/reports.js — Reports & Analytics Routes
 */
const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reportsController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

router.get('/purchase', authorize(ROLES.ADMIN_ONLY), reportsController.purchaseReport);
router.get('/sales', authorize(ROLES.ADMIN_ONLY), reportsController.salesReport);
router.get('/inventory', authorize(ROLES.ADMIN_ONLY), reportsController.inventoryReport);
router.get('/lc-status', authorize(ROLES.FINANCE_MANAGER), reportsController.lcStatusReport);
router.get('/customer-outstanding', authorize(ROLES.FINANCE_MANAGER), reportsController.customerOutstandingReport);
router.get('/supplier-payment', authorize(ROLES.FINANCE_MANAGER), reportsController.supplierPaymentReport);
router.get('/profit-loss', authorize(ROLES.ADMIN_ONLY), reportsController.profitLossReport);
router.get('/top-customers', authorize(ROLES.ADMIN_ONLY), reportsController.topCustomersReport);
router.get('/top-suppliers', authorize(ROLES.ADMIN_ONLY), reportsController.topSuppliersReport);
router.get('/activity', authorize(ROLES.ADMIN_ONLY), reportsController.activityReport);

// Employee Reports
router.get('/dashboard-stats', reportsController.getDashboardStats);
router.get('/my-submissions', reportsController.getMySubmissions);
router.post('/submit', reportsController.submitReport);
router.get('/review-queue', authorize(ROLES.FINANCE_MANAGER), reportsController.getReviewQueue);
router.post('/update-status', authorize(ROLES.FINANCE_MANAGER), reportsController.updateReportStatus);

module.exports = router;
