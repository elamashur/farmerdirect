const PDFDocument = require('pdfkit');

function generateInvoice(order, res) {
  const doc = new PDFDocument({ margin: 50 });

  // Pipe to response
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.id}.pdf`);
  doc.pipe(res);

  // Header
  doc.fillColor('#1B4332').fontSize(28).text('FarmDirect', 50, 50);
  doc.fillColor('#40916C').fontSize(12).text('Dari Ladang ke Kedai Anda', 50, 82);
  doc.fillColor('#555').fontSize(10).text('farmdirect.my  |  support@farmdirect.my', 50, 96);

  doc.moveTo(50, 115).lineTo(545, 115).stroke('#40916C');

  // Invoice title
  doc.fillColor('#1B4332').fontSize(18).text('INVOIS / INVOICE', 50, 130);
  doc.fillColor('#555').fontSize(10)
    .text(`No. Invois: ${order.id}`, 50, 158)
    .text(`Tarikh: ${new Date(order.created_at).toLocaleDateString('ms-MY')}`, 50, 172)
    .text(`Status Bayaran: ${order.payment_status === 'paid' ? 'DIBAYAR / PAID' : 'BELUM BAYAR'}`, 50, 186);

  // Buyer info
  doc.fillColor('#1B4332').fontSize(12).text('Pembeli / Buyer:', 50, 220);
  doc.fillColor('#333').fontSize(10)
    .text(order.buyer_name || 'N/A', 50, 238)
    .text(order.delivery_address || '', 50, 252);

  // Farmer info
  doc.fillColor('#1B4332').fontSize(12).text('Pembekal / Supplier:', 300, 220);
  doc.fillColor('#333').fontSize(10)
    .text(order.farm_name || 'N/A', 300, 238)
    .text(order.farmer_state || '', 300, 252);

  doc.moveTo(50, 280).lineTo(545, 280).stroke('#ddd');

  // Table header
  doc.fillColor('#1B4332').fontSize(10)
    .text('Produk / Product', 50, 295)
    .text('Qty', 300, 295)
    .text('Harga / Price', 370, 295)
    .text('Jumlah / Total', 460, 295);

  doc.moveTo(50, 310).lineTo(545, 310).stroke('#ddd');

  // Items
  let y = 325;
  (order.order_items || []).forEach(item => {
    doc.fillColor('#333').fontSize(10)
      .text(item.product_name || item.product_id, 50, y)
      .text(`${item.qty} ${item.unit || ''}`, 300, y)
      .text(`RM ${parseFloat(item.unit_price).toFixed(2)}`, 370, y)
      .text(`RM ${parseFloat(item.subtotal).toFixed(2)}`, 460, y);
    y += 20;
  });

  doc.moveTo(50, y + 5).lineTo(545, y + 5).stroke('#ddd');

  // Totals
  y += 20;
  doc.fillColor('#555').fontSize(10)
    .text('Subtotal:', 380, y)
    .text(`RM ${parseFloat(order.total_amount).toFixed(2)}`, 460, y);

  y += 16;
  doc.fillColor('#E76F51').fontSize(10)
    .text('Yuran Platform (8%) / Platform Fee:', 300, y)
    .text(`- RM ${parseFloat(order.commission_amount || 0).toFixed(2)}`, 460, y);

  y += 16;
  doc.fillColor('#1B4332').fontSize(12)
    .text('JUMLAH BAYARAN / TOTAL PAID:', 300, y)
    .text(`RM ${parseFloat(order.total_amount).toFixed(2)}`, 460, y);

  // Footer
  doc.moveTo(50, y + 40).lineTo(545, y + 40).stroke('#40916C');
  doc.fillColor('#888').fontSize(9)
    .text('Terima kasih kerana menggunakan FarmDirect. Menyokong petani tempatan Malaysia.', 50, y + 50, { align: 'center', width: 495 })
    .text('Thank you for using FarmDirect. Supporting local Malaysian farmers.', 50, y + 64, { align: 'center', width: 495 });

  doc.end();
}

module.exports = { generateInvoice };
