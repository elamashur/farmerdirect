import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Store, Mail, User, Phone, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function RegisterBuyer() {
  const { t } = useTranslation();
  const { user, profile, registerProfile, loginWithOtp, loading, error } = useAuthStore();
  const navigate = useNavigate();

  // If already onboarded, redirect
  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else {
        navigate('/buyer/marketplace');
      }
    }
  }, [user, profile, navigate]);

  // Auth fields (for unauthenticated users)
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Profile Onboarding fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [state, setState] = useState('Selangor'); // Default to Selangor
  const [referredBy, setReferredBy] = useState('');

  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [regError, setRegError] = useState(null);

  const statesList = [
    'Selangor', 'Kuala Lumpur', 'Pahang', 'Perak', 'Kedah', 'Johor', 'Melaka',
    'Negeri Sembilan', 'Kelantan', 'Terengganu', 'Perlis', 'Penang', 'Sabah', 'Sarawak'
  ];

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) return;
    const res = await loginWithOtp(email);
    if (res.success) {
      setOtpSent(true);
    }
  };

  const handleOnboard = async (e) => {
    e.preventDefault();
    if (!user) return;

    setRegError(null);
    const profilePayload = {
      id: user.id,
      role: 'buyer',
      fullName,
      phone,
      businessName,
      state,
      referredBy
    };

    const res = await registerProfile(profilePayload);
    if (res.success) {
      setRegisterSuccess(true);
      setTimeout(() => {
        navigate('/buyer/marketplace');
      }, 2000);
    } else {
      setRegError(res.error);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-background flex items-center justify-center">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow-md border border-border/30 animate-fade-in">
        
        {/* Header */}
        <div className="text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary mx-auto mb-4">
            <Store className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('auth.registerBuyer')}
          </h2>
          <p className="mt-2 text-xs text-text-secondary">
            Access direct, fresh wholesale produce at Cameron Highlands prices for your grocery store or restaurant.
          </p>
        </div>

        {/* STEP 1: Email Auth */}
        {!user && (
          <div className="space-y-6">
            {otpSent ? (
              <div className="bg-success/5 border border-success/20 rounded-lg p-5 text-center space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20 text-success mx-auto">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold text-success uppercase tracking-wider">
                  Access Link Sent
                </p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  We sent a secure magic link to <strong className="text-text-primary">{email}</strong>. Sila semak peti masuk e-mel anda, klik pautan untuk masuk, kemudian selesaikan pendaftaran kedai.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendOtp} className="space-y-6">
                {error && (
                  <div className="bg-error/5 border border-error/20 rounded-lg p-3 text-center">
                    <span className="text-xs font-semibold text-error">{error}</span>
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="text-xs font-bold text-text-muted uppercase tracking-wider block mb-1">
                    Enter Email Address to Start
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                      <Mail className="h-4.5 w-4.5" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2.5 border border-border rounded-lg bg-background text-text-primary text-sm focus:outline-hidden focus:border-secondary transition-all"
                      placeholder="pembeli@pasar.my"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary-light transition-all btn-press shadow-sm flex items-center justify-center gap-1.5"
                >
                  Verify Email Address
                </button>
              </form>
            )}
          </div>
        )}

        {/* STEP 2: Profile Form */}
        {user && !profile && (
          <form onSubmit={handleOnboard} className="space-y-5">
            {(error || regError) && (
              <div className="bg-error/5 border border-error/20 rounded-lg p-3 text-center">
                <span className="text-xs font-semibold text-error">{error || regError}</span>
              </div>
            )}

            {registerSuccess ? (
              <div className="bg-success/5 border border-success/20 rounded-lg p-5 text-center space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20 text-success mx-auto">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold text-success uppercase tracking-wider">
                  Registration Successful!
                </p>
                <p className="text-xs text-text-secondary">
                  Opening FarmDirect Wholesale Marketplace...
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                    {t('auth.fullName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                    placeholder="Nama Pengurus Kedai"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                    {t('auth.businessName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                    placeholder="Supermarket Segar Jaya"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                    {t('auth.phone')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                    placeholder="+60123456789"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                    {t('auth.state')}
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                  >
                    {statesList.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                    {t('auth.referralCode')}
                  </label>
                  <input
                    type="text"
                    value={referredBy}
                    onChange={(e) => setReferredBy(e.target.value)}
                    className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary font-mono"
                    placeholder="FD-XXXXXXXX"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 border border-transparent rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary-light transition-all btn-press shadow-sm"
                  >
                    {loading ? t('auth.submitting') : 'Mendaftar Akaun Pembeli'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
