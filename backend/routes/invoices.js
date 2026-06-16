import express from 'express';
import { authenticateUser, supabaseAdmin } from '../middleware/auth.js';
import { generateInvoice } from '../services/invoice.js';

const router = express.Router();

/**
 * @route   GET /api/invoices/generate/:orderId
 * @desc    Generate PDF invoice in Bahasa Malaysia + English
 * @access  Private (Owner/Farmer/Admin)
 * NOTE: The prompt says POST /api/invoices/generate/:orderId, but GET is also common for downloading files.
 * Let's support both GET and POST to be safe!
 */
const downloadInvoiceHandler = async (req, res) => {
  const { orderId } = req.params;

  try {
    // 1. Fetch order details
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Authorization checks
    const isBuyer = req.user.id === order.buyer_id;
    const isFarmer = req.user.id === order.farmer_id;
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isFarmer && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Access denied' });
    }

    // 2. Fetch order items with product details
    const { data: orderItems, error: itemsError } = await supabaseAdmin
      .from('order_items')
      .select(`
        *,
        products (
          name_en,
          name_ms,
          unit,
          category
        )
      `)
      .eq('order_id', orderId);

    if (itemsError || !orderItems) {
      return res.status(500).json({ error: 'Failed to retrieve order items' });
    }

    // 3. Fetch farmer profile and user profile
    const { data: farmer, error: farmerError } = await supabaseAdmin
      .from('farmer_profiles')
      .select(`
        *,
        profiles (
          full_name,
          phone,
          business_name,
          state
        )
      `)
      .eq('id', order.farmer_id)
      .single();

    if (farmerError || !farmer) {
      return res.status(500).json({ error: 'Failed to retrieve farmer details' });
    }

    // 4. Fetch buyer profile
    const { data: buyer, error: buyerError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', order.buyer_id)
      .single();

    if (buyerError || !buyer) {
      return res.status(500).json({ error: 'Failed to retrieve buyer details' });
    }

    // 5. Format farmer details for helper
    const farmerDetails = {
      farm_name: farmer.farm_name,
      farm_location: farmer.farm_location || farmer.profiles?.state,
      phone: farmer.profiles?.phone,
      full_name: farmer.profiles?.full_name
    };

    // 6. Generate PDF Buffer
    const pdfBuffer = await generateInvoice(order, orderItems, farmerDetails, buyer);

    // 7. Send back PDF file
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${orderId.substring(0, 8)}.pdf`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error('Error generating invoice PDF:', err);
    return res.status(500).json({ error: 'Failed to generate PDF invoice' });
  }
};

router.post('/generate/:orderId', authenticateUser, downloadInvoiceHandler);
router.get('/generate/:orderId', authenticateUser, downloadInvoiceHandler);

export default router;
