import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingUp, Percent, Wallet, Sparkles } from 'lucide-react';

export default function CommissionBreakdown({ gross, commission, payout, referralBonus = 0 }) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6">
      <h3 className="font-bold text-text-primary text-sm uppercase tracking-wider mb-4 flex items-center gap-1.5">
        <Percent className="h-4.5 w-4.5 text-secondary" />
        <span>{t('farmer.earnings')}</span>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Gross Sales */}
        <div className="bg-background/40 border border-border/30 rounded-lg p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
              {t('farmer.grossSales')}
            </p>
            <p className="text-lg font-black text-text-primary mt-0.5">
              RM {parseFloat(gross).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Platform Fee */}
        <div className="bg-error/5 border border-error/10 rounded-lg p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-error/10 text-error">
            <Percent className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-error uppercase tracking-wider">
              {t('farmer.platformFee')}
            </p>
            <p className="text-lg font-black text-error mt-0.5">
              - RM {parseFloat(commission).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Net Payout */}
        <div className="bg-success/5 border border-success/10 rounded-lg p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-success/10 text-success">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-success uppercase tracking-wider">
              {t('farmer.netPayout')}
            </p>
            <p className="text-lg font-black text-success mt-0.5">
              RM {parseFloat(payout).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Referral Bonus */}
        <div className="bg-accent/5 border border-accent/15 rounded-lg p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-accent/20 text-accent-dark">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-accent-dark uppercase tracking-wider">
              {t('farmer.referralBonus')}
            </p>
            <p className="text-lg font-black text-accent-dark mt-0.5">
              + RM {parseFloat(referralBonus).toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
