const express = require('express');
const { getDashboardStats, getRevenueData, getBookingData, getRecentData } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, authorize('admin', 'staff'));

router.get('/stats', getDashboardStats);
router.get('/revenue', getRevenueData);
router.get('/bookings', getBookingData);
router.get('/recent', getRecentData);

module.exports = router;
