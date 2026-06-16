import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Save, User, Copy, Check, ShieldCheck, Sprout } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function FarmerProfile() {
  const { t } = useTranslation();
  const { user, profile, updateProfile, loading } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [state, setState] = useState('');
  
  const [farmName, setFarmName] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [farmType, setFarmType] = useState('mixed');
  const [description, setDescription] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setBusinessName(profile.business_name || '');
      setState(profile.state || '');

      if (profile.farmer_profile) {
        const fp = profile.farmer_profile;
        setFarmName(fp.farm_name || '');
        setFarmLocation(fp.farm_location || '');
        setFarmType(fp.farm_type || 'mixed');
        setDescription(fp.description || '');
        setAvatarUrl(fp.avatar_url || '');
        setBannerUrl(fp.banner_url || '');
      }
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const payload = {
      full_name: fullName,
      phone,
      business_name: businessName || farmName,
      state,
      farm_name: farmName,
      farm_location: farmLocation,
      farm_type: farmType,
      description,
      avatar_url: avatarUrl,
      banner_url: bannerUrl
    };

    const res = await updateProfile(payload);
    if (res.success) {
      setMsg({ type: 'success', text: 'Profil berjaya dikemas kini / Profile updated successfully!' });
      setTimeout(() => setMsg(null), 3000);
    } else {
      setMsg({ type: 'error', text: 'Gagal mengemas kini profil: ' + res.error });
    }
    setSaving(false);
  };

  const copyReferralCode = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(profile.referral_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const statesList = [
    'Pahang', 'Selangor', 'Perak', 'Kedah', 'Johor', 'Melaka', 'Negeri Sembilan',
    'Kelantan', 'Terengganu', 'Perlis', 'Penang', 'Sabah', 'Sarawak', 'Kuala Lumpur'
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      
      {/* Banner Setup */}
      <div className="relative h-48 w-full bg-primary/20 rounded-lg overflow-hidden border border-border/40">
        {bannerUrl ? (
          <img src={bannerUrl} alt="banner" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-text-muted text-xs bg-gradient-to-r from-primary to-primary-light text-white/55">
            Muat naik URL gambar banner ladang anda di bawah
          </div>
        )}
        
        {/* Avatar badge */}
        <div className="absolute -bottom-6 left-6 h-20 w-20 bg-white rounded-full border-2 border-primary shadow-sm overflow-hidden flex items-center justify-center">
          {avatarUrl ? (
            <img src={avatarUrl} alt="avatar" className="h-full w-full object-cover" />
          ) : (
            <Sprout className="h-8 w-8 text-secondary" />
          )}
        </div>
      </div>

      <div className="pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('common.profile')} Peladang / Farm Profile
          </h2>
          <p className="text-xs text-text-secondary">Urus profil ladang, penjenamaan, kod rujukan, dan butiran peribadi anda.</p>
        </div>

        {/* Verification Status Banner */}
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
          profile?.verified
            ? 'bg-success/15 text-success'
            : 'bg-warning/10 text-warning'
        }`}>
          <ShieldCheck className="h-4 w-4" />
          <span>{profile?.verified ? 'PELADANG DISAHKAN / VERIFIED' : 'MENUNGGU PENGESAHAN / PENDING VERIFY'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Profile Edit Fields Form */}
        <form onSubmit={handleSave} className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-6">
          {msg && (
            <div className={`p-3 rounded-lg text-center text-xs font-bold border ${
              msg.type === 'success' ? 'bg-success/5 border-success/20 text-success' : 'bg-error/5 border-error/20 text-error'
            }`}>
              {msg.text}
            </div>
          )}

          {/* User Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-2">
              1. Pengurusan Akaun / Account Owner Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Nama Penuh Pemilik
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Nombor Telefon (WhatsApp)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
            </div>
          </div>

          {/* Farm Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-2">
              2. Maklumat Ladang / Farm Settings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Nama Ladang (Farm Name)
                </label>
                <input
                  type="text"
                  required
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Kawasan / Negeri Ladang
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Kategori Utama Ladang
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
                  Lokasi / Alamat Fizikal Ladang
                </label>
                <input
                  type="text"
                  required
                  value={farmLocation}
                  onChange={(e) => setFarmLocation(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                Penerangan Ladang (Description)
              </label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
              />
            </div>
          </div>

          {/* branding urls */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-text-muted uppercase tracking-widest border-b border-border/40 pb-2 mb-2">
              3. Penjenamaan / Branding Images
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  URL Logo / Avatar Ladang
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  URL Gambar Banner Ladang
                </label>
                <input
                  type="url"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  className="block w-full px-3 py-2 border border-border rounded-lg bg-background text-text-primary text-xs focus:outline-hidden focus:border-secondary"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? t('common.loading') : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>

        {/* Referral Box & Help (Right Col) */}
        <div className="space-y-6">
          {/* Referral Code widget */}
          <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6 space-y-4">
            <div>
              <h3 className="text-xs font-black text-text-primary uppercase tracking-wider">
                Rangkaian Rujukan / Referral Program
              </h3>
              <p className="text-[10px] text-text-muted mt-1 leading-relaxed">
                Kongsi kod rujukan anda. Anda akan menerima **20% dari potongan platform (8%)** bagi setiap pesanan berjaya yang dibuat oleh rakan peladang/kedai yang anda rujuk!
              </p>
            </div>

            <div className="bg-background rounded-lg border border-border/40 p-4 flex items-center justify-between font-mono">
              <div>
                <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider block">Kod Rujukan Anda</span>
                <span className="text-sm font-black text-primary tracking-widest block mt-0.5">
                  {profile?.referral_code || 'FD-XXXXXX'}
                </span>
              </div>
              
              <button
                onClick={copyReferralCode}
                className="p-2.5 bg-white border border-border hover:bg-background text-text-secondary rounded-lg transition-all btn-press"
                title="Salin Kod"
              >
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
