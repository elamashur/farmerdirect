const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');
const { createBill, getBillStatus, verifyWebhookSignature } = require('../services/billplz');
const { processCommission } = require('../middleware/commission');
const { sendWhatsApp, templates } = require('../services/whatsapp');

// Create Billplz FPX bill for an order
router.post('/create-bill', authMiddleware, async (req, res) => {
  try {
    const { order_id } = req.body;

    const { data: order, error } = await supabase
      .from('orders')
      .select('*, profiles!buyer_id(full_name, phone, email:id), farmer_profiles!farmer_id(farm_name)')
      .eq('id', order_id)
      .single();

    if (error || !order) return res.status(404).json({ error: 'Order not found' });
    if (order.buyer_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    if (order.payment_status === 'paid') return res.status(400).json({ error: 'Order already paid' });

    // Get buyer email from auth
    const { data: { user } } = await supabase.auth.admin.getUserById(req.user.id);

    const bill = await createBill({
      name: order.profiles?.full_name || 'FarmDirect Buyer',
      email: user?.email || 'buyer@farmdirect.my',
      phone: order.profiles?.phone || '',
      amount: order.total_amount,
      description: `FarmDirect - ${order.farmer_profiles?.farm_name} - Order ${order.id.slice(0, 8)}`,
      orderId: order.id,
      redirectUrl: `${process.env.FRONTEND_URL}/buyer/orders`
    });

    if (!bill.success) return res.status(500).json({ error: 'Failed to create payment bill' });

    // Save bill ID to order
    await supabase
      .from('orders')
      .update({ billplz_bill_id: bill.bill_id })
      .eq('id', order_id);

    res.json({ bill_url: bill.url, bill_id: bill.bill_id, mock: bill.mock || false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Billplz webhook callback (called by Billplz after payment)
router.post('/callback', express.urlencoded({ extended: true }), async (req, res) => {
  try {
    const { id: billId, paid, paid_at, x_signature } = req.body;

    // Verify signature
    if (!verifyWebhookSignature(req.body)) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    if (paid !== 'true') {
      return res.status(200).json({ received: true, paid: false });
    }

    // Find order by bill ID
    const { data: order, error } = await supabase
      .from('orders')
      .select('*, profiles!buyer_id(phone, full_name), farmer_profiles!farmer_id(farm_name), farmer_id')
      .eq('billplz_bill_id', billId)
      .single();

    if (error || !order) {
      console.error('Order not found for bill:', billId);
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.payment_status === 'paid') {
      return res.status(200).json({ received: true, already_paid: true });
    }

    // Process commission deduction
    await processCommission(order.id);

    // Update order status to confirmed
    await supabase
      .from('orders')
      .update({ status: 'confirmed' })
      .eq('id', order.id);

    // Get farmer phone
    const { data: farmerProfile } = await supabase
      .from('profiles')
      .select('phone')
      .eq('id', order.farmer_id)
      .single();

    // Notify farmer payment received
    if (farmerProfile?.phone) {
      await sendWhatsApp(
        farmerProfile.phone,
        templates.paymentConfirmed(order.id.slice(0, 8), order.total_amount.toFixed(2))
      );
    }

    // Notify buyer order confirmed
    if (order.profiles?.phone) {
      await sendWhatsApp(
        order.profiles.phone,
        templates.orderConfirmed(order.farmer_profiles?.farm_name, order.id.slice(0, 8))
      );
    }

    res.status(200).json({ received: true, paid: true });
  } catch (err) {
    console.error('Payment callback error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Check payment status
router.get('/status/:billId', authMiddleware, async (req, res) => {
  try {
    const result = await getBillStatus(req.params.billId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
