/**
 * routes/suppliers.js — Supplier Management Routes
 */
const express = require('express');
const router = express.Router();
const suppliersController = require('../controllers/suppliersController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', authorize(ROLES.ALL), suppliersController.getAll);
router.post('/', authorize(ROLES.PURCHASE), suppliersController.create);
router.get('/export', authorize(ROLES.PURCHASE), suppliersController.exportExcel);
router.get('/:id', authorize(ROLES.ALL), suppliersController.getOne);
router.put('/:id', authorize(ROLES.PURCHASE), suppliersController.update);
router.patch('/:id/status', authorize(ROLES.ADMIN_ONLY), suppliersController.toggleStatus);
router.delete('/:id', authorize(ROLES.ADMIN_ONLY), suppliersController.softDelete);

module.exports = router;
