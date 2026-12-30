const express = require('express');
const { getTasks, createTask, updateTask, deleteTask } = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').get(authorize('admin', 'staff'), getTasks).post(authorize('admin'), createTask);
router.route('/:id').put(authorize('admin', 'staff'), updateTask).delete(authorize('admin'), deleteTask);

module.exports = router;
