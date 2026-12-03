const express = require('express');
const { getDashboardStats } = require('../controllers/adminController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

const router = express.Router();

router.use(authenticate, authorize('admin'));
router.get('/dashboard', getDashboardStats);

module.exports = router;
