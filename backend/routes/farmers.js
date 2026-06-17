const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('farmer_profiles')
      .select('*, profiles(full_name, state)')
      .eq('is_active', true);
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/products', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('farmer_id', req.params.id)
      .eq('is_available', true);
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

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

module.exports = router;