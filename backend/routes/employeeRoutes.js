const express = require('express');
const { getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee } = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, authorize('admin', 'staff'));

router.route('/').get(getEmployees).post(authorize('admin'), createEmployee);
router.route('/:id').get(getEmployeeById).put(authorize('admin'), updateEmployee).delete(authorize('admin'), deleteEmployee);

module.exports = router;
