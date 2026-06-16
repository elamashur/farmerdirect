import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DollarSign, ShieldAlert, Award, FileText, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';
import CommissionBreakdown from '../../components/CommissionBreakdown';

export default function FarmerPayouts() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  
  const [financials, setFinancials] = useState({
    gross: 0,
    commission: 0,
    payout: 0,
    referrals: 0
  });
  const [payoutList, setPayoutList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function loadFinancials() {
      try {
        setLoading(true);

        // 1. Fetch farmer orders that are paid
        const { data: orders, error: ordersError } = await supabase
          .from('orders')
          .select('*')
          .eq('farmer_id', user.id)
          .eq('payment_status', 'paid');

        if (ordersError) throw ordersError;

        let grossSum = 0;
        let commSum = 0;
        let paySum = 0;

        orders?.forEach(order => {
          grossSum += parseFloat(order.total_amount || 0);
          commSum += parseFloat(order.commission_amount || 0);
          paySum += parseFloat(order.farmer_payout || 0);
        });

        // 2. Fetch referral bonus earnings
        const { data: refData } = await supabase
          .from('referrals')
          .select('commission_earned')
          .eq('referrer_id', user.id);

        let refSum = 0;
        refData?.forEach(ref => {
          refSum += parseFloat(ref.commission_earned || 0);
        });

        setFinancials({
          gross: grossSum,
          commission: commSum,
          payout: paySum,
          referrals: refSum
        });

        // 3. Payout history (completed paid orders)
        const { data: histData } = await supabase
          .from('orders')
          .select(`
            id,
            total_amount,
            commission_amount,
            farmer_payout,
            created_at,
            status,
            profiles:buyer_id (
              business_name,
              full_name
            )
          `)
          .eq('farmer_id', user.id)
          .eq('payment_status', 'paid')
          .order('created_at', { ascending: false });

        if (histData) setPayoutList(histData);

      } catch (err) {
        console.error('Error loading farmer payout financials:', err);
      } finally {
        setLoading(false);
      }
    }

    loadFinancials();
  }, [user]);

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
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
          {t('common.payouts')} & Pendapatan / Earnings
        </h2>
        <p className="text-xs text-text-secondary">Lihat pecahan kewangan jualan anda, komisyen platform, dan rekod bayaran bersih.</p>
      </div>

      {/* Financials Breakdown Widget */}
      <CommissionBreakdown
        gross={financials.gross}
        commission={financials.commission}
        payout={financials.payout}
        referralBonus={financials.referrals}
      />

      {/* Payout History List */}
      <div className="bg-white rounded-lg shadow-sm border border-border/30 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/40">
          <h3 className="font-bold text-text-primary text-sm uppercase tracking-wider">
            Sejarah Bayaran / Payout Transactions History
          </h3>
        </div>

        {payoutList.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">
            Tiada sejarah bayaran jualan lagi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/40">
              <thead className="bg-background/50 text-[10px] font-bold text-text-muted uppercase tracking-wider text-left">
                <tr>
                  <th className="px-6 py-4">Tarikh / Order ID</th>
                  <th className="px-6 py-4">Pembeli / Buyer</th>
                  <th className="px-6 py-4">Jumlah Kasar (Gross)</th>
                  <th className="px-6 py-4">Komisyen Platform (8%)</th>
                  <th className="px-6 py-4">Jumlah Bersih (Net Payout)</th>
                  <th className="px-6 py-4">Status Pesanan</th>
                  <th className="px-6 py-4 text-right">Invois</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 text-xs text-text-secondary">
                {payoutList.map(item => (
                  <tr key={item.id} className="hover:bg-background/30 transition-colors">
                    {/* Date & ID */}
                    <td className="px-6 py-4">
                      <p className="font-bold text-text-primary">{new Date(item.created_at).toLocaleDateString('ms-MY')}</p>
                      <p className="text-[10px] text-text-muted font-mono">{item.id.substring(0, 8).toUpperCase()}</p>
                    </td>

                    {/* Buyer */}
                    <td className="px-6 py-4 font-semibold text-text-primary">
                      {item.profiles?.business_name || item.profiles?.full_name || 'Pembeli Kedai'}
                    </td>

                    {/* Gross */}
                    <td className="px-6 py-4 font-bold">
                      RM {parseFloat(item.total_amount).toFixed(2)}
                    </td>

                    {/* Platform Fee */}
                    <td className="px-6 py-4 font-semibold text-error">
                      - RM {parseFloat(item.commission_amount || 0).toFixed(2)}
                    </td>

                    {/* Net Payout */}
                    <td className="px-6 py-4 font-black text-success">
                      RM {parseFloat(item.farmer_payout || 0).toFixed(2)}
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full status-${item.status} uppercase`}>
                        {item.status}
                      </span>
                    </td>

                    {/* Invoice Download */}
                    <td className="px-6 py-4 text-right">
                      <a
                        href={`/api/invoices/generate/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:text-primary transition-colors hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>PDF Invois</span>
                      </a>
                    </td>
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
