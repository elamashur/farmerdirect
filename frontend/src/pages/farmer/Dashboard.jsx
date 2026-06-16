import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TrendingUp, ShoppingCart, Clock, CheckCircle, Package, ArrowRight, Eye, Calendar, Award } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

export default function FarmerDashboard() {
  const { t, i18n } = useTranslation();
  const { user, profile } = useAuthStore();
  
  const [stats, setStats] = useState({
    grossSales: 0,
    ordersCount: 0,
    pendingPayouts: 0,
    activeProducts: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function loadDashboardData() {
      try {
        setLoading(true);

        // 1. Fetch Orders for calculations
        const { data: orders, error: ordersError } = await supabase
          .from('orders')
          .select('*')
          .eq('farmer_id', user.id);

        if (ordersError) throw ordersError;

        let gross = 0;
        let pending = 0;
        let deliveredCount = 0;

        orders?.forEach(order => {
          const orderTotal = parseFloat(order.total_amount || 0);
          const payoutVal = parseFloat(order.farmer_payout || (orderTotal * 0.92));
          
          if (order.payment_status === 'paid') {
            gross += orderTotal;
            if (order.status !== 'delivered') {
              // Paid but not yet delivered (payout pending)
              pending += payoutVal;
            }
          }
          if (order.status === 'delivered') {
            deliveredCount++;
          }
        });

        // 2. Fetch Active Products count
        const { count: prodCount } = await supabase
          .from('products')
          .select('*', { count: 'exact', head: true })
          .eq('farmer_id', user.id)
          .eq('is_available', true);

        setStats({
          grossSales: gross,
          ordersCount: orders?.length || 0,
          pendingPayouts: pending,
          activeProducts: prodCount || 0
        });

        // 3. Fetch 5 Recent Orders
        const { data: recOrders } = await supabase
          .from('orders')
          .select(`
            *,
            profiles:buyer_id (
              business_name,
              full_name
            )
          `)
          .eq('farmer_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5);

        if (recOrders) setRecentOrders(recOrders);

        // 4. Fetch Products listed by Farmer
        const { data: prods } = await supabase
          .from('products')
          .select('*')
          .eq('farmer_id', user.id)
          .order('available_qty', { ascending: true }) // highlights low stock
          .limit(5);

        if (prods) setTopProducts(prods);

      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  const lang = i18n.language;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary to-primary-light rounded-lg shadow-md p-6 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
            <Award className="h-6 w-6 text-accent" />
            <span>{t('common.welcome')}, {profile?.farmer_profile?.farm_name || profile?.full_name}</span>
          </h2>
          <p className="text-xs text-white/80 mt-1">
            Status Pengesahan: <strong className="text-accent">{profile?.verified ? 'DISAHKAN / VERIFIED' : 'MENUNGGU PENGESAHAN / PENDING VERIFICATION'}</strong>
          </p>
        </div>
        <Link
          to="/farmer/products/new"
          className="px-4 py-2 bg-accent hover:bg-accent-light text-white text-xs font-bold rounded-lg shadow-sm transition-all hover:scale-105 btn-press shrink-0"
        >
          {t('farmer.addProduct')}
        </Link>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
        {/* Gross Sales */}
        <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-full">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{t('farmer.sales')}</p>
            <p className="text-xl font-black text-text-primary mt-1">RM {stats.grossSales.toFixed(2)}</p>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 flex items-center gap-4">
          <div className="p-3 bg-secondary/15 text-secondary rounded-full">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{t('farmer.ordersThisWeek')}</p>
            <p className="text-xl font-black text-text-primary mt-1">{stats.ordersCount}</p>
          </div>
        </div>

        {/* Pending Payouts */}
        <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 flex items-center gap-4">
          <div className="p-3 bg-accent/20 text-accent-dark rounded-full">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{t('farmer.pendingPayouts')}</p>
            <p className="text-xl font-black text-accent-dark mt-1">RM {stats.pendingPayouts.toFixed(2)}</p>
          </div>
        </div>

        {/* Active Products */}
        <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 flex items-center gap-4">
          <div className="p-3 bg-success/10 text-success rounded-full">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Hasil Aktif / Active Produce</p>
            <p className="text-xl font-black text-text-primary mt-1">{stats.activeProducts}</p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Recent Orders (Left Col) */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-text-primary uppercase tracking-wider">
              Pesanan Terkini / Recent Incoming Orders
            </h3>
            <Link to="/farmer/orders" className="text-xs font-semibold text-secondary hover:text-primary flex items-center gap-1">
              <span>Semua Pesanan</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-text-muted text-xs">
              Tiada pesanan masuk lagi.
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {recentOrders.map(order => (
                <div key={order.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-text-primary">
                      {order.profiles?.business_name || order.profiles?.full_name || 'Pembeli Kedai'}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-text-muted">
                      <span className="font-mono">{order.id.substring(0, 8).toUpperCase()}</span>
                      <span>•</span>
                      <span>{new Date(order.created_at).toLocaleDateString('ms-MY')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <p className="text-xs font-bold text-primary">RM {parseFloat(order.total_amount).toFixed(2)}</p>
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full mt-0.5 status-${order.status}`}>
                        {order.status.toUpperCase()}
                      </span>
                    </div>
                    <Link
                      to={`/farmer/orders`}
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

        {/* Inventory Stock Warnings (Right Col) */}
        <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-text-primary uppercase tracking-wider">
              Status Stok / Stock Warning
            </h3>
            <Link to="/farmer/products" className="text-xs font-semibold text-secondary hover:text-primary flex items-center gap-1">
              <span>Urus Stok</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </Link>
          </div>

          {topProducts.length === 0 ? (
            <div className="text-center py-8 text-text-muted text-xs">
              Tiada produk didaftarkan.
            </div>
          ) : (
            <div className="space-y-4">
              {topProducts.map(prod => {
                const stock = parseFloat(prod.available_qty);
                const isLow = stock < parseFloat(prod.min_order_qty) * 2;
                
                return (
                  <div key={prod.id} className="space-y-1">
                    <div className="flex justify-between items-baseline gap-2 text-xs">
                      <span className="font-bold text-text-primary truncate">{lang === 'ms' ? prod.name_ms : prod.name_en}</span>
                      <span className={`font-mono font-bold ${isLow ? 'text-error' : 'text-text-secondary'}`}>
                        {stock} {prod.unit}
                      </span>
                    </div>
                    {/* Progress representation */}
                    <div className="w-full bg-background h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isLow ? 'bg-error' : 'bg-primary'}`}
                        style={{ width: `${Math.min(100, (stock / 150) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
