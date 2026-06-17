const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');

// Register farmer profile
router.post('/register', authMiddleware, async (req, res) => {
  try {
    const { farm_name, farm_location, farm_type, description } = req.body;
    const userId = req.user.id;

    const { data, error } = await supabase
      .from('farmer_profiles')
      .insert({ id: userId, farm_name, farm_location, farm_type, description })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get farmer public profile
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('farmer_profiles')
      .select('*, profiles(full_name, phone, state)')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Farmer not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update farmer profile
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.id !== req.params.id && req.profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { farm_name, farm_location, farm_type, description, avatar_url, banner_url } = req.body;

    const { data, error } = await supabase
      .from('farmer_profiles')
      .update({ farm_name, farm_location, farm_type, description, avatar_url, banner_url })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get farmer's products
router.get('/:id/products', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('farmer_id', req.params.id)
      .eq('is_available', true)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all farmers (for marketplace)
router.get('/', async (req, res) => {
  try {
    const { state, farm_type } = req.query;
    let query = supabase
      .from('farmer_profiles')
      .select('*, profiles(full_name, state)')
      .eq('is_active', true);

    if (farm_type) query = query.eq('farm_type', farm_type);

    const { data, error } = await query.order('rating', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
