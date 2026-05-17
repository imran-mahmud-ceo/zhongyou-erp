/**
 * routes/lc.js — LC / Import Payment Tracking Routes
 */
const express = require('express');
const router = express.Router();
const lcController = require('../controllers/lcController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/lc-documents'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `LC-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    allowed.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Only PDF/image allowed'));
  },
});

router.use(authenticate);

router.get('/', authorize(ROLES.FINANCE_MANAGER), lcController.getAll);
router.post('/', authorize([...ROLES.PURCHASE, 'accountant']), upload.single('lcDocument'), lcController.create);
router.get('/expiring', authorize(ROLES.ALL), lcController.getExpiring); // Dashboard alert
router.get('/:id', authorize(ROLES.FINANCE_MANAGER), lcController.getOne);
router.put('/:id', authorize([...ROLES.PURCHASE, 'accountant']), upload.single('lcDocument'), lcController.update);
router.post('/:id/amendments', authorize(ROLES.FINANCE_MANAGER), lcController.addAmendment);
router.patch('/:id/status', authorize(ROLES.FINANCE_MANAGER), lcController.updateStatus);
router.delete('/:id', authorize(ROLES.ADMIN_ONLY), lcController.delete);

module.exports = router;
