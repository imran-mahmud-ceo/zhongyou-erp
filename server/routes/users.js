/**
 * routes/users.js — User Management Routes (Admin only)
 */
const express = require('express');
const router = express.Router();
const usersController = require('../controllers/usersController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');

router.use(authenticate); // All routes require auth

router.get('/', authorize(ROLES.ADMIN_ONLY), usersController.getAll);
router.post('/', authorize(ROLES.ADMIN_ONLY), usersController.create);
router.get('/activity-logs', authorize(ROLES.ADMIN_ONLY), usersController.getActivityLogs);
router.get('/:id', authorize(ROLES.ADMIN_ONLY), usersController.getOne);
router.put('/:id', authorize(ROLES.ADMIN_ONLY), usersController.update);
router.patch('/:id/toggle-status', authorize(ROLES.ADMIN_ONLY), usersController.toggleStatus);
router.delete('/:id', authorize(['super_admin']), usersController.delete);

module.exports = router;
