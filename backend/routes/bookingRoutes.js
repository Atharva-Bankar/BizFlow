const express = require('express');
const { getBookings, getBookingById, createBooking, updateBooking, deleteBooking } = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getBookings).post(authorize('admin', 'staff', 'customer'), createBooking);
router.route('/:id').get(getBookingById).put(authorize('admin', 'staff'), updateBooking).delete(authorize('admin'), deleteBooking);

module.exports = router;
