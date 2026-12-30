const express = require('express');
const { getRevenueReport, getExpenseReport, getProfitReport, getBookingReport, getCustomerReport } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/revenue', getRevenueReport);
router.get('/expenses', getExpenseReport);
router.get('/profit', getProfitReport);
router.get('/bookings', getBookingReport);
router.get('/customers', getCustomerReport);

module.exports = router;
