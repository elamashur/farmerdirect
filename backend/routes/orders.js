const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { farmer_id, items, delivery_address, delivery_date, notes } = req.body;
    let total = 0;
    for (const item of items) {
      const { data: p } = await supabase.from('products').select('price_per_unit').eq('id', item.product_id).single();
      total += p.price_per_unit * item.qty;
    }
    const commission = parseFloat((total * 0.08).toFixed(2));
    const { data, error } = await supabase.from('orders').insert({
      buyer_id: req.user.id, farmer_id, total_amount: total,
      commission_amount: commission, farmer_payout: total - commission,
      delivery_address, delivery_date, notes, status: 'pending', payment_status: 'pending'
    }).select().single();
    if (error) return res.status(400).json({ error: error.message });
    await supabase.from('order_items').insert(items.map(i => ({ ...i, order_id: data.id })));
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/buyer/:buyerId', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('orders')
      .select('*, order_items(*), farmer_profiles!farmer_id(farm_name)')
      .eq('buyer_id', req.params.buyerId)
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/farmer/:farmerId', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('orders')
      .select('*, order_items(*), profiles!buyer_id(full_name, phone)')
      .eq('farmer_id', req.params.farmerId)
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('orders')
      .update({ status: req.body.status }).eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from('orders')
      .select('*, order_items(*)').eq('id', req.params.id).single();
    if (error) return res.status(404).json({ error: 'Order not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;