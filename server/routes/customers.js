/**
 * routes/customers.js — Customer Management Routes
 */
const express = require('express');
const router = express.Router();
const customersController = require('../controllers/customersController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', authorize(ROLES.ALL), customersController.getAll);
router.post('/', authorize(ROLES.SALES), customersController.create);
router.get('/export', authorize(ROLES.ADMIN_ONLY), customersController.exportExcel);
router.get('/:id', authorize(ROLES.ALL), customersController.getOne);
router.put('/:id', authorize(ROLES.SALES), customersController.update);
router.patch('/:id/status', authorize(ROLES.ADMIN_ONLY), customersController.updateStatus);
router.delete('/:id', authorize(ROLES.ADMIN_ONLY), customersController.softDelete);

// Communication logs
router.get('/:id/comm-logs', authorize(ROLES.SALES), customersController.getCommLogs);
router.post('/:id/comm-logs', authorize(ROLES.SALES), customersController.addCommLog);

module.exports = router;
