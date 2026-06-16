import express from 'express';
import { authenticateUser, requireRole, supabaseAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/products
 * @desc    Create a new product listing (Farmers only)
 * @access  Private (Farmer)
 */
router.post('/', authenticateUser, requireRole(['farmer', 'admin']), async (req, res) => {
  const {
    name_en,
    name_ms,
    category,
    price_per_unit,
    unit,
    min_order_qty,
    available_qty,
    harvest_date,
    image_urls,
    is_daily_essential
  } = req.body;

  // Basic validation
  if (!name_en || !name_ms || !category || !price_per_unit || !unit) {
    return res.status(400).json({ error: 'Missing required product listing fields' });
  }

  try {
    const { data: product, error } = await supabaseAdmin
      .from('products')
      .insert({
        farmer_id: req.user.id,
        name_en,
        name_ms,
        category,
        price_per_unit: parseFloat(price_per_unit),
        unit,
        min_order_qty: parseFloat(min_order_qty || 1),
        available_qty: parseFloat(available_qty || 0),
        harvest_date: harvest_date || null,
        image_urls: image_urls || [],
        is_available: true,
        is_daily_essential: !!is_daily_essential
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(201).json({
      message: 'Product listing created successfully',
      product
    });
  } catch (err) {
    console.error('Error creating product:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/products/daily-essentials
 * @desc    Get eggs + daily essentials subscription items
 * @access  Public
 */
router.get('/daily-essentials', async (req, res) => {
  try {
    const { data: products, error } = await supabaseAdmin
      .from('products')
      .select(`
        *,
        farmer_profiles (
          farm_name,
          rating,
          profiles (
            state,
            verified
          )
        )
      `)
      .eq('is_available', true)
      .eq('is_daily_essential', true)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(products);
  } catch (err) {
    console.error('Error fetching daily essentials:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/products
 * @desc    Browse all products (with filters: category, state, price range, inStock, search)
 * @access  Public
 */
router.get('/', async (req, res) => {
  const {
    category,
    state,
    minPrice,
    maxPrice,
    inStock,
    search,
    page = 1,
    limit = 20
  } = req.query;

  try {
    let query = supabaseAdmin
      .from('products')
      .select(`
        *,
        farmer_profiles!inner (
          farm_name,
          rating,
          profiles!inner (
            state,
            verified
          )
        )
      `, { count: 'exact' });

    // Apply filter conditions
    query = query.eq('is_available', true);

    if (category) {
      query = query.eq('category', category);
    }

    if (state) {
      // Filter by farmer's state (from profile table joined)
      query = query.eq('farmer_profiles.profiles.state', state);
    }

    if (minPrice) {
      query = query.gte('price_per_unit', parseFloat(minPrice));
    }

    if (maxPrice) {
      query = query.lte('price_per_unit', parseFloat(maxPrice));
    }

    if (inStock === 'true') {
      query = query.gt('available_qty', 0);
    }

    // Text search (BM or EN names)
    if (search) {
      query = query.or(`name_en.ilike.%${search}%,name_ms.ilike.%${search}%`);
    }

    // Pagination calculations
    const from = (parseInt(page) - 1) * parseInt(limit);
    const to = from + parseInt(limit) - 1;
    
    query = query
      .order('created_at', { ascending: false })
      .range(from, to);

    const { data: products, count, error } = await query;

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json({
      products,
      totalCount: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit))
    });
  } catch (err) {
    console.error('Error fetching products:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   GET /api/products/:id
 * @desc    Get detailed view of a single product
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const { data: product, error } = await supabaseAdmin
      .from('products')
      .select(`
        *,
        farmer_profiles (
          id,
          farm_name,
          farm_location,
          rating,
          description,
          avatar_url,
          profiles (
            full_name,
            phone,
            state,
            verified
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error || !product) {
      return res.status(404).json({ error: 'Product listing not found' });
    }

    return res.json(product);
  } catch (err) {
    console.error('Error fetching product details:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   PUT /api/products/:id
 * @desc    Update product details (Farmer owner only)
 * @access  Private (Farmer Owner)
 */
router.put('/:id', authenticateUser, requireRole(['farmer', 'admin']), async (req, res) => {
  const { id } = req.params;
  const {
    name_en,
    name_ms,
    category,
    price_per_unit,
    unit,
    min_order_qty,
    available_qty,
    harvest_date,
    image_urls,
    is_available,
    is_daily_essential
  } = req.body;

  try {
    // 1. Verify owner of the product listing
    const { data: existingProduct, error: fetchError } = await supabaseAdmin
      .from('products')
      .select('farmer_id')
      .eq('id', id)
      .single();

    if (fetchError || !existingProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (existingProduct.farmer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You do not own this listing' });
    }

    // 2. Perform update
    const updateData = {};
    if (name_en !== undefined) updateData.name_en = name_en;
    if (name_ms !== undefined) updateData.name_ms = name_ms;
    if (category !== undefined) updateData.category = category;
    if (price_per_unit !== undefined) updateData.price_per_unit = parseFloat(price_per_unit);
    if (unit !== undefined) updateData.unit = unit;
    if (min_order_qty !== undefined) updateData.min_order_qty = parseFloat(min_order_qty);
    if (available_qty !== undefined) updateData.available_qty = parseFloat(available_qty);
    if (harvest_date !== undefined) updateData.harvest_date = harvest_date || null;
    if (image_urls !== undefined) updateData.image_urls = image_urls;
    if (is_available !== undefined) updateData.is_available = !!is_available;
    if (is_daily_essential !== undefined) updateData.is_daily_essential = !!is_daily_essential;

    const { data: updatedProduct, error } = await supabaseAdmin
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json({
      message: 'Product listing updated successfully',
      product: updatedProduct
    });
  } catch (err) {
    console.error('Error updating product:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   DELETE /api/products/:id
 * @desc    Mark product as unavailable (Soft Delete) or hard delete if admin
 * @access  Private (Farmer Owner)
 */
router.delete('/:id', authenticateUser, requireRole(['farmer', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const { data: existingProduct, error: fetchError } = await supabaseAdmin
      .from('products')
      .select('farmer_id')
      .eq('id', id)
      .single();

    if (fetchError || !existingProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (existingProduct.farmer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You do not own this listing' });
    }

    // Soft delete (mark unavailable)
    const { error: deleteError } = await supabaseAdmin
      .from('products')
      .update({ is_available: false })
      .eq('id', id);

    if (deleteError) {
      return res.status(400).json({ error: deleteError.message });
    }

    return res.json({ message: 'Product marked as unavailable' });
  } catch (err) {
    console.error('Error deleting product:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
