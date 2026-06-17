const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');
const { sendWhatsApp, templates } = require('../services/whatsapp');
const { generateInvoice } = require('../services/invoice');

// Place new order
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      farmer_id, items, delivery_address, delivery_date,
      notes, is_subscription, subscription_frequency
    } = req.body;

    // Calculate total from items
    let total = 0;
    const enrichedItems = [];

    for (const item of items) {
      const { data: product } = await supabase
        .from('products')
        .select('price_per_unit, name_en, unit, available_qty')
        .eq('id', item.product_id)
        .single();

      if (!product) return res.status(400).json({ error: `Product ${item.product_id} not found` });
      if (product.available_qty < item.qty) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name_en}` });
      }

      const subtotal = parseFloat((product.price_per_unit * item.qty).toFixed(2));
      total += subtotal;
      enrichedItems.push({
        product_id: item.product_id,
        qty: item.qty,
        unit_price: product.price_per_unit,
        subtotal,
        product_name: product.name_en,
        unit: product.unit
      });
    }

    const commission = parseFloat((total * 0.08).toFixed(2));
    const farmerPayout = parseFloat((total - commission).toFixed(2));

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        buyer_id: req.user.id,
        farmer_id,
        total_amount: total,
        commission_amount: commission,
        farmer_payout: farmerPayout,
        delivery_address,
        delivery_date,
        notes,
        is_subscription: is_subscription || false,
        subscription_frequency: subscription_frequency || null,
        status: 'pending',
        payment_status: 'pending'
      })
      .select()
      .single();

    if (orderError) return res.status(400).json({ error: orderError.message });

    // Insert order items
    const itemsWithOrderId = enrichedItems.map(item => ({
      ...item,
      order_id: order.id
    }));

    await supabase.from('order_items').insert(itemsWithOrderId);

    // Reduce product stock
    for (const item of items) {
      const { data: product } = await supabase
        .from('products')
        .select('available_qty')
        .eq('id', item.product_id)
        .single();

      await supabase
        .from('products')
        .update({ available_qty: product.available_qty - item.qty })
        .eq('id', item.product_id);
    }

    // Notify farmer via WhatsApp
    const { data: farmerProfile } = await supabase
      .from('profiles')
      .select('phone, full_name')
      .eq('id', farmer_id)
      .single();

    if (farmerProfile?.phone) {
      await sendWhatsApp(
        farmerProfile.phone,
        templates.newOrder(req.profile?.full_name || 'Pembeli', total.toFixed(2), order.id.slice(0, 8))
      );
    }

    res.status(201).json({ ...order, order_items: enrichedItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get order by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*), profiles!buyer_id(full_name, phone), farmer_profiles!farmer_id(farm_name, farm_location)')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Order not found' });

    // Only allow buyer, farmer, or admin
    if (data.buyer_id !== req.user.id && data.farmer_id !== req.user.id && req.profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update order status (farmer confirms/dispatches)
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['confirmed', 'dispatched', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const { data: order } = await supabase
      .from('orders')
      .select('*, profiles!buyer_id(phone, full_name), farmer_profiles!farmer_id(farm_name)')
      .eq('id', req.params.id)
      .single();

    if (!order) return res.status(404).json({ error: 'Order not found' });

    const { data: updated, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // WhatsApp notifications on status change
    const buyerPhone = order.profiles?.phone;
    if (buyerPhone) {
      if (status === 'confirmed') {
        await sendWhatsApp(buyerPhone, templates.orderConfirmed(
          order.farmer_profiles?.farm_name, order.id.slice(0, 8)
        ));
      } else if (status === 'dispatched') {
        await sendWhatsApp(buyerPhone, templates.orderDispatched(
          order.id.slice(0, 8), order.delivery_date
        ));
      } else if (status === 'delivered') {
        await sendWhatsApp(buyerPhone, templates.orderDelivered(order.id.slice(0, 8)));
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all orders for a buyer
router.get('/buyer/:buyerId', authMiddleware, async (req, res) => {
  try {
    if (req.user.id !== req.params.buyerId && req.profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*), farmer_profiles!farmer_id(farm_name, farm_location)')
      .eq('buyer_id', req.params.buyerId)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all orders for a farmer
router.get('/farmer/:farmerId', authMiddleware, async (req, res) => {
  try {
    if (req.user.id !== req.params.farmerId && req.profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*), profiles!buyer_id(full_name, phone, business_name)')
      .eq('farmer_id', req.params.farmerId)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Set recurring subscription
router.post('/:id/subscribe', authMiddleware, async (req, res) => {
  try {
    const { frequency } = req.body;
    const { data, error } = await supabase
      .from('orders')
      .update({ is_subscription: true, subscription_frequency: frequency })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate invoice PDF
router.get('/:id/invoice', authMiddleware, async (req, res) => {
  try {
    const { data: order, error } = await supabase
      .from('orders')
      .select('*, order_items(*), profiles!buyer_id(full_name, business_name), farmer_profiles!farmer_id(farm_name, farm_location)')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Order not found' });

    const enrichedOrder = {
      ...order,
      buyer_name: order.profiles?.business_name || order.profiles?.full_name,
      farm_name: order.farmer_profiles?.farm_name,
      farmer_state: order.farmer_profiles?.farm_location
    };

    generateInvoice(enrichedOrder, res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
