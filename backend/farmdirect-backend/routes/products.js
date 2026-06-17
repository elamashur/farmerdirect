const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');

// Get all products (marketplace browse)
router.get('/', async (req, res) => {
  try {
    const { category, state, min_price, max_price, search } = req.query;

    let query = supabase
      .from('products')
      .select('*, farmer_profiles(farm_name, farm_location, farm_type, rating, profiles(state))')
      .eq('is_available', true)
      .gt('available_qty', 0);

    if (category) query = query.eq('category', category);
    if (min_price) query = query.gte('price_per_unit', min_price);
    if (max_price) query = query.lte('price_per_unit', max_price);
    if (search) query = query.or(`name_en.ilike.%${search}%,name_ms.ilike.%${search}%`);

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get daily essentials (eggs, poultry subscription items)
router.get('/daily-essentials', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*, farmer_profiles(farm_name, farm_location, rating)')
      .eq('is_daily_essential', true)
      .eq('is_available', true)
      .gt('available_qty', 0);

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*, farmer_profiles(farm_name, farm_location, farm_type, rating, avatar_url, profiles(full_name, phone, state))')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Product not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create product (farmer only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.profile?.role !== 'farmer') {
      return res.status(403).json({ error: 'Only farmers can create products' });
    }

    const {
      name_en, name_ms, category, price_per_unit, unit,
      min_order_qty, available_qty, harvest_date, image_urls, is_daily_essential
    } = req.body;

    const { data, error } = await supabase
      .from('products')
      .insert({
        farmer_id: req.user.id,
        name_en, name_ms, category, price_per_unit, unit,
        min_order_qty, available_qty, harvest_date,
        image_urls: image_urls || [],
        is_daily_essential: is_daily_essential || false
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update product (farmer only)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    // Verify ownership
    const { data: existing } = await supabase
      .from('products')
      .select('farmer_id')
      .eq('id', req.params.id)
      .single();

    if (!existing || (existing.farmer_id !== req.user.id && req.profile?.role !== 'admin')) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { data, error } = await supabase
      .from('products')
      .update(req.body)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete / mark unavailable
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { data: existing } = await supabase
      .from('products')
      .select('farmer_id')
      .eq('id', req.params.id)
      .single();

    if (!existing || (existing.farmer_id !== req.user.id && req.profile?.role !== 'admin')) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await supabase
      .from('products')
      .update({ is_available: false })
      .eq('id', req.params.id);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
