import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2, ShoppingBag, Calendar, AlertCircle, ShoppingCart } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { useOrderStore } from '../../store/orderStore';
import { useAuthStore } from '../../store/authStore';

export default function BuyerCart() {
  const { t, i18n } = useTranslation();
  const { items, updateQty, removeFromCart, clearCart, getCartTotal, farmerName, farmerId } = useCartStore();
  const { placeOrder, loading } = useOrderStore();
  const { profile } = useAuthStore();
  const navigate = useNavigate();

  const [deliveryDate, setDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);

  // Set min delivery date to tomorrow
  const getMinDeliveryDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const handleCheckout = async () => {
    setErrorMsg(null);
    if (!deliveryDate) {
      setErrorMsg('Sila pilih tarikh penghantaran / Please select a delivery date');
      return;
    }

    if (items.length === 0) return;

    // Build items payload
    const orderItems = items.map(item => ({
      product_id: item.product.id,
      qty: item.qty
    }));

    const orderPayload = {
      farmer_id: farmerId,
      items: orderItems,
      delivery_address: profile?.business_name || profile?.state || 'Store Address',
      delivery_date: deliveryDate,
      notes: notes
    };

    const res = await placeOrder(orderPayload);
    if (res.success) {
      clearCart();
      // Redirect to orders checkout view
      navigate(`/buyer/orders?order_id=${res.order.id}`);
    } else {
      setErrorMsg(res.error);
    }
  };

  const lang = i18n.language;
  const cartTotal = getCartTotal();

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-black text-text-primary uppercase tracking-tight">
            {t('cart.title')} Kosong
          </h2>
          <p className="text-xs text-text-muted mt-1">
            {t('cart.empty')}
          </p>
        </div>
        <Link
          to="/buyer/marketplace"
          className="inline-flex items-center gap-1 px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-lg shadow-sm hover:bg-primary-light transition-all btn-press"
        >
          <span>Mula Membeli</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link
          to="/buyer/marketplace"
          className="p-2 bg-white rounded-md border border-border/40 hover:bg-background transition-colors btn-press text-text-secondary"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </Link>
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('cart.title')}
          </h2>
          <p className="text-xs text-text-secondary">
            Membeli dari peladang: <strong className="text-secondary">{farmerName}</strong>
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-error/5 border border-error/20 rounded-lg p-3 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-error shrink-0" />
          <span className="text-xs font-semibold text-error">{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Items List (Left Col) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-lg border border-border/30 overflow-hidden divide-y divide-border/20 shadow-xs">
            {items.map(item => {
              const prod = item.product;
              const name = lang === 'ms' ? prod.name_ms : prod.name_en;
              
              return (
                <div key={prod.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 bg-background border border-border/40 rounded-md overflow-hidden flex items-center justify-center shrink-0">
                      {prod.image_urls && prod.image_urls.length > 0 ? (
                        <img src={prod.image_urls[0]} alt={name} className="h-full w-full object-cover" />
                      ) : (
                        <ShoppingBag className="h-5 w-5 text-text-muted/40" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-text-primary line-clamp-2">{name}</h4>
                      <p className="text-[10px] text-text-muted mt-0.5">
                        RM {parseFloat(prod.price_per_unit).toFixed(2)} / {prod.unit}
                      </p>
                      <p className="text-[9px] text-text-muted">Min: {prod.min_order_qty} {prod.unit}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Qty Controls */}
                    <div className="flex items-center gap-2 bg-background p-1 rounded-md border border-border/40 text-xs">
                      <button
                        onClick={() => updateQty(prod.id, item.qty - 1)}
                        className="px-1.5 py-0.5 hover:bg-white rounded text-text-secondary"
                      >
                        -
                      </button>
                      <span className="font-bold font-mono">
                        {item.qty} {prod.unit}
                      </span>
                      <button
                        onClick={() => updateQty(prod.id, item.qty + 1)}
                        className="px-1.5 py-0.5 hover:bg-white rounded text-text-secondary"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(prod.id)}
                      className="p-1.5 bg-error/5 hover:bg-error/10 text-error rounded-md transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Checkout & Delivery Details (Right Col) */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6 self-start">
          <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary border-b border-border/40 pb-2">
            Butiran Penghantaran / Delivery Setup
          </h3>

          {/* Delivery Date */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-secondary" />
              <span>{t('cart.deliveryDate')} *</span>
            </label>
            <input
              type="date"
              required
              min={getMinDeliveryDate()}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-xs focus:outline-hidden"
            />
          </div>

          {/* Delivery Notes */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
              {t('cart.orderNotes')}
            </label>
            <textarea
              rows="3"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-xs focus:outline-hidden"
              placeholder="Cth: Hantar sebelum 10 pagi, letak di belakang kedai..."
            />
          </div>

          {/* Order Financial Summaries */}
          <div className="border-t border-border/45 pt-4 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-text-muted">Jumlah Hasil Tani / Produce Items</span>
              <span className="font-semibold">{items.length} jenis</span>
            </div>
            
            <div className="flex justify-between items-center text-xs">
              <span className="text-text-muted">Caj Penghantaran / Delivery Fee</span>
              <span className="font-bold text-success uppercase">Percuma / Free</span>
            </div>

            <div className="flex justify-between items-center border-t border-dashed border-border/40 pt-3 text-xs">
              <span className="font-bold text-text-primary">Jumlah Borong / Total Wholesale</span>
              <span className="font-black text-primary text-base">RM {cartTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Checkout CTA */}
          <button
            onClick={handleCheckout}
            disabled={loading}
            className="w-full py-3 bg-accent hover:bg-accent-dark text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all btn-press disabled:opacity-40"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            <span>{loading ? t('common.loading') : t('cart.checkout')}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
