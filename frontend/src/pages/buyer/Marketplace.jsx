import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Filter, SlidersHorizontal, Leaf, HelpCircle } from 'lucide-react';
import supabase from '../../lib/supabaseClient';
import ProductCard from '../../components/ProductCard';

export default function BuyerMarketplace() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter states
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [state, setState] = useState(searchParams.get('state') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  const categories = ['vegetables', 'eggs', 'fruits', 'herbs', 'poultry', 'other'];
  const statesList = [
    'Pahang', 'Selangor', 'Perak', 'Kedah', 'Johor', 'Melaka', 'Negeri Sembilan',
    'Kelantan', 'Terengganu', 'Perlis', 'Penang', 'Sabah', 'Sarawak', 'Kuala Lumpur'
  ];

  const fetchFilteredProducts = async () => {
    setLoading(true);
    try {
      let query = supabase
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

      // Active products only
      query = query.eq('is_available', true);

      if (category) {
        query = query.eq('category', category);
      }

      if (state) {
        query = query.eq('farmer_profiles.profiles.state', state);
      }

      if (minPrice) {
        query = query.gte('price_per_unit', parseFloat(minPrice));
      }

      if (maxPrice) {
        query = query.lte('price_per_unit', parseFloat(maxPrice));
      }

      if (inStock) {
        query = query.gt('available_qty', 0);
      }

      if (search) {
        query = query.or(`name_en.ilike.%${search}%,name_ms.ilike.%${search}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data, count, error } = await query;
      if (error) throw error;

      setProducts(data || []);
      setTotalCount(count || 0);
    } catch (err) {
      console.error('Error loading products marketplace:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Sync filter params to URL search query
    const params = {};
    if (category) params.category = category;
    if (state) params.state = state;
    if (search) params.search = search;
    if (inStock) params.inStock = 'true';
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    setSearchParams(params);

    fetchFilteredProducts();
  }, [category, state, search, inStock, minPrice, maxPrice]);

  const clearFilters = () => {
    setCategory('');
    setState('');
    setSearch('');
    setInStock(false);
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight flex items-center gap-2">
          <Leaf className="h-6 w-6 text-secondary" />
          <span>Pasar Tani Borong / Wholesale Fresh Produce</span>
        </h2>
        <p className="text-xs text-text-secondary">Beli hasil segar bermutu tinggi terus dari ladang. Tanpa orang tengah.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Filters Panel (Left Col) */}
        <div className="lg:col-span-1 bg-white rounded-lg border border-border/30 p-6 space-y-6 self-start">
          <div className="flex items-center justify-between border-b border-border/40 pb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary flex items-center gap-1.5">
              <SlidersHorizontal className="h-4.5 w-4.5 text-secondary" />
              <span>Tapisan / Filters</span>
            </h3>
            <button
              onClick={clearFilters}
              className="text-[10px] font-bold text-text-muted hover:text-error underline"
            >
              Reset
            </button>
          </div>

          {/* Search */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Carian / Search</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden"
                placeholder={t('common.search')}
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-text-muted/60" />
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Kategori / Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden"
            >
              <option value="">{t('marketplace.filterCategory')}</option>
              {categories.map(c => (
                <option key={c} value={c}>{c.toUpperCase()}</option>
              ))}
            </select>
          </div>

          {/* State Dropdown */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Negeri Asal / Farm State</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden"
            >
              <option value="">{t('marketplace.filterState')}</option>
              {statesList.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Price Range inputs */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">{t('marketplace.priceRange')}</label>
            <div className="grid grid-cols-2 gap-2 font-mono">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="w-full px-2 py-1.5 border border-border rounded-lg bg-background text-xs focus:outline-hidden"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="w-full px-2 py-1.5 border border-border rounded-lg bg-background text-xs focus:outline-hidden"
              />
            </div>
          </div>

          {/* In-Stock Toggle */}
          <div className="flex items-center gap-2 pt-2">
            <input
              id="instock-only"
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="h-4.5 w-4.5 rounded-sm border-border text-primary focus:ring-primary cursor-pointer"
            />
            <label htmlFor="instock-only" className="text-[11px] font-bold text-text-secondary cursor-pointer select-none">
              {t('marketplace.filterInStock')}
            </label>
          </div>
        </div>

        {/* Products Grid (Right Col) */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex justify-between items-center text-xs text-text-muted">
            <span>Ditemui: <strong className="text-text-primary">{totalCount} produk segar</strong></span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-border/30 p-4 space-y-4 h-80 animate-shimmer" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-lg border border-border/30 p-12 text-center max-w-md mx-auto">
              <HelpCircle className="h-10 w-10 text-primary/10 mx-auto mb-2" />
              <p className="text-xs font-semibold text-text-muted">Tiada produk sepadan carian / No products found</p>
              <p className="text-[10px] text-text-muted mt-1">Sila tukar tetapan tapisan atau cuba carian perkataan lain.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
              {products.map(prod => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
