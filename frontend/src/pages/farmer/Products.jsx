import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Edit, Trash2, Package, Check, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

export default function FarmerProducts() {
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error fetching farmer products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchProducts();
  }, [user]);

  const handleDelete = async (productId) => {
    if (!window.confirm('Adakah anda pasti mahu memadam produk ini? / Are you sure you want to delete this product?')) {
      return;
    }

    setDeletingId(productId);
    try {
      // Direct update to set is_available = false (soft delete)
      const { error } = await supabase
        .from('products')
        .update({ is_available: false })
        .eq('id', productId);

      if (error) throw error;

      // Refresh list
      await fetchProducts();
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('Gagal memadam produk: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading && products.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  const lang = i18n.language;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('farmer.manageProducts')}
          </h2>
          <p className="text-xs text-text-secondary">Urus senarai hasil tani anda yang dipaparkan di pasar tani.</p>
        </div>
        <Link
          to="/farmer/products/new"
          className="w-full sm:w-auto flex items-center justify-center gap-1 px-4 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press shrink-0"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>{t('farmer.addProduct')}</span>
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="bg-white rounded-lg border border-border/30 p-12 text-center max-w-lg mx-auto">
          <Package className="h-12 w-12 text-primary/10 mx-auto mb-3" />
          <h3 className="font-bold text-text-primary text-sm uppercase tracking-wider">Tiada Hasil Tani Didafatar</h3>
          <p className="text-xs text-text-muted mt-1 mb-6">Mula mendaftarkan hasil tanaman anda untuk dipasarkan terus ke kedai runcit rakan kongsi.</p>
          <Link
            to="/farmer/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press"
          >
            <Plus className="h-4 w-4" />
            <span>Mula Mendaftar</span>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-border/30 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40">
              <thead className="bg-background/50 text-[10px] font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Foto / Name</th>
                  <th className="px-6 py-4">Kategori</th>
                  <th className="px-6 py-4">Harga / Unit</th>
                  <th className="px-6 py-4">Min. Pesanan</th>
                  <th className="px-6 py-4">Stok Tersedia</th>
                  <th className="px-6 py-4">Keperluan Harian</th>
                  <th className="px-6 py-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-xs text-text-secondary">
                {products.map(prod => {
                  const hasStock = parseFloat(prod.available_qty) > 0;
                  
                  return (
                    <tr key={prod.id} className="hover:bg-background/30 transition-colors">
                      {/* Product Name & Photo */}
                      <td className="px-6 py-4 flex items-center gap-3">
                        <div className="h-10 w-10 bg-background rounded-md border border-border/40 overflow-hidden flex items-center justify-center shrink-0">
                          {prod.image_urls && prod.image_urls.length > 0 ? (
                            <img src={prod.image_urls[0]} alt={prod.name_en} className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-text-muted/40" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-text-primary">
                            {lang === 'ms' ? prod.name_ms : prod.name_en}
                          </p>
                          <p className="text-[10px] text-text-muted italic">
                            Harvest: {prod.harvest_date ? new Date(prod.harvest_date).toLocaleDateString('ms-MY') : 'N/A'}
                          </p>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-6 py-4 font-semibold capitalize">
                        {prod.category}
                      </td>

                      {/* Price */}
                      <td className="px-6 py-4 font-bold text-text-primary">
                        RM {parseFloat(prod.price_per_unit).toFixed(2)} / {prod.unit}
                      </td>

                      {/* Min Order */}
                      <td className="px-6 py-4 font-mono font-semibold">
                        {prod.min_order_qty} {prod.unit}
                      </td>

                      {/* Stock */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-bold">
                          <span className={`inline-block h-2.5 w-2.5 rounded-full ${hasStock ? 'bg-success' : 'bg-error'}`} />
                          <span className={hasStock ? 'text-text-primary' : 'text-error font-extrabold'}>
                            {prod.available_qty} {prod.unit}
                          </span>
                        </div>
                      </td>

                      {/* Daily Essential subscription flag */}
                      <td className="px-6 py-4">
                        {prod.is_daily_essential ? (
                          <span className="bg-accent/10 border border-accent/20 text-accent-dark font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Essential
                          </span>
                        ) : (
                          <span className="text-text-muted text-[10px]">-</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/farmer/products/edit/${prod.id}`}
                            className="p-1.5 bg-background text-text-secondary hover:text-primary rounded-md border border-border/40 transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDelete(prod.id)}
                            disabled={deletingId === prod.id}
                            className="p-1.5 bg-error/5 text-error hover:bg-error/10 rounded-md border border-error/10 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
