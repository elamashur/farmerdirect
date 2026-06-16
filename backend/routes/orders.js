import express from 'express';
import { authenticateUser, supabaseAdmin } from '../middleware/auth.js';
import * as whatsapp from '../services/whatsapp.js';

const router = express.Router();

/**
 * @route   POST /api/orders
 * @desc    Place a new order (Grocery Buyer)
 * @access  Private (Buyer)
 */
router.post('/', authenticateUser, async (req, res) => {
  const {
    farmer_id,
    items,
    delivery_address,
    delivery_date,
    notes,
    is_subscription,
    subscription_frequency
  } = req.body;

  if (!farmer_id || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing farmer ID or order items' });
  }

  try {
    // 1. Verify farmer profile exists and is active
    const { data: farmer, error: farmerError } = await supabaseAdmin
      .from('farmer_profiles')
      .select(`
        id,
        farm_name,
        profiles (
          phone,
          full_name
        )
      `)
      .eq('id', farmer_id)
      .eq('is_active', true)
      .single();

    if (farmerError || !farmer) {
      return res.status(400).json({ error: 'Farmer profile not found or inactive' });
    }

    // 2. Fetch product details to calculate correct price/totals and verify stock
    const productIds = items.map(item => item.product_id);
    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from('products')
      .select('*')
      .in('id', productIds)
      .eq('farmer_id', farmer_id);

    if (productsError || !dbProducts || dbProducts.length !== productIds.length) {
      return res.status(400).json({ error: 'Some products were not found or do not belong to the selected farmer' });
    }

    // Map products for easy lookup
    const productsMap = {};
    dbProducts.forEach(p => {
      productsMap[p.id] = p;
    });

    let totalAmount = 0;
    const orderItemsToInsert = [];

    // Verify stock and calculate totals
    for (const item of items) {
      const product = productsMap[item.product_id];
      if (!product.is_available) {
        return res.status(400).json({ error: `Product "${product.name_en}" is currently unavailable` });
      }

      const orderQty = parseFloat(item.qty);
      if (orderQty < parseFloat(product.min_order_qty)) {
        return res.status(400).json({ 
          error: `Minimum order quantity for "${product.name_en}" is ${product.min_order_qty} ${product.unit}` 
        });
      }

      if (parseFloat(product.available_qty) < orderQty) {
        return res.status(400).json({ 
          error: `Insufficient stock for "${product.name_en}". Available: ${product.available_qty} ${product.unit}` 
        });
      }

      const unitPrice = parseFloat(product.price_per_unit);
      const subtotal = Math.round(unitPrice * orderQty * 100) / 100;
      totalAmount += subtotal;

      orderItemsToInsert.push({
        product_id: product.id,
        qty: orderQty,
        unit_price: unitPrice,
        subtotal: subtotal
      });
    }

    // 3. Create the order record
    // The DB trigger `tr_calculate_commission` will auto-calculate commission and payouts.
    const { data: newOrder, error: orderInsertError } = await supabaseAdmin
      .from('orders')
      .insert({
        buyer_id: req.user.id,
        farmer_id,
        status: 'pending',
        total_amount: totalAmount,
        delivery_address: delivery_address || req.user.business_name || '',
        delivery_date: delivery_date || null,
        notes: notes || '',
        is_subscription: !!is_subscription,
        subscription_frequency: is_subscription ? (subscription_frequency || 'weekly') : null,
        payment_status: 'pending'
      })
      .select()
      .single();

    if (orderInsertError) {
      return res.status(500).json({ error: `Failed to create order: ${orderInsertError.message}` });
    }

    // 4. Create the order items records
    const itemsWithOrderId = orderItemsToInsert.map(item => ({
      ...item,
      order_id: newOrder.id
    }));

    const { error: itemsInsertError } = await supabaseAdmin
      .from('order_items')
      .insert(itemsWithOrderId);

    if (itemsInsertError) {
      // Clean up order if item insertion failed
      await supabaseAdmin.from('orders').delete().eq('id', newOrder.id);
      return res.status(500).json({ error: `Failed to record order items: ${itemsInsertError.message}` });
    }

    // 5. Update stock quantities in DB
    for (const item of items) {
      const product = productsMap[item.product_id];
      const newQty = parseFloat(product.available_qty) - parseFloat(item.qty);
      await supabaseAdmin
        .from('products')
        .update({ available_qty: newQty })
        .eq('id', product.id);
    }

    // 6. Send WhatsApp notification to farmer
    const farmerPhone = farmer.profiles?.phone;
    if (farmerPhone) {
      const buyerName = req.user.business_name || req.user.full_name || 'Seorang Pembeli';
      await whatsapp.notifyFarmerNewOrder(farmerPhone, buyerName, totalAmount, newOrder.id);
    }

    return res.status(201).json({
      message: 'Order placed successfully',
      order: newOrder
    });
  } catch (err) {
    console.error('Error in placing order:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/orders/:id
 * @desc    Get order details (with items and product info)
 * @access  Private (Owner/Farmer/Admin)
 */
router.get('/:id', authenticateUser, async (req, res) => {
  const { id } = req.params;

  try {
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (
            name_en,
            name_ms,
            unit,
            category,
            image_urls
          )
        ),
        buyer_profile:buyer_id (
          full_name,
          phone,
          business_name,
          state
        ),
        farmer_profile:farmer_id (
          farm_name,
          farm_location,
          profiles (
            full_name,
            phone
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Authorization checks
    const isBuyer = req.user.id === order.buyer_id;
    const isFarmer = req.user.id === order.farmer_id;
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isFarmer && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Access denied' });
    }

    return res.json(order);
  } catch (err) {
    console.error('Error fetching order:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   PUT /api/orders/:id/status
 * @desc    Update order status (farmer confirms, dispatches, etc.)
 * @access  Private (Farmer/Admin)
 */
router.put('/:id/status', authenticateUser, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    // 1. Fetch order details to check ownership and get buyer/farmer numbers
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select(`
        *,
        buyer:buyer_id (
          phone,
          full_name
        ),
        farmer:farmer_id (
          farm_name,
          profiles (
            phone
          )
        )
      `)
      .eq('id', id)
      .single();

    if (orderError || !order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Verify authorized role
    const isFarmer = req.user.id === order.farmer_id;
    const isAdmin = req.user.role === 'admin';

    if (!isFarmer && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden: You cannot modify this order status' });
    }

    // 2. Perform the update
    const { data: updatedOrder, error: updateError } = await supabaseAdmin
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    // 3. Trigger WhatsApp notifications based on status change
    const buyerPhone = order.buyer?.phone;
    const farmName = order.farmer?.farm_name || 'Peladang FarmDirect';

    if (buyerPhone) {
      if (status === 'confirmed') {
        await whatsapp.notifyBuyerOrderConfirmed(buyerPhone, farmName, id);
      } else if (status === 'dispatched') {
        await whatsapp.notifyBuyerDispatched(buyerPhone, farmName, id);
      } else if (status === 'delivered') {
        await whatsapp.notifyBuyerDelivered(buyerPhone, farmName, id);
      }
    }

    // If cancelled, restore stocks
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const { data: items } = await supabaseAdmin
        .from('order_items')
        .select('*')
        .eq('order_id', id);

      if (items) {
        for (const item of items) {
          const { data: prod } = await supabaseAdmin
            .from('products')
            .select('available_qty')
            .eq('id', item.product_id)
            .single();

          if (prod) {
            const restoredQty = parseFloat(prod.available_qty) + parseFloat(item.qty);
            await supabaseAdmin
              .from('products')
              .update({ available_qty: restoredQty })
              .eq('id', item.product_id);
          }
        }
      }
    }

    return res.json({
      message: `Order status updated to "${status}"`,
      order: updatedOrder
    });
  } catch (err) {
    console.error('Error updating order status:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/orders/buyer/:buyerId
 * @desc    Get all orders placed by a buyer
 * @access  Private (Buyer/Admin)
 */
router.get('/buyer/:buyerId', authenticateUser, async (req, res) => {
  const { buyerId } = req.params;

  if (req.user.id !== buyerId && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Access denied' });
  }

  try {
    const { data: orders, error } = await supabaseAdmin
      .from('orders')
      .select(`
        *,
        farmer_profile:farmer_id (
          farm_name,
          farm_location
        )
      `)
      .eq('buyer_id', buyerId)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(orders);
  } catch (err) {
    console.error('Error fetching buyer orders:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/orders/farmer/:farmerId
 * @desc    Get all orders assigned to a farmer
 * @access  Private (Farmer/Admin)
 */
router.get('/farmer/:farmerId', authenticateUser, async (req, res) => {
  const { farmerId } = req.params;

  if (req.user.id !== farmerId && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Access denied' });
  }

  try {
    const { data: orders, error } = await supabaseAdmin
      .from('orders')
      .select(`
        *,
        buyer_profile:buyer_id (
          full_name,
          business_name,
          state
        )
      `)
      .eq('farmer_id', farmerId)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(orders);
  } catch (err) {
    console.error('Error fetching farmer orders:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   POST /api/orders/:id/subscribe
 * @desc    Set order as recurring (daily/weekly)
 * @access  Private (Buyer owner only)
 */
router.post('/:id/subscribe', authenticateUser, async (req, res) => {
  const { id } = req.params;
  const { frequency } = req.body; // 'daily' or 'weekly'

  if (!['daily', 'weekly'].includes(frequency)) {
    return res.status(400).json({ error: 'Subscription frequency must be "daily" or "weekly"' });
  }

  try {
    // Check ownership of the order
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('buyer_id')
      .eq('id', id)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You do not own this order' });
    }

    const { data: updatedOrder, error: updateError } = await supabaseAdmin
      .from('orders')
      .update({
        is_subscription: true,
        subscription_frequency: frequency
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    return res.json({
      message: 'Subscription configured successfully',
      order: updatedOrder
    });
  } catch (err) {
    console.error('Error subscribing order:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
