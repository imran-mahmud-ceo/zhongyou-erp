/**
 * routes/dashboard.js — Dashboard Aggregation Routes
 */
const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

router.get('/summary', authorize(ROLES.ALL), dashboardController.getSummary);
router.get('/charts/monthly', authorize(ROLES.ALL), dashboardController.getMonthlySalesVsPurchase);
router.get('/charts/top-customers', authorize(ROLES.ALL), dashboardController.getTopCustomers);
router.get('/charts/inventory-by-category', authorize(ROLES.ALL), dashboardController.getInventoryByCategory);
router.get('/alerts', authorize(ROLES.ALL), dashboardController.getAlerts);
router.get('/recent-activity', authorize(ROLES.ALL), dashboardController.getRecentActivity);

module.exports = router;
