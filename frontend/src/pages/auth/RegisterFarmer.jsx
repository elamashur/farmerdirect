import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sprout, Mail, User, Phone, MapPin, AlignLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

export default function RegisterFarmer() {
  const { t } = useTranslation();
  const { user, profile, registerProfile, loginWithOtp, loading, error } = useAuthStore();
  const navigate = useNavigate();

  // If already has profile, redirect to dashboard
  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else {
        navigate('/buyer/dashboard');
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
  const [state, setState] = useState('Pahang'); // Default to Pahang (Cameron Highlands)
  const [referredBy, setReferredBy] = useState('');
  
  // Farmer specific fields
  const [farmName, setFarmName] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [farmType, setFarmType] = useState('mixed');
  const [farmDescription, setFarmDescription] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');

  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [regError, setRegError] = useState(null);

  const statesList = [
    'Pahang', 'Selangor', 'Perak', 'Kedah', 'Johor', 'Melaka', 'Negeri Sembilan',
    'Kelantan', 'Terengganu', 'Perlis', 'Penang', 'Sabah', 'Sarawak', 'Kuala Lumpur'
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
      role: 'farmer',
      fullName,
      phone,
      businessName: businessName || farmName,
      state,
      referredBy,
      farmName,
      farmLocation,
      farmType,
      farmDescription,
      avatarUrl,
      bannerUrl
    };

    const res = await registerProfile(profilePayload);
    if (res.success) {
      setRegisterSuccess(true);
      setTimeout(() => {
        navigate('/farmer/dashboard');
      }, 2000);
    } else {
      setRegError(res.error);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-background flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-8 bg-white p-8 rounded-lg shadow-md border border-border/30 animate-fade-in">
        
        {/* Header */}
        <div className="text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-4">
            <Sprout className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('auth.registerFarmer')}
          </h2>
          <p className="mt-2 text-xs text-text-secondary">
            Join FarmDirect and list your agricultural produce to verified local retail stores.
          </p>
        </div>

        {/* STEP 1: Unauthenticated User - Signup via OTP */}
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
                  We sent a secure magic link to <strong className="text-text-primary">{email}</strong>. Sila semak peti masuk e-mel anda, klik pautan untuk masuk, kemudian selesaikan pendaftaran peladang.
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
                      placeholder="farmer@ladang.my"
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

        {/* STEP 2: Authenticated - Complete Profile Questionnaire */}
        {user && !profile && (
          <form onSubmit={handleOnboard} className="space-y-6 stagger-children">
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
                  Creating your farmer marketplace dashboard...
                </p>
              </div>
            ) : (
              <>
                {/* Section 1: Contact Info */}
                <div>
                  <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-4">
                    1. Hubungan & Hubungi / Contact Info
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        placeholder="Ahmad Ali"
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
                  </div>
                </div>

                {/* Section 2: Farm Info */}
                <div>
                  <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-4">
                    2. Perihal Ladang / Farm Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                        {t('auth.farmName')}
                      </label>
                      <input
                        type="text"
                        required
                        value={farmName}
                        onChange={(e) => setFarmName(e.target.value)}
                        className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                        placeholder="Cameron Farm Organic"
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
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                        {t('auth.farmType')}
                      </label>
                      <select
                        value={farmType}
                        onChange={(e) => setFarmType(e.target.value)}
                        className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                      >
                        <option value="vegetables">Sayur-sayuran / Vegetables</option>
                        <option value="eggs_poultry">Telur & Ayam / Eggs & Poultry</option>
                        <option value="fruits">Buah-buahan / Fruits</option>
                        <option value="herbs">Herba / Herbs</option>
                        <option value="mixed">Campuran / Mixed</option>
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
                  </div>

                  <div className="mt-4">
                    <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                      {t('auth.farmLocation')}
                    </label>
                    <input
                      type="text"
                      required
                      value={farmLocation}
                      onChange={(e) => setFarmLocation(e.target.value)}
                      className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                      placeholder="Lot 123, Jalan Ladang, Brinchang, Cameron Highlands"
                    />
                  </div>

                  <div className="mt-4">
                    <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                      {t('auth.farmDescription')}
                    </label>
                    <textarea
                      rows="3"
                      value={farmDescription}
                      onChange={(e) => setFarmDescription(e.target.value)}
                      className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                      placeholder="Penerangan ringkas tentang ladang, jenis hasil tanaman, kaedah penanaman..."
                    />
                  </div>
                </div>

                {/* Section 3: Branding Photos */}
                <div>
                  <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-4">
                    3. Foto & Jenama / Photos (Opsional)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                        {t('auth.avatar')}
                      </label>
                      <input
                        type="url"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                        {t('auth.banner')}
                      </label>
                      <input
                        type="url"
                        value={bannerUrl}
                        onChange={(e) => setBannerUrl(e.target.value)}
                        className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 border border-transparent rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary-light transition-all btn-press shadow-sm"
                  >
                    {loading ? t('auth.submitting') : 'Selesai & Bina Akaun Peladang'}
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
