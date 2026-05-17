/**
 * routes/purchaseOrders.js — Purchase Order Routes
 */
const express = require('express');
const router = express.Router();
const poController = require('../controllers/purchaseOrdersController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');
const multer = require('multer');
const path = require('path');

// Multer config for PI document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/po-documents'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `PI-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only PDF and image files are allowed'));
  },
});

router.use(authenticate);

router.get('/', authorize(ROLES.ALL), poController.getAll);
router.post('/', authorize(ROLES.PURCHASE), upload.single('piDocument'), poController.create);
router.get('/:id', authorize(ROLES.ALL), poController.getOne);
router.put('/:id', authorize(ROLES.PURCHASE), upload.single('piDocument'), poController.update);
router.patch('/:id/status', authorize(ROLES.ADMIN_INVENTORY), poController.updateStatus);
router.patch('/:id/approve', authorize(ROLES.ADMIN_INVENTORY), poController.approve);
router.post('/:id/email-supplier', authorize(ROLES.PURCHASE), poController.emailSupplier);
router.delete('/:id', authorize(ROLES.ADMIN_ONLY), poController.delete);

module.exports = router;
