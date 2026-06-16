import express from 'express';
import { authenticateUser, supabaseAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/farmers/register
 * @desc    Create/Onboard farmer profile for the logged in user
 * @access  Private
 */
router.post('/register', authenticateUser, async (req, res) => {
  const { farm_name, farm_location, farm_type, description, avatar_url, banner_url } = req.body;

  if (!farm_name) {
    return res.status(400).json({ error: 'Farm name is required' });
  }

  try {
    // 1. Update the main profiles table role to 'farmer'
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ role: 'farmer' })
      .eq('id', req.user.id);

    if (profileError) {
      return res.status(500).json({ error: `Failed to update user role: ${profileError.message}` });
    }

    // 2. Insert or update the farmer_profiles record
    // We check if it exists first
    const { data: existingFarmer } = await supabaseAdmin
      .from('farmer_profiles')
      .select('id')
      .eq('id', req.user.id)
      .maybeSingle();

    let result;
    if (existingFarmer) {
      result = await supabaseAdmin
        .from('farmer_profiles')
        .update({
          farm_name,
          farm_location,
          farm_type: farm_type || 'mixed',
          description,
          avatar_url,
          banner_url,
          is_active: true
        })
        .eq('id', req.user.id)
        .select()
        .single();
    } else {
      result = await supabaseAdmin
        .from('farmer_profiles')
        .insert({
          id: req.user.id,
          farm_name,
          farm_location,
          farm_type: farm_type || 'mixed',
          description,
          avatar_url,
          banner_url,
          rating: 5.0,
          total_orders: 0,
          is_active: true
        })
        .select()
        .single();
    }

    if (result.error) {
      return res.status(500).json({ error: `Failed to create farmer profile: ${result.error.message}` });
    }

    return res.status(201).json({
      message: 'Farmer profile registered successfully',
      farmer: result.data
    });
  } catch (err) {
    console.error('Error in farmer registration:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/farmers/:id
 * @desc    Get public profile of a farmer (including profile details and stats)
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Fetch profile and farmer profile details
    const { data: farmer, error } = await supabaseAdmin
      .from('farmer_profiles')
      .select(`
        *,
        profiles:id (
          full_name,
          phone,
          business_name,
          state,
          verified,
          created_at
        )
      `)
      .eq('id', id)
      .single();

    if (error || !farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }

    // Get count of active products
    const { count, error: countError } = await supabaseAdmin
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', id)
      .eq('is_available', true);

    return res.json({
      ...farmer,
      active_products_count: countError ? 0 : count
    });
  } catch (err) {
    console.error('Error fetching farmer profile:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   PUT /api/farmers/:id
 * @desc    Update farmer profile
 * @access  Private (Owner only)
 */
router.put('/:id', authenticateUser, async (req, res) => {
  const { id } = req.params;
  const { farm_name, farm_location, farm_type, description, avatar_url, banner_url, is_active } = req.body;

  // Enforce ownership
  if (req.user.id !== id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only edit your own profile' });
  }

  try {
    const updateData = {};
    if (farm_name !== undefined) updateData.farm_name = farm_name;
    if (farm_location !== undefined) updateData.farm_location = farm_location;
    if (farm_type !== undefined) updateData.farm_type = farm_type;
    if (description !== undefined) updateData.description = description;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
    if (banner_url !== undefined) updateData.banner_url = banner_url;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data: updatedFarmer, error } = await supabaseAdmin
      .from('farmer_profiles')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: `Update failed: ${error.message}` });
    }

    return res.json({
      message: 'Farmer profile updated successfully',
      farmer: updatedFarmer
    });
  } catch (err) {
    console.error('Error updating farmer profile:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/farmers/:id/products
 * @desc    Get all products listed by a farmer
 * @access  Public
 */
router.get('/:id/products', async (req, res) => {
  const { id } = req.params;

  try {
    const { data: products, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('farmer_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(products);
  } catch (err) {
    console.error('Error fetching farmer products:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
