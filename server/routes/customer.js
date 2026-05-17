const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

// Customers can access these routes
router.get('/catalog', authorize(['customer']), customerController.getCatalog);
router.post('/orders', authorize(['customer']), customerController.placeOrder);
router.get('/orders', authorize(['customer']), customerController.getMyOrders);

module.exports = router;
