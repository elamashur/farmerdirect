import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Play, Pause, RefreshCw, ShoppingBag, ArrowRight } from 'lucide-react';

export default function DailyEssentialsWidget({ subscriptions, onReorder, onToggleActive }) {
  const { t } = useTranslation();
  const [processingId, setProcessingId] = useState(null);

  const handleToggle = async (orderId, currentFrequency) => {
    setProcessingId(orderId);
    // If it's a subscription, we pause it (clear frequency) or resume it (re-add frequency)
    const nextFrequency = currentFrequency ? null : 'weekly';
    await onToggleActive(orderId, nextFrequency);
    setProcessingId(null);
  };

  const handleReorder = async (order) => {
    setProcessingId(order.id);
    await onReorder(order);
    setProcessingId(null);
  };

  // Helper to calculate next delivery date
  const getNextDeliveryDate = (dateStr) => {
    if (!dateStr) return 'TBD';
    const delivery = new Date(dateStr);
    const today = new Date();
    if (delivery > today) {
      return delivery.toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'short' });
    }
    // If delivery is in the past, add 7 days (weekly subscription approximation)
    delivery.setDate(delivery.getDate() + 7);
    return delivery.toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'short' });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-border/30 overflow-hidden">
      <div className="bg-primary px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-accent" />
          <h3 className="font-bold text-white text-sm uppercase tracking-wider">
            {t('buyer.subscriptionWidget')}
          </h3>
        </div>
        <span className="bg-accent text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
          Eggs & Essentials
        </span>
      </div>

      <div className="p-6">
        {subscriptions.length === 0 ? (
          <div className="text-center py-6">
            <ShoppingBag className="h-10 w-10 text-primary/10 mx-auto mb-2" />
            <p className="text-xs font-semibold text-text-muted">No active subscriptions yet</p>
            <p className="text-[10px] text-text-muted mt-1">Set any order with egg/poultry as a recurring subscription during checkout.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40 stagger-children">
            {subscriptions.map(order => {
              const isActive = !!order.subscription_frequency;
              
              return (
                <div key={order.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text-primary">
                        Farm: {order.farmer_profile?.farm_name || 'Peladang'}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                        {isActive ? (order.subscription_frequency === 'daily' ? 'Setiap Hari' : 'Setiap Minggu') : 'Jeda / Paused'}
                      </span>
                    </div>

                    <div className="text-[11px] text-text-muted mt-1 space-y-1">
                      <div>
                        {t('buyer.nextDelivery')}: <strong className="text-text-secondary">{getNextDeliveryDate(order.delivery_date)}</strong>
                      </div>
                      <div>
                        Jumlah / Total: <strong className="text-primary">RM {parseFloat(order.total_amount).toFixed(2)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-2">
                    {/* Toggle Button */}
                    <button
                      onClick={() => handleToggle(order.id, order.subscription_frequency)}
                      disabled={processingId === order.id}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all btn-press ${
                        isActive
                          ? 'border-warning/30 bg-warning/5 text-warning hover:bg-warning/10'
                          : 'border-success/30 bg-success/5 text-success hover:bg-success/10'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>{t('buyer.pause')}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>{t('buyer.resume')}</span>
                        </>
                      )}
                    </button>

                    {/* Reorder Button */}
                    <button
                      onClick={() => handleReorder(order)}
                      disabled={processingId === order.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white border border-transparent rounded-lg text-xs font-bold shadow-sm hover:bg-primary-light transition-all btn-press"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${processingId === order.id ? 'animate-spin' : ''}`} />
                      <span>{t('buyer.reorder')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
