const PDFDocument = require('pdfkit');

const generateInvoicePDF = (invoice) => {
  const doc = new PDFDocument({ margin: 50 });

  const primaryColor = '#2563EB';
  const textDark = '#1E293B';
  const textGray = '#64748B';
  const lineColor = '#E2E8F0';

  // ─── Header ────────────────────────────────────────────────────────────────
  doc.rect(0, 0, doc.page.width, 120).fill(primaryColor);

  doc.fillColor('#FFFFFF')
    .fontSize(28)
    .font('Helvetica-Bold')
    .text('BIZFLOW', 50, 35);

  doc.fontSize(10)
    .font('Helvetica')
    .text('Business Management Platform', 50, 68);

  doc.fontSize(22)
    .font('Helvetica-Bold')
    .text('INVOICE', 0, 35, { align: 'right', width: doc.page.width - 50 });

  doc.fontSize(11)
    .font('Helvetica')
    .text(invoice.invoiceNumber, 0, 65, { align: 'right', width: doc.page.width - 50 });

  doc.moveDown(4);
  doc.y = 140;

  // ─── Invoice Details ────────────────────────────────────────────────────────
  doc.fillColor(textDark).fontSize(10).font('Helvetica-Bold');

  const col1 = 50, col2 = 300;

  doc.text('BILLED TO:', col1, doc.y);
  doc.text('INVOICE DETAILS:', col2, doc.y - 14);

  doc.moveDown(0.5);
  doc.font('Helvetica').fillColor(textDark);

  const billY = doc.y;
  doc.text(invoice.customer?.name || 'N/A', col1, billY);
  doc.text(invoice.customer?.email || '', col1, billY + 15);
  doc.text(invoice.customer?.phone || '', col1, billY + 30);
  if (invoice.customer?.address) {
    doc.text(`${invoice.customer.address}, ${invoice.customer.city || ''}`, col1, billY + 45);
  }

  doc.fillColor(textGray).fontSize(9);
  doc.text('Invoice Date:', col2, billY);
  doc.text('Due Date:', col2, billY + 15);
  doc.text('Status:', col2, billY + 30);

  doc.fillColor(textDark).fontSize(9);
  const invoiceDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-IN') : 'N/A';
  const dueDate = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : 'N/A';
  doc.text(invoiceDate, col2 + 80, billY);
  doc.text(dueDate, col2 + 80, billY + 15);
  doc.text(invoice.paymentStatus?.toUpperCase() || 'PENDING', col2 + 80, billY + 30);

  // ─── Items Table ────────────────────────────────────────────────────────────
  const tableTop = billY + 85;
  doc.rect(50, tableTop, doc.page.width - 100, 25).fill(primaryColor);

  doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
  doc.text('DESCRIPTION', 60, tableTop + 8);
  doc.text('QTY', 320, tableTop + 8);
  doc.text('PRICE', 370, tableTop + 8);
  doc.text('TOTAL', 440, tableTop + 8);

  let rowY = tableTop + 30;
  doc.font('Helvetica').fillColor(textDark).fontSize(9);

  (invoice.items || []).forEach((item, i) => {
    if (i % 2 === 0) {
      doc.rect(50, rowY - 5, doc.page.width - 100, 22).fill('#F8FAFC');
    }
    doc.fillColor(textDark);
    doc.text(item.description || '', 60, rowY);
    doc.text(String(item.quantity || ''), 320, rowY);
    doc.text(`Rs.${(item.price || 0).toLocaleString('en-IN')}`, 370, rowY);
    doc.text(`Rs.${(item.total || 0).toLocaleString('en-IN')}`, 440, rowY);
    rowY += 22;
  });

  // ─── Totals ─────────────────────────────────────────────────────────────────
  const totalsY = rowY + 15;
  doc.moveTo(50, totalsY).lineTo(doc.page.width - 50, totalsY).strokeColor(lineColor).stroke();

  const lCol = 350, vCol = 460;
  doc.fillColor(textGray).fontSize(9);
  doc.text('Subtotal:', lCol, totalsY + 10);
  doc.text('Tax:', lCol, totalsY + 25);
  doc.text('Discount:', lCol, totalsY + 40);

  doc.fillColor(textDark);
  doc.text(`Rs.${(invoice.subtotal || 0).toLocaleString('en-IN')}`, vCol, totalsY + 10);
  doc.text(`Rs.${(invoice.taxAmount || 0).toLocaleString('en-IN')} (${invoice.taxRate || 0}%)`, vCol, totalsY + 25);
  doc.text(`-Rs.${(invoice.discount || 0).toLocaleString('en-IN')}`, vCol, totalsY + 40);

  const totalBoxY = totalsY + 60;
  doc.rect(330, totalBoxY, doc.page.width - 380, 30).fill(primaryColor);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
  doc.text('TOTAL:', 340, totalBoxY + 9);
  doc.text(`Rs.${(invoice.total || 0).toLocaleString('en-IN')}`, vCol, totalBoxY + 9);

  // ─── Notes & Footer ─────────────────────────────────────────────────────────
  if (invoice.notes) {
    doc.fillColor(textGray).font('Helvetica').fontSize(9).moveDown(4);
    doc.text('Notes:', 50, totalBoxY + 55, { font: 'Helvetica-Bold' });
    doc.text(invoice.notes, 50, totalBoxY + 70);
  }

  doc.fillColor(textGray).fontSize(8).font('Helvetica')
    .text('Thank you for your business!', 50, doc.page.height - 60, { align: 'center', width: doc.page.width - 100 });

  return doc;
};

module.exports = generateInvoicePDF;
