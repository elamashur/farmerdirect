import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShoppingCart, ShoppingBag, Plus, Minus, AlertCircle } from 'lucide-react';
import { useCartStore } from '../store/cartStore';

export default function ProductCard({ product }) {
  const { t, i18n } = useTranslation();
  const { addToCart } = useCartStore();
  const [qty, setQty] = useState(parseFloat(product.min_order_qty) || 1);
  const [adding, setAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const lang = i18n.language;
  const name = lang === 'ms' ? product.name_ms : product.name_en;

  const farmer = product.farmer_profiles || {};
  const isVerified = farmer.profiles?.verified || false;
  const state = farmer.profiles?.state || 'Malaysia';

  const handleAddToCart = () => {
    setAdding(true);
    setErrorMsg(null);

    const result = addToCart(product, qty);
    
    if (!result.success) {
      setErrorMsg(result.message);
      setTimeout(() => setErrorMsg(null), 4000);
    } else {
      // Show mini toast or animation
      const toast = document.createElement('div');
      toast.className = 'fixed bottom-5 right-5 bg-secondary text-white px-4 py-2 rounded-lg shadow-lg text-sm font-semibold z-50 animate-fade-in';
      toast.innerText = `${name} (${qty} ${product.unit}) ${t('marketplace.addedToCart')}`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2500);
    }
    
    setAdding(false);
  };

  const adjustQty = (amount) => {
    const min = parseFloat(product.min_order_qty) || 1;
    const max = parseFloat(product.available_qty) || 0;
    const newQty = Math.max(min, Math.min(max, qty + amount));
    setQty(newQty);
  };

  const isOutOfStock = parseFloat(product.available_qty) <= 0 || !product.is_available;

  return (
    <div className="bg-white rounded-lg shadow-md border border-border/30 overflow-hidden card-hover flex flex-col justify-between h-full relative">
      {/* Badges Overlay */}
      <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
        {product.is_daily_essential && (
          <span className="bg-accent text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
            {t('marketplace.dailyEssential')}
          </span>
        )}
        {isVerified && (
          <span className="bg-primary/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm backdrop-blur-sm">
            <CheckCircle2 className="h-3 w-3 fill-white text-primary" />
            {t('common.verified')}
          </span>
        )}
      </div>

      {/* Product Image */}
      <div className="relative aspect-video w-full bg-background overflow-hidden flex items-center justify-center">
        {product.image_urls && product.image_urls.length > 0 ? (
          <img
            src={product.image_urls[0]}
            alt={name}
            className="object-cover w-full h-full hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-text-muted">
            <ShoppingBag className="h-10 w-10 text-primary/20 stroke-1" />
            <span className="text-[10px] mt-1">FarmDirect Fresh</span>
          </div>
        )}
        
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
            <span className="bg-error text-white font-bold text-xs uppercase tracking-widest px-3 py-1 rounded-sm">
              {t('marketplace.outOfStock')}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-grow flex flex-col justify-between">
        <div>
          {/* Farmer & Location */}
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-text-muted mb-1">
            <span className="truncate hover:underline cursor-pointer text-secondary">
              {farmer.farm_name || 'Peladang'}
            </span>
            <span className="px-2 py-0.5 bg-background rounded-full text-text-secondary truncate shrink-0">
              {state}
            </span>
          </div>

          {/* Product Name */}
          <h3 className="font-bold text-text-primary text-base leading-tight line-clamp-2 mb-2">
            {name}
          </h3>

          {/* Price & Unit */}
          <div className="flex items-baseline gap-1 mb-2">
            <span className="text-xl font-extrabold text-primary">
              RM {parseFloat(product.price_per_unit).toFixed(2)}
            </span>
            <span className="text-xs text-text-muted font-medium">
              / {product.unit}
            </span>
          </div>
        </div>

        {/* Action / Controls */}
        <div className="mt-3">
          {/* Min Order Notification */}
          <div className="text-[11px] text-text-muted mb-3 flex items-center justify-between">
            <span>{t('marketplace.minOrder')}: <strong className="text-text-primary">{product.min_order_qty} {product.unit}</strong></span>
            <span>Stok: <strong className={parseFloat(product.available_qty) < 10 ? 'text-warning font-bold' : 'text-text-primary'}>{product.available_qty} {product.unit}</strong></span>
          </div>

          {!isOutOfStock && (
            <div className="space-y-2">
              {/* Qty selectors */}
              <div className="flex items-center justify-between bg-background rounded-lg border border-border/40 p-1">
                <button
                  onClick={() => adjustQty(-1)}
                  disabled={qty <= parseFloat(product.min_order_qty)}
                  className="p-1 rounded-md hover:bg-white text-text-secondary disabled:opacity-40 transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold text-text-primary">
                  {qty} {product.unit}
                </span>
                <button
                  onClick={() => adjustQty(1)}
                  disabled={qty >= parseFloat(product.available_qty)}
                  className="p-1 rounded-md hover:bg-white text-text-secondary disabled:opacity-40 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {errorMsg && (
                <div className="text-[10px] text-error font-medium flex items-center gap-1 bg-error/5 p-1.5 rounded-sm">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Add Button */}
              <button
                onClick={handleAddToCart}
                disabled={adding}
                className="w-full bg-primary hover:bg-primary-light text-white text-xs font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all btn-press"
              >
                <ShoppingCart className="h-4 w-4" />
                {t('marketplace.addToCart')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
