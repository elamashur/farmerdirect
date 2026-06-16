import express from 'express';
import { authenticateUser, supabaseAdmin } from '../middleware/auth.js';
import * as billplz from '../services/billplz.js';
import * as whatsapp from '../services/whatsapp.js';
import { processOrderCommissionAndPayout } from '../middleware/commission.js';

const router = express.Router();

/**
 * @route   POST /api/payments/create-bill
 * @desc    Create a Billplz FPX payment bill for an order
 * @access  Private (Buyer)
 */
router.post('/create-bill', authenticateUser, async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    return res.status(400).json({ error: 'Order ID is required' });
  }

  try {
    // 1. Fetch order details to ensure it exists and belongs to the user
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You do not own this order' });
    }

    if (order.payment_status === 'paid') {
      return res.status(400).json({ error: 'Order has already been paid' });
    }

    // 2. Prepare callback and redirect URLs
    const baseBackendUrl = process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`;
    const callbackUrl = `${baseBackendUrl}/api/payments/callback`;
    
    const baseFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const redirectUrl = `${baseFrontendUrl}/buyer/orders?status=completed&order_id=${orderId}`;

    // 3. Invoke Billplz API to create a bill
    const description = `FarmDirect Order #${orderId.substring(0, 8).toUpperCase()}`;
    const billData = await billplz.createBill({
      orderId: order.id,
      amount: order.total_amount,
      buyerName: req.user.full_name || 'Pembeli FarmDirect',
      buyerEmail: req.user.email,
      buyerPhone: req.user.phone || '',
      description,
      callbackUrl,
      redirectUrl
    });

    // 4. Update the order with Billplz bill ID
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({ billplz_bill_id: billData.billId })
      .eq('id', orderId);

    if (updateError) {
      console.error(`Failed to store billplz_bill_id in order: ${updateError.message}`);
    }

    // 5. Return bill URL to frontend
    return res.json({
      billId: billData.billId,
      billUrl: billData.billUrl
    });
  } catch (err) {
    console.error('Error creating payment bill:', err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
});

/**
 * @route   POST /api/payments/callback
 * @desc    Billplz Webhook Web Callback (No auth - uses HMAC X-Signature verification)
 * @access  Public
 */
router.post('/callback', async (req, res) => {
  console.log('Received Billplz Payment Webhook Callback:', req.body);

  const signatureHeader = req.headers['x-signature'];

  // 1. Verify Callback Authenticity
  const isValidSignature = billplz.verifyCallback(req.body, signatureHeader);
  if (!isValidSignature) {
    console.warn('Billplz Callback verification failed! Signature mismatch.');
    return res.status(401).json({ error: 'Unauthorized: Invalid signature' });
  }

  // 2. Process payment status
  // Billplz body params: id (bill id), paid (true/false), state, paid_at, amount, etc.
  const { id: billId, paid, transaction_id: transId } = req.body;
  const isPaid = String(paid) === 'true';

  if (!isPaid) {
    console.log(`Payment failed or pending for bill: ${billId}`);
    return res.json({ status: 'ignored', reason: 'Not paid' });
  }

  try {
    // 3. Find the order corresponding to this bill ID
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        payment_status,
        total_amount,
        farmer_id,
        farmer_profile:farmer_id (
          profiles (
            phone
          )
        )
      `)
      .eq('billplz_bill_id', billId)
      .single();

    if (orderError || !order) {
      console.error(`Order not found for Billplz Bill ID: ${billId}`);
      return res.status(444).json({ error: 'Order matching bill ID not found' });
    }

    if (order.payment_status === 'paid') {
      console.log(`Order ${order.id} was already marked as paid.`);
      return res.json({ status: 'completed', message: 'Already processed' });
    }

    // 4. Trigger Commission & Payout calculations, updates transactions table
    const result = await processOrderCommissionAndPayout(order.id, transId || billId);
    console.log('Payout commission calculations completed successfully:', result);

    // 5. Send WhatsApp notification to farmer: payment confirmed!
    const farmerPhone = order.farmer_profile?.profiles?.phone;
    if (farmerPhone) {
      await whatsapp.notifyFarmerPaymentConfirmed(farmerPhone, order.id, order.total_amount);
    }

    return res.json({
      status: 'completed',
      message: 'Payment verified and payout commission processed successfully',
      data: result
    });
  } catch (err) {
    console.error('Error processing payment callback:', err);
    return res.status(500).json({ error: 'Callback processing failed' });
  }
});

/**
 * @route   GET /api/payments/status/:billId
 * @desc    Check and query real-time payment status of a bill directly from Billplz
 * @access  Private (Auth user)
 */
router.get('/status/:billId', authenticateUser, async (req, res) => {
  const { billId } = req.params;

  try {
    // 1. Fetch from Billplz
    const billDetails = await billplz.getBillStatus(billId);
    const isPaid = billDetails.paid;

    // 2. If paid in Billplz but pending in local database, sync it manually
    if (isPaid) {
      const { data: order } = await supabaseAdmin
        .from('orders')
        .select('id, payment_status, total_amount, farmer_profile:farmer_id (profiles(phone))')
        .eq('billplz_bill_id', billId)
        .single();

      if (order && order.payment_status !== 'paid') {
        const result = await processOrderCommissionAndPayout(order.id, billDetails.transaction_id || billId);
        
        const farmerPhone = order.farmer_profile?.profiles?.phone;
        if (farmerPhone) {
          await whatsapp.notifyFarmerPaymentConfirmed(farmerPhone, order.id, order.total_amount);
        }
        
        return res.json({
          paid: true,
          status: 'synced',
          details: billDetails,
          payoutResult: result
        });
      }
    }

    return res.json({
      paid: isPaid,
      state: billDetails.state,
      details: billDetails
    });
  } catch (err) {
    console.error('Error checking bill status:', err);
    return res.status(500).json({ error: 'Failed to retrieve bill status' });
  }
});

export default router;
