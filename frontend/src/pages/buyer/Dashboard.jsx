import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Store, ShoppingBag, Clock, FileText, ArrowRight, Eye, Calendar, Award } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import supabase from '../../lib/supabaseClient';
import DailyEssentialsWidget from '../../components/DailyEssentialsWidget';

export default function BuyerDashboard() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { placeOrder, subscribeOrder } = useOrderStore();
  const navigate = useNavigate();

  const [recentOrders, setRecentOrders] = useState([]);
  const [favoriteFarmers, setFavoriteFarmers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Fetch recent orders (limit 5)
      const { data: orders } = await supabase
        .from('orders')
        .select(`
          *,
          farmer_profile:farmer_id (
            farm_name,
            farm_location
          )
        `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (orders) setRecentOrders(orders);

      // 2. Fetch subscription orders (is_subscription = true)
      const { data: subs } = await supabase
        .from('orders')
        .select(`
          *,
          farmer_profile:farmer_id (
            farm_name,
            profiles (
              phone
            )
          )
        `)
        .eq('buyer_id', user.id)
        .eq('is_subscription', true);

      if (subs) setSubscriptions(subs);

      // 3. Fetch unique farmers ordered from (approximation of favorite farmers)
      const { data: orderedFarmers } = await supabase
        .from('orders')
        .select(`
          farmer_profile:farmer_id (
            id,
            farm_name,
            farm_location,
            avatar_url,
            rating
          )
        `)
        .eq('buyer_id', user.id)
        .limit(10);

      // Extract unique farmers
      const uniqueFarms = [];
      const farmIds = new Set();
      orderedFarmers?.forEach(o => {
        if (o.farmer_profile && !farmIds.has(o.farmer_profile.id)) {
          farmIds.add(o.farmer_profile.id);
          uniqueFarms.push(o.farmer_profile);
        }
      });
      setFavoriteFarmers(uniqueFarms.slice(0, 4));

    } catch (err) {
      console.error('Error loading buyer dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadDashboardData();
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
        notes: `Pesan Semula dari Pesanan #${originalOrder.id.substring(0,8).toUpperCase()}`,
        is_subscription: originalOrder.is_subscription,
        subscription_frequency: originalOrder.subscription_frequency
      };

      const res = await placeOrder(payload);
      if (res.success) {
        alert('Reorder placed successfully! Redirecting to checkout...');
        navigate(`/buyer/orders?order_id=${res.order.id}`);
      } else {
        alert('Failed to reorder: ' + res.error);
      }
    } catch (err) {
      console.error('Reorder error:', err);
      alert('Error during reordering: ' + err.message);
    }
  };

  // Toggle active subscription (pause/resume)
  const handleToggleActive = async (orderId, nextFrequency) => {
    const res = await subscribeOrder(orderId, nextFrequency || 'weekly');
    if (res.success) {
      // Reload lists
      await loadDashboardData();
    }
  };

  if (loading && recentOrders.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Header Info */}
      <div className="bg-gradient-to-r from-[#1B4332] to-[#40916C] rounded-lg shadow-md p-6 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
            <Store className="h-6 w-6 text-accent" />
            <span>Papan Pemuka Kedai / Buyer Dashboard</span>
          </h2>
          <p className="text-xs text-white/80 mt-1">Urus pesanan, langganan keperluan harian, dan beli hasil segar borong.</p>
        </div>
        <Link
          to="/buyer/marketplace"
          className="px-4 py-2 bg-accent hover:bg-accent-light text-white text-xs font-bold rounded-lg shadow-sm transition-all hover:scale-105 btn-press shrink-0 flex items-center gap-1"
        >
          <span>Buka Pasar Tani</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns - Orders & Favorites */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Recent Orders */}
          <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-text-primary uppercase tracking-wider">
                {t('buyer.recentOrders')}
              </h3>
              <Link to="/buyer/orders" className="text-xs font-semibold text-secondary hover:text-primary flex items-center gap-1">
                <span>Semua Sejarah</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="text-center py-6 text-text-muted text-xs">
                Anda belum membuat sebarang pesanan lagi. <Link to="/buyer/marketplace" className="text-secondary font-bold underline">Beli sekarang!</Link>
              </div>
            ) : (
              <div className="divide-y divide-border/40">
                {recentOrders.map(order => (
                  <div key={order.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-text-primary text-xs">
                        Peladang: {order.farmer_profile?.farm_name}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-text-muted mt-0.5">
                        <span className="font-mono">{order.id.substring(0, 8).toUpperCase()}</span>
                        <span>•</span>
                        <span>{new Date(order.created_at).toLocaleDateString('ms-MY')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <p className="text-xs font-bold text-primary">RM {parseFloat(order.total_amount).toFixed(2)}</p>
                        <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full mt-0.5 status-${order.status} uppercase`}>
                          {order.status}
                        </span>
                      </div>
                      <Link
                        to={`/buyer/orders?order_id=${order.id}`}
                        className="p-1.5 bg-background text-text-secondary hover:text-primary rounded-md transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favourite Farmers */}
          <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
            <h3 className="text-sm font-black text-text-primary uppercase tracking-wider">
              {t('buyer.favFarmers')}
            </h3>

            {favoriteFarmers.length === 0 ? (
              <div className="text-center py-4 text-text-muted text-xs">
                Urusniaga pertama anda akan menetapkan senarai peladang pilihan anda di sini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {favoriteFarmers.map(farmer => (
                  <div key={farmer.id} className="bg-background/40 border border-border/30 p-4 rounded-lg flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-full bg-secondary/15 text-secondary flex items-center justify-center font-bold">
                        {farmer.avatar_url ? (
                          <img src={farmer.avatar_url} alt="logo" className="h-full w-full object-cover rounded-full" />
                        ) : (
                          farmer.farm_name[0]
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-xs text-text-primary">{farmer.farm_name}</p>
                        <p className="text-[10px] text-text-secondary">{farmer.farm_location}</p>
                      </div>
                    </div>
                    
                    <Link
                      to={`/buyer/marketplace?search=${encodeURIComponent(farmer.farm_name)}`}
                      className="px-2.5 py-1.5 bg-white border border-border text-secondary hover:text-primary text-[10px] font-bold rounded-md transition-colors"
                    >
                      Beli Hasil
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Columns - Daily Essentials Widget */}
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
