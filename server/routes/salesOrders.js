/**
 * routes/salesOrders.js — Sales Order Management Routes
 */
const express = require('express');
const router = express.Router();
const soController = require('../controllers/salesOrdersController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', authorize(ROLES.ALL), soController.getAll);
router.post('/', authorize(ROLES.SALES), soController.create);
router.get('/:id', authorize(ROLES.ALL), soController.getOne);
router.put('/:id', authorize(ROLES.SALES), soController.update);
router.patch('/:id/submit', authorize(ROLES.SALES), soController.submit);
router.patch('/:id/status', authorize(ROLES.ADMIN_ONLY), soController.updateStatus);
router.patch('/:id/approve', authorize(ROLES.ADMIN_ONLY), soController.approve);
router.post('/:id/invoice', authorize(ROLES.ADMIN_ONLY), soController.generateInvoice);
router.get('/:id/invoice/pdf', authorize(ROLES.ALL), soController.downloadInvoicePDF);
router.get('/:id/challan/pdf', authorize(ROLES.ALL), soController.downloadChallan);
router.delete('/:id', authorize(ROLES.ADMIN_ONLY), soController.delete);

module.exports = router;
