const express = require('express');
const { exportUserDataJson } = require('../controllers/exportController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/json', exportUserDataJson);

module.exports = router;
