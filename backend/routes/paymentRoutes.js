const express = require('express');
const { getPayments, createPayment, updatePayment } = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
const operators = authorize('admin','staff');

router.route('/').get(getPayments).post(operators, createPayment);
router.route('/:id').put(authorize('admin'), updatePayment);

module.exports = router;
