import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarRange, RefreshCw, Eye, Pause, Play, ShoppingCart, Info } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import supabase from '../../lib/supabaseClient';
import DailyEssentialsWidget from '../../components/DailyEssentialsWidget';

export default function BuyerSubscriptions() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { placeOrder, subscribeOrder } = useOrderStore();
  const navigate = useNavigate();

  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          farmer_profile:farmer_id (
            farm_name,
            farm_location,
            profiles (
              phone
            )
          )
        `)
        .eq('buyer_id', user.id)
        .eq('is_subscription', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSubscriptions(data || []);
    } catch (err) {
      console.error('Error fetching subscriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchSubscriptions();
  }, [user]);

  // One-click reorder logic
  const handleReorder = async (originalOrder) => {
    try {
      // 1. Fetch order items
      const { data: items, error } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', originalOrder.id);

      if (error || !items) throw new Error('Could not fetch items');

      // 2. Format cart items payload
      const orderItems = items.map(item => ({
        product_id: item.product_id,
        qty: item.qty
      }));

      // Calculate new delivery date: today + 2 days
      const delivery = new Date();
      delivery.setDate(delivery.getDate() + 2);
      const deliveryStr = delivery.toISOString().split('T')[0];

      // 3. Place order
      const payload = {
        farmer_id: originalOrder.farmer_id,
        items: orderItems,
        delivery_address: originalOrder.delivery_address,
        delivery_date: deliveryStr,
        notes: `Pesan Semula Langganan dari #${originalOrder.id.substring(0,8).toUpperCase()}`,
        is_subscription: originalOrder.is_subscription,
        subscription_frequency: originalOrder.subscription_frequency
      };

      const res = await placeOrder(payload);
      if (res.success) {
        alert('Subscription reordered successfully! Redirecting to checkout...');
        navigate(`/buyer/orders?order_id=${res.order.id}`);
      } else {
        alert('Failed to reorder: ' + res.error);
      }
    } catch (err) {
      console.error('Reorder error:', err);
      alert('Error during reordering: ' + err.message);
    }
  };

  const handleToggleActive = async (orderId, nextFrequency) => {
    const res = await subscribeOrder(orderId, nextFrequency || 'weekly');
    if (res.success) {
      await fetchSubscriptions();
    }
  };

  if (loading && subscriptions.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight flex items-center gap-2">
          <CalendarRange className="h-6.5 w-6.5 text-secondary" />
          <span>Urus Langganan / Manage Subscriptions</span>
        </h2>
        <p className="text-xs text-text-secondary">Uruskan langganan mingguan atau harian bagi telur ayam dan hasil tani ruji kedai anda.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Full Details List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg border border-border/30 overflow-hidden">
            <div className="px-6 py-4 border-b border-border/40">
              <h3 className="font-bold text-text-primary text-sm uppercase tracking-wider">
                Senarai Langganan Aktif / Active Subscription Contracts
              </h3>
            </div>

            {subscriptions.length === 0 ? (
              <div className="p-12 text-center text-xs text-text-muted space-y-4">
                <Info className="h-10 w-10 text-primary/10 mx-auto" />
                <p>Tiada langganan aktif buat masa ini.</p>
                <p className="text-[10px]">Untuk melanggan, pergi ke troli jualan borong anda dan tandakan hasil tani harian sebagai langganan semasa checkout.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/20">
                {subscriptions.map(order => {
                  const isActive = !!order.subscription_frequency;
                  
                  return (
                    <div key={order.id} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-text-primary">
                            {order.farmer_profile?.farm_name}
                          </span>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${isActive ? 'bg-success/15 text-success' : 'bg-warning/10 text-warning'} uppercase`}>
                            {isActive ? order.subscription_frequency : 'Paused / Jeda'}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-muted">
                          Alamat Hantar: <span className="text-text-secondary font-medium">{order.delivery_address}</span>
                        </p>
                        <p className="text-[11px] text-text-muted">
                          Tarikh Pesanan: <span className="text-text-secondary font-medium">{new Date(order.created_at).toLocaleDateString('ms-MY')}</span>
                        </p>
                        <p className="text-xs font-bold text-primary pt-1">
                          RM {parseFloat(order.total_amount).toFixed(2)} sebulan/seminggu
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Pause Toggle */}
                        <button
                          onClick={() => handleToggleActive(order.id, order.subscription_frequency)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold border ${
                            isActive
                              ? 'border-warning/30 bg-warning/5 text-warning hover:bg-warning/10'
                              : 'border-success/30 bg-success/5 text-success hover:bg-success/10'
                          }`}
                        >
                          {isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          <span>{isActive ? 'Jeda' : 'Sambung'}</span>
                        </button>

                        {/* One-click reorder */}
                        <button
                          onClick={() => handleReorder(order)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-md shadow-sm"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Pesan Segera</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column Widget Summary */}
        <div className="lg:col-span-1">
          <DailyEssentialsWidget
            subscriptions={subscriptions}
            onReorder={handleReorder}
            onToggleActive={handleToggleActive}
          />
        </div>

      </div>
    </div>
  );
}
