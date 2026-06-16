import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Save, ArrowLeft, Plus, Image as ImageIcon } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

export default function ProductForm() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { id } = useParams(); // URL param if editing
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  // Form states
  const [nameEn, setNameEn] = useState('');
  const [nameMs, setNameMs] = useState('');
  const [category, setCategory] = useState('vegetables');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [unit, setUnit] = useState('kg');
  const [minOrderQty, setMinOrderQty] = useState('1');
  const [availableQty, setAvailableQty] = useState('0');
  const [harvestDate, setHarvestDate] = useState('');
  const [imageUrlString, setImageUrlString] = useState('');
  const [isDailyEssential, setIsDailyEssential] = useState(false);

  useEffect(() => {
    if (isEditing && user) {
      async function loadProduct() {
        setFetching(true);
        try {
          const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', id)
            .single();

          if (error) throw error;
          if (data) {
            // Verify owner
            if (data.farmer_id !== user.id) {
              alert('Forbidden: You do not own this product');
              navigate('/farmer/products');
              return;
            }
            setNameEn(data.name_en || '');
            setNameMs(data.name_ms || '');
            setCategory(data.category || 'vegetables');
            setPricePerUnit(data.price_per_unit || '');
            setUnit(data.unit || 'kg');
            setMinOrderQty(data.min_order_qty || '1');
            setAvailableQty(data.available_qty || '0');
            setHarvestDate(data.harvest_date || '');
            setImageUrlString(data.image_urls ? data.image_urls.join(', ') : '');
            setIsDailyEssential(data.is_daily_essential || false);
          }
        } catch (err) {
          console.error('Error fetching product for editing:', err);
          alert('Gagal memuatkan produk / Failed to load product');
        } finally {
          setFetching(false);
        }
      }
      loadProduct();
    }
  }, [id, isEditing, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    // Convert comma-separated string to string array
    const image_urls = imageUrlString
      .split(',')
      .map(url => url.trim())
      .filter(url => url !== '');

    const payload = {
      name_en: nameEn,
      name_ms: nameMs,
      category,
      price_per_unit: parseFloat(pricePerUnit),
      unit,
      min_order_qty: parseFloat(minOrderQty || 1),
      available_qty: parseFloat(availableQty || 0),
      harvest_date: harvestDate || null,
      image_urls,
      is_daily_essential: isDailyEssential
    };

    try {
      if (isEditing) {
        // Update product
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', id);

        if (error) throw error;
      } else {
        // Create product
        const { error } = await supabase
          .from('products')
          .insert({
            ...payload,
            farmer_id: user.id,
            is_available: true
          });

        if (error) throw error;
      }

      navigate('/farmer/products');
    } catch (err) {
      console.error('Error saving product:', err);
      alert('Gagal menyimpan produk: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/farmer/products')}
          className="p-2 bg-white rounded-md border border-border/40 hover:bg-background transition-colors btn-press text-text-secondary"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
            {isEditing ? t('farmer.editProduct') : t('farmer.addProduct')}
          </h2>
          <p className="text-xs text-text-secondary">Isi maklumat di bawah untuk menyenaraikan hasil pertanian.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
        
        {/* Section 1: Names */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.productNameMs')} *
            </label>
            <input
              type="text"
              required
              value={nameMs}
              onChange={(e) => setNameMs(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
              placeholder="Cth: Bayam Organik Segar"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.productNameEn')} *
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
              placeholder="Cth: Fresh Organic Spinach"
            />
          </div>
        </div>

        {/* Section 2: Pricing, Category, Units */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.category')} *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
            >
              <option value="vegetables">Sayur-sayuran / Vegetables</option>
              <option value="eggs">Telur / Eggs</option>
              <option value="fruits">Buah-buahan / Fruits</option>
              <option value="herbs">Herba / Herbs</option>
              <option value="poultry">Ayam & Daging / Poultry</option>
              <option value="other">Lain-lain / Other</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.price')} *
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={pricePerUnit}
              onChange={(e) => setPricePerUnit(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
              placeholder="RM 4.50"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              Unit Jualan / Sale Unit *
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
            >
              <option value="kg">kg (Kilogram)</option>
              <option value="tray">tray (Talam / 30 eggs)</option>
              <option value="piece">piece (Biji / Batang)</option>
              <option value="bunch">bunch (Ikat)</option>
              <option value="box">box (Kotak)</option>
            </select>
          </div>
        </div>

        {/* Section 3: Limits & Stock */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.minOrder')} *
            </label>
            <input
              type="number"
              step="0.1"
              required
              value={minOrderQty}
              onChange={(e) => setMinOrderQty(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary font-mono"
              placeholder="10"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.available')} *
            </label>
            <input
              type="number"
              step="0.1"
              required
              value={availableQty}
              onChange={(e) => setAvailableQty(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary font-mono"
              placeholder="200"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              {t('farmer.harvestDate')}
            </label>
            <input
              type="date"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
            />
          </div>
        </div>

        {/* Section 4: Image URLs */}
        <div>
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
            URL Gambar / Product Image URLs (Diasingkan dengan koma / Comma separated)
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <ImageIcon className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={imageUrlString}
              onChange={(e) => setImageUrlString(e.target.value)}
              className="block w-full pl-10 pr-3 py-2.5 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
              placeholder="https://images.unsplash.com/photo-1..., https://..."
            />
          </div>
          <p className="text-[9px] text-text-muted mt-1 leading-relaxed">
            Sila masukkan pautan HTTP penuh ke imej anda. Untuk demonstrasi, gunakan pautan foto dari Unsplash.
          </p>
        </div>

        {/* Section 5: Subscription toggle */}
        <div className="flex items-center gap-3 bg-primary/5 p-4 rounded-lg border border-primary/10">
          <input
            id="daily-essential"
            type="checkbox"
            checked={isDailyEssential}
            onChange={(e) => setIsDailyEssential(e.target.checked)}
            className="h-4.5 w-4.5 rounded-sm border-border text-primary focus:ring-primary cursor-pointer"
          />
          <div className="cursor-pointer select-none">
            <label htmlFor="daily-essential" className="text-xs font-bold text-primary block cursor-pointer">
              {t('farmer.dailyEssential')}
            </label>
            <span className="text-[10px] text-text-muted">
              Tandakan ini jika produk adalah barangan keperluan harian (seperti telur/poultry) untuk pilihan langganan mingguan pembeli.
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/farmer/products')}
            className="px-5 py-2.5 bg-background hover:bg-border/30 text-text-secondary text-xs font-semibold rounded-lg border border-border/40 transition-colors btn-press"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            <span>{loading ? t('common.loading') : t('common.save')}</span>
          </button>
        </div>

      </form>
    </div>
  );
}
