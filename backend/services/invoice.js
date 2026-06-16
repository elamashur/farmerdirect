import PDFDocument from 'pdfkit';

/**
 * Generates a PDF invoice buffer for a FarmDirect order.
 * Uses a neat, clean, double-column layout with green theme accents.
 * 
 * @param {object} order - Order object
 * @param {array} orderItems - Array of order items with product details
 * @param {object} farmer - Farmer profile details
 * @param {object} buyer - Buyer profile details
 * @returns {Promise<Buffer>} PDF file buffer
 */
export function generateInvoice(order, orderItems, farmer, buyer) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers = [];

      doc.on('data', data => buffers.push(data));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', err => reject(err));

      // Theme Colors
      const primaryColor = '#1B4332'; // Forest Green
      const secondaryColor = '#40916C'; // Leaf Green
      const lightMint = '#F0F4F0';
      const textDark = '#1A1A2E';
      const textGray = '#4A5568';
      const textLight = '#718096';

      // ─── Header Section ───
      doc.rect(0, 0, 595.28, 110)
         .fill(primaryColor);

      doc.fillColor('#FFFFFF')
         .fontSize(22)
         .font('Helvetica-Bold')
         .text('FarmDirect Malaysia', 50, 30);

      doc.fontSize(10)
         .font('Helvetica')
         .text('INVOIS / INVOICE', 50, 60)
         .text('B2B Marketplace: Ladang ke Kedai', 50, 75);

      // Status Badge
      const isPaid = order.payment_status === 'paid';
      doc.rect(420, 35, 125, 40)
         .fill(isPaid ? '#38A169' : '#DD6B20');

      doc.fillColor('#FFFFFF')
         .fontSize(12)
         .font('Helvetica-Bold')
         .text(isPaid ? 'DIBAAYAR / PAID' : 'TERTUNGGAK / UNPAID', 425, 48, { width: 115, align: 'center' });

      // Move down below header
      let y = 140;

      // ─── Metadata Details ───
      doc.fillColor(textDark)
         .font('Helvetica-Bold')
         .fontSize(10)
         .text('No. Pesanan / Order ID:', 50, y)
         .font('Helvetica')
         .text(order.id.toUpperCase(), 180, y);

      doc.font('Helvetica-Bold')
         .text('Tarikh / Date:', 50, y + 15)
         .font('Helvetica')
         .text(new Date(order.created_at).toLocaleDateString('ms-MY'), 180, y + 15);

      doc.font('Helvetica-Bold')
         .text('Tarikh Hantar / Delivery Date:', 50, y + 30)
         .font('Helvetica')
         .text(order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ms-MY') : 'TBD', 180, y + 30);

      y += 60;

      // ─── Addresses (Two Columns) ───
      // Col 1: Seller (Farmer)
      doc.fillColor(primaryColor)
         .font('Helvetica-Bold')
         .fontSize(11)
         .text('PENJUAL (PELADANG) / SELLER (FARMER)', 50, y);

      doc.fillColor(textDark)
         .font('Helvetica-Bold')
         .fontSize(10)
         .text(farmer.farm_name || 'Peladang FarmDirect', 50, y + 18);

      doc.fillColor(textGray)
         .font('Helvetica')
         .fontSize(9)
         .text(farmer.farm_location || 'Lokasi tidak didaftar', 50, y + 32, { width: 220 })
         .text(`Tel: ${farmer.phone || '-'}`, 50, y + 65);

      // Col 2: Buyer (Grocery Store)
      doc.fillColor(primaryColor)
         .font('Helvetica-Bold')
         .fontSize(11)
         .text('PEMBELI (KEDAI) / BUYER (GROCERY)', 320, y);

      doc.fillColor(textDark)
         .font('Helvetica-Bold')
         .fontSize(10)
         .text(buyer.business_name || buyer.full_name || 'Pembeli FarmDirect', 320, y + 18);

      doc.fillColor(textGray)
         .font('Helvetica')
         .fontSize(9)
         .text(order.delivery_address || buyer.state || 'Alamat penghantaran', 320, y + 32, { width: 220 })
         .text(`Tel: ${buyer.phone || '-'}`, 320, y + 65);

      y += 100;

      // ─── Items Table Header ───
      doc.rect(50, y, 495, 20)
         .fill(secondaryColor);

      doc.fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .fontSize(9)
         .text('Produk / Product', 60, y + 6)
         .text('Kategori / Category', 230, y + 6)
         .text('Harga/Unit', 330, y + 6)
         .text('Kuantiti / Qty', 410, y + 6)
         .text('Jumlah / Subtotal', 475, y + 6);

      y += 20;

      // ─── Table Rows ───
      doc.fillColor(textDark)
         .font('Helvetica');

      orderItems.forEach((item, index) => {
        // Alternating row background
        if (index % 2 === 0) {
          doc.rect(50, y, 495, 22).fill(lightMint);
        }

        doc.fillColor(textDark)
           .text(item.products?.name_ms || item.products?.name_en || 'Produk', 60, y + 6, { width: 160, lineBreak: false })
           .text(item.products?.category || 'Lain-lain', 230, y + 6)
           .text(`RM ${parseFloat(item.unit_price).toFixed(2)}`, 330, y + 6)
           .text(`${parseFloat(item.qty).toFixed(0)} ${item.products?.unit || 'kg'}`, 410, y + 6)
           .text(`RM ${parseFloat(item.subtotal).toFixed(2)}`, 475, y + 6);

        y += 22;
      });

      // Divider line
      doc.moveTo(50, y + 5)
         .lineTo(545, y + 5)
         .strokeColor(textLight)
         .lineWidth(0.5)
         .stroke();

      y += 15;

      // ─── Financial Summaries (Right-aligned layout) ───
      const summaryStartX = 300;
      doc.fontSize(10);

      // Gross total
      doc.font('Helvetica-Bold')
         .text('Jumlah Kasar / Gross Total:', summaryStartX, y)
         .text(`RM ${totalAmount.toFixed(2)}`, 475, y);

      y += 18;

      // Platform commission
      const commission = parseFloat(order.commission_amount || 0);
      doc.fillColor(order.commission_amount > 0 ? '#E53E3E' : textGray)
         .font('Helvetica')
         .text('Caj Platform / Platform Fee (8%):', summaryStartX, y)
         .text(`- RM ${commission.toFixed(2)}`, 475, y);

      y += 18;

      // Farmer payout
      const payout = parseFloat(order.farmer_payout || (totalAmount - commission));
      doc.fillColor('#38A169')
         .font('Helvetica-Bold')
         .text('Bayaran Peladang / Farmer Net:', summaryStartX, y)
         .text(`RM ${payout.toFixed(2)}`, 475, y);

      y += 40;

      // ─── Instructions / Notes ───
      if (order.notes) {
        doc.fillColor(textDark)
           .font('Helvetica-Bold')
           .fontSize(9)
           .text('Nota Pesanan / Order Notes:', 50, y - 20)
           .font('Helvetica')
           .fillColor(textGray)
           .text(order.notes, 50, y - 8, { width: 220 });
      }

      // ─── Footer ───
      doc.moveTo(50, 750)
         .lineTo(545, 750)
         .strokeColor(primaryColor)
         .lineWidth(1)
         .stroke();

      doc.fillColor(textLight)
         .fontSize(9)
         .font('Helvetica-Oblique')
         .text('Terima kasih kerana menyokong rantaian bekalan makanan tempatan yang adil.', 50, 760, { align: 'center' })
         .text('Thank you for supporting a fair local food supply chain.', 50, 772, { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
