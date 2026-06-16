import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function Login() {
  const { t } = useTranslation();
  const { loginWithOtp, loading, error } = useAuthStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email) return;

    const res = await loginWithOtp(email);
    if (res.success) {
      setSent(true);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-background">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow-md border border-border/30 animate-scale-in">
        <div className="text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('auth.login')}
          </h2>
          <p className="mt-2 text-xs text-text-secondary">
            B2B Marketplace Portal: Ladang ke Kedai Runcit
          </p>
        </div>

        {sent ? (
          <div className="bg-success/5 border border-success/20 rounded-lg p-5 text-center space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20 text-success mx-auto">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-success uppercase tracking-wider">
              Pautan Dihantar / Access Link Sent
            </p>
            <p className="text-xs text-text-secondary leading-relaxed">
              {t('auth.otpSent')}
            </p>
            <div className="pt-2">
              <button
                onClick={() => setSent(false)}
                className="text-xs font-semibold text-secondary hover:text-primary underline"
              >
                Cuba alamat e-mel lain / Try another email
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="bg-error/5 border border-error/20 rounded-lg p-3 text-center">
                <span className="text-xs font-semibold text-error">{error}</span>
              </div>
            )}

            <div className="rounded-md space-y-4">
              <div>
                <label htmlFor="email-address" className="text-xs font-bold text-text-muted uppercase tracking-wider block mb-1">
                  {t('auth.emailLabel')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                    <Mail className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="email-address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 border border-border rounded-lg bg-background text-text-primary text-sm focus:outline-hidden focus:border-secondary transition-all"
                    placeholder="nama@kedaianda.com"
                  />
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading || !email}
                className="w-full flex justify-center items-center gap-1.5 py-3 px-4 border border-transparent rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary-light shadow-sm transition-all btn-press disabled:opacity-40"
              >
                {loading ? t('common.loading') : t('auth.sendOtp')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="text-center pt-2 text-[11px] text-text-muted space-y-1">
              <p>Belum mempunyai akaun? Daftar sekarang:</p>
              <div className="flex items-center justify-center gap-4 font-bold text-secondary">
                <a href="/register/buyer" className="hover:underline hover:text-primary">
                  Daftar Kedai (Buyer)
                </a>
                <span>|</span>
                <a href="/register/farmer" className="hover:underline hover:text-primary">
                  Daftar Peladang (Farmer)
                </a>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
