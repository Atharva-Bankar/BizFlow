const express = require('express');
const { getServices, getServiceById, createService, updateService, deleteService } = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(getServices).post(authorize('admin'), createService);
router.route('/:id').get(getServiceById).put(authorize('admin'), updateService).delete(authorize('admin'), deleteService);

module.exports = router;
