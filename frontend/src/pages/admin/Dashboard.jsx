import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, Users, ShoppingCart, Percent, ShieldCheck, Check, X, ShieldAlert, Award, FileText, Gift } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { user, profile } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');

  const [stats, setStats] = useState({
    gmv: 0,
    totalOrders: 0,
    activeFarmers: 0,
    commissionEarned: 0,
    referralsPaid: 0
  });

  const [farmers, setFarmers] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [referrals, setReferrals] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadAdminData = async () => {
    try {
      setLoading(true);

      // 1. Fetch profiles for farmers & buyers lists
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('*');

      const farmerProfiles = allProfiles?.filter(p => p.role === 'farmer') || [];
      const buyerProfiles = allProfiles?.filter(p => p.role === 'buyer') || [];
      
      setFarmers(farmerProfiles);
      setBuyers(buyerProfiles);

      // 2. Fetch all orders
      const { data: allOrders } = await supabase
        .from('orders')
        .select(`
          *,
          buyer_profile:buyer_id (
            business_name,
            full_name
          ),
          farmer_profile:farmer_id (
            farm_name
          )
        `)
        .order('created_at', { ascending: false });

      setOrders(allOrders || []);

      // 3. Fetch all transactions
      const { data: allTxs } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false });

      setTransactions(allTxs || []);

      // 4. Fetch all referrals
      const { data: allRefs } = await supabase
        .from('referrals')
        .select(`
          *,
          referrer:referrer_id (
            full_name,
            business_name
          ),
          referred:referred_id (
            full_name,
            business_name
          )
        `)
        .order('created_at', { ascending: false });

      setReferrals(allRefs || []);

      // Calculate Stats
      let gmvSum = 0;
      let commSum = 0;
      let refPaidSum = 0;

      allOrders?.forEach(o => {
        if (o.payment_status === 'paid') {
          gmvSum += parseFloat(o.total_amount || 0);
          commSum += parseFloat(o.commission_amount || 0);
        }
      });

      allRefs?.forEach(r => {
        refPaidSum += parseFloat(r.commission_earned || 0);
      });

      setStats({
        gmv: gmvSum,
        totalOrders: allOrders?.length || 0,
        activeFarmers: farmerProfiles.filter(f => f.verified).length,
        commissionEarned: commSum,
        referralsPaid: refPaidSum
      });

    } catch (err) {
      console.error('Error loading admin details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && profile?.role === 'admin') {
      loadAdminData();
    }
  }, [user, profile]);

  const handleVerifyFarmer = async (farmerId, currentVerifiedStatus) => {
    setUpdatingId(farmerId);
    try {
      // Toggle verified boolean in profiles table
      const { error } = await supabase
        .from('profiles')
        .update({ verified: !currentVerifiedStatus })
        .eq('id', farmerId);

      if (error) throw error;
      
      // Reload lists
      await loadAdminData();
    } catch (err) {
      console.error('Error verifying farmer:', err);
      alert('Verification update failed: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="h-12 w-12 text-error mx-auto" />
        <h2 className="text-lg font-black text-text-primary uppercase tracking-tight">Akses Dihalang / Access Denied</h2>
        <p className="text-xs text-text-muted">Hanya pentadbir sistem (Admin) yang boleh melawat papan pemuka ini.</p>
        <Link to="/" className="inline-block px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg">Kembali ke Utama</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight flex items-center gap-1.5">
          <ShieldCheck className="h-7 w-7 text-primary" />
          <span>Sistem Pentadbir / Admin Operations Control</span>
        </h2>
        <p className="text-xs text-text-secondary">Uruskan platform, sahkan peladang, periksa aliran transaksi borong, dan jejak rangkaian komisyen rujukan.</p>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 stagger-children">
        {/* GMV */}
        <div className="bg-white rounded-lg border border-border/30 p-5 flex items-center gap-3">
          <div className="p-2.5 bg-primary/10 text-primary rounded-lg"><LayoutDashboard className="h-5 w-5" /></div>
          <div>
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider">GMV Platform</span>
            <p className="text-base font-black text-text-primary mt-0.5">RM {stats.gmv.toFixed(2)}</p>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white rounded-lg border border-border/30 p-5 flex items-center gap-3">
          <div className="p-2.5 bg-secondary/15 text-secondary rounded-lg"><ShoppingCart className="h-5 w-5" /></div>
          <div>
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Jumlah Pesanan</span>
            <p className="text-base font-black text-text-primary mt-0.5">{stats.totalOrders} pesanan</p>
          </div>
        </div>

        {/* Verified Farmers */}
        <div className="bg-white rounded-lg border border-border/30 p-5 flex items-center gap-3">
          <div className="p-2.5 bg-success/10 text-success rounded-lg"><Users className="h-5 w-5" /></div>
          <div>
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Peladang Disahkan</span>
            <p className="text-base font-black text-text-primary mt-0.5">{stats.activeFarmers} peladang</p>
          </div>
        </div>

        {/* Commission */}
        <div className="bg-white rounded-lg border border-border/30 p-5 flex items-center gap-3">
          <div className="p-2.5 bg-error/5 text-error rounded-lg"><Percent className="h-5 w-5" /></div>
          <div>
            <span className="text-[9px] font-bold text-error uppercase tracking-wider">Komisyen (8%)</span>
            <p className="text-base font-black text-error mt-0.5">RM {stats.commissionEarned.toFixed(2)}</p>
          </div>
        </div>

        {/* Referrals paid */}
        <div className="bg-white rounded-lg border border-border/30 p-5 flex items-center gap-3">
          <div className="p-2.5 bg-accent/20 text-accent-dark rounded-lg"><Gift className="h-5 w-5" /></div>
          <div>
            <span className="text-[9px] font-bold text-accent-dark uppercase tracking-wider">Komisyen Rujukan</span>
            <p className="text-base font-black text-accent-dark mt-0.5">RM {stats.referralsPaid.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border/40 gap-2 overflow-x-auto">
        {['overview', 'farmers', 'buyers', 'orders', 'transactions', 'referrals'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === tab
                ? 'border-primary text-primary bg-primary/5'
                : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div className="bg-white rounded-lg border border-border/30 overflow-hidden shadow-xs">
        
        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="p-6 space-y-6">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Ringkasan Operasi / Operations Summary</h3>
            <p className="text-xs text-text-secondary">Papan pemuka ini memberikan statistik keseluruhan pasaran FarmDirect Malaysia secara automatik.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="bg-background/40 border border-border/30 p-4 rounded-lg">
                <h4 className="font-bold text-xs text-text-primary mb-2">Pecahan Role Pengguna / User Roles</h4>
                <div className="text-xs space-y-1 text-text-secondary">
                  <p>Jumlah Peladang: <strong className="text-text-primary">{farmers.length}</strong></p>
                  <p>Jumlah Kedai Runcit (Buyers): <strong className="text-text-primary">{buyers.length}</strong></p>
                </div>
              </div>

              <div className="bg-background/40 border border-border/30 p-4 rounded-lg">
                <h4 className="font-bold text-xs text-text-primary mb-2">Pembayaran Webhook FPX / Webhook Audits</h4>
                <div className="text-xs space-y-1 text-text-secondary">
                  <p>Log Transaksi: <strong className="text-text-primary">{transactions.length} rekod</strong></p>
                  <p>Aliran Komisyen Rujukan: <strong className="text-text-primary">{referrals.length} log bonus</strong></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Farmers */}
        {activeTab === 'farmers' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40 text-xs">
              <thead className="bg-background/50 font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Nama Peladang / Business</th>
                  <th className="px-6 py-4">Nombor Tel</th>
                  <th className="px-6 py-4">Negeri</th>
                  <th className="px-6 py-4">Kod Rujukan</th>
                  <th className="px-6 py-4">Tarikh Daftar</th>
                  <th className="px-6 py-4">Pengesahan</th>
                  <th className="px-6 py-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-text-secondary">
                {farmers.map(f => (
                  <tr key={f.id} className="hover:bg-background/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-text-primary">
                      {f.business_name || f.full_name}
                    </td>
                    <td className="px-6 py-4 font-mono">{f.phone || '-'}</td>
                    <td className="px-6 py-4">{f.state}</td>
                    <td className="px-6 py-4 font-mono">{f.referral_code}</td>
                    <td className="px-6 py-4">{new Date(f.created_at).toLocaleDateString('ms-MY')}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${f.verified ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                        {f.verified ? 'VERIFIED' : 'PENDING'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleVerifyFarmer(f.id, f.verified)}
                        disabled={updatingId === f.id}
                        className={`px-3 py-1 rounded text-[10px] font-bold transition-all btn-press ${
                          f.verified 
                            ? 'bg-error/5 text-error hover:bg-error/10 border border-error/10'
                            : 'bg-primary text-white hover:bg-primary-light'
                        }`}
                      >
                        {f.verified ? 'Nyahsahkan' : 'Sahkan / Verify'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Buyers */}
        {activeTab === 'buyers' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40 text-xs">
              <thead className="bg-background/50 font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Nama Kedai Runcit / Buyer</th>
                  <th className="px-6 py-4">Penerima Rasmi</th>
                  <th className="px-6 py-4">Nombor Tel</th>
                  <th className="px-6 py-4">Negeri</th>
                  <th className="px-6 py-4">Kod Rujukan</th>
                  <th className="px-6 py-4">Tarikh Daftar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-text-secondary font-medium">
                {buyers.map(b => (
                  <tr key={b.id} className="hover:bg-background/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-text-primary">{b.business_name}</td>
                    <td className="px-6 py-4">{b.full_name}</td>
                    <td className="px-6 py-4 font-mono">{b.phone || '-'}</td>
                    <td className="px-6 py-4">{b.state}</td>
                    <td className="px-6 py-4 font-mono">{b.referral_code}</td>
                    <td className="px-6 py-4">{new Date(b.created_at).toLocaleDateString('ms-MY')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Orders */}
        {activeTab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40 text-xs">
              <thead className="bg-background/50 font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Kedai (Buyer)</th>
                  <th className="px-6 py-4">Ladang (Farmer)</th>
                  <th className="px-6 py-4">Jumlah Besar</th>
                  <th className="px-6 py-4">Bayaran</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Tarikh Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-text-secondary font-medium">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-background/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-text-primary uppercase">{o.id.substring(0,8)}</td>
                    <td className="px-6 py-4">{o.buyer_profile?.business_name || 'Buyer'}</td>
                    <td className="px-6 py-4">{o.farmer_profile?.farm_name || 'Farmer'}</td>
                    <td className="px-6 py-4 font-bold text-primary">RM {parseFloat(o.total_amount).toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${o.payment_status === 'paid' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full status-${o.status} uppercase`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">{new Date(o.created_at).toLocaleDateString('ms-MY')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 5: Transactions */}
        {activeTab === 'transactions' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40 text-xs">
              <thead className="bg-background/50 font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Jumlah Besar</th>
                  <th className="px-6 py-4">Platform Fee (8%)</th>
                  <th className="px-6 py-4">Farmer Payout</th>
                  <th className="px-6 py-4">Billplz Ref ID</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Masa Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-text-secondary font-medium">
                {transactions.map(t => (
                  <tr key={t.id} className="hover:bg-background/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-text-primary uppercase">{t.order_id.substring(0,8)}</td>
                    <td className="px-6 py-4 font-bold">RM {parseFloat(t.amount).toFixed(2)}</td>
                    <td className="px-6 py-4 text-error font-semibold">- RM {parseFloat(t.commission || 0).toFixed(2)}</td>
                    <td className="px-6 py-4 text-success font-black">RM {parseFloat(t.farmer_payout || 0).toFixed(2)}</td>
                    <td className="px-6 py-4 font-mono text-[10px] text-text-muted">{t.billplz_transaction_id || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${t.status === 'completed' ? 'bg-success/15 text-success' : 'bg-warning/10 text-warning'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">{new Date(t.created_at).toLocaleString('ms-MY')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 6: Referrals */}
        {activeTab === 'referrals' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40 text-xs">
              <thead className="bg-background/50 font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Penerima Bonus (Referrer)</th>
                  <th className="px-6 py-4">Pengguna Dirujuk (Referred)</th>
                  <th className="px-6 py-4">Order ID Asal</th>
                  <th className="px-6 py-4">Bonus Rujukan (20% of Fee)</th>
                  <th className="px-6 py-4">Tarikh Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-text-secondary font-medium">
                {referrals.map(r => (
                  <tr key={r.id} className="hover:bg-background/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-text-primary">
                      {r.referrer?.business_name || r.referrer?.full_name}
                    </td>
                    <td className="px-6 py-4">
                      {r.referred?.business_name || r.referred?.full_name}
                    </td>
                    <td className="px-6 py-4 font-mono uppercase text-[10px]">{r.order_id ? r.order_id.substring(0,8) : '-'}</td>
                    <td className="px-6 py-4 font-extrabold text-accent-dark">
                      RM {parseFloat(r.commission_earned).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">{new Date(r.created_at).toLocaleDateString('ms-MY')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
