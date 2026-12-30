const express = require('express');
const { getInvoices, getInvoiceById, createInvoice, updateInvoice, deleteInvoice, downloadInvoicePDF } = require('../controllers/invoiceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
const operators = authorize('admin','staff');

router.route('/').get(getInvoices).post(operators, createInvoice);
router.route('/:id').get(getInvoiceById).put(operators, updateInvoice).delete(authorize('admin'), deleteInvoice);
router.get('/:id/pdf', downloadInvoicePDF);

module.exports = router;
