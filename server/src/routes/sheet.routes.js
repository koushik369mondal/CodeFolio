const express = require('express');
const router = express.Router();
const { getSheets, getSheetBySlug } = require('../controllers/sheet.controller');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getSheets);
router.get('/:slug', getSheetBySlug);

module.exports = router;
