/**
 * routes/settings.js — System Settings Routes
 */
const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticate } = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/rbac');
const multer = require('multer');

const logoUpload = multer({ dest: 'uploads/logos/', limits: { fileSize: 2 * 1024 * 1024 } });

router.use(authenticate, authorize(ROLES.ADMIN_ONLY));

router.get('/company', settingsController.getCompanyProfile);
router.put('/company', logoUpload.single('logo'), settingsController.updateCompanyProfile);
router.get('/exchange-rate', settingsController.getExchangeRate);
router.post('/exchange-rate', settingsController.setExchangeRate);
router.get('/number-series', settingsController.getNumberSeries);
router.put('/number-series/:module', settingsController.updateNumberSeries);

module.exports = router;
