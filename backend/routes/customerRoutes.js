const express = require('express');
const { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer } = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(authorize('admin', 'staff'), getCustomers).post(authorize('admin', 'staff'), createCustomer);
router.route('/:id').get(authorize('admin', 'staff'), getCustomerById).put(authorize('admin', 'staff'), updateCustomer).delete(authorize('admin'), deleteCustomer);

module.exports = router;