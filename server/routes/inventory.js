/**
 * routes/inventory.js — Inventory Management Routes
 */
const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

// Fabric SKU management
router.get('/skus', authorize(ROLES.ALL), inventoryController.getAllSKUs);
router.post('/skus', authorize(ROLES.ADMIN_INVENTORY), inventoryController.createSKU);
router.get('/skus/low-stock', authorize(ROLES.ALL), inventoryController.getLowStock);
router.get('/skus/export', authorize(ROLES.ADMIN_INVENTORY), inventoryController.exportExcel);
router.get('/skus/:id', authorize(ROLES.ALL), inventoryController.getSKU);
router.put('/skus/:id', authorize(ROLES.ADMIN_INVENTORY), inventoryController.updateSKU);
router.delete('/skus/:id', authorize(ROLES.ADMIN_INVENTORY), inventoryController.deleteSKU);

// Stock transactions
router.get('/ledger/:skuId', authorize(ROLES.ALL), inventoryController.getLedger);
router.post('/receive', authorize(ROLES.PURCHASE), inventoryController.receiveStock);
router.post('/issue', authorize(ROLES.ADMIN_INVENTORY), inventoryController.issueStock);
router.post('/adjust', authorize(ROLES.ADMIN_INVENTORY), inventoryController.adjustStock);

// Dashboard summary
router.get('/summary', authorize(ROLES.ALL), inventoryController.getSummary);

module.exports = router;
