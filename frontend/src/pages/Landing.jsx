import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sprout, ShoppingBag, Users, CheckCircle, ShieldCheck, ArrowRight, Star } from 'lucide-react';
import supabase from '../lib/supabaseClient';

export default function Landing() {
  const { t, i18n } = useTranslation();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [featuredFarmers, setFeaturedFarmers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch featured products (limit 4)
        const { data: prods } = await supabase
          .from('products')
          .select(`
            *,
            farmer_profiles (
              farm_name,
              profiles (
                state,
                verified
              )
            )
          `)
          .eq('is_available', true)
          .limit(4);

        if (prods) setFeaturedProducts(prods);

        // Fetch featured farmers (limit 3)
        const { data: farms } = await supabase
          .from('farmer_profiles')
          .select(`
            *,
            profiles (
              state,
              verified
            )
          `)
          .limit(3);

        if (farms) setFeaturedFarmers(farms);
      } catch (err) {
        console.error('Error fetching landing data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const currentLanguage = i18n.language;

  // Mock data fallbacks if DB is empty
  const mockProducts = [
    {
      id: 'p1',
      name_en: 'Organic Cameron Highlands Spinach',
      name_ms: 'Bayam Organik Cameron Highlands',
      price_per_unit: 4.50,
      unit: 'kg',
      category: 'vegetables',
      min_order_qty: 5,
      available_qty: 120,
      image_urls: ['https://images.unsplash.com/photo-1576045057995-568f588f82fb?q=80&w=300'],
      farmer_profiles: { farm_name: 'Cameron Greens', profiles: { state: 'Pahang', verified: true } }
    },
    {
      id: 'p2',
      name_en: 'Premium Fresh Kampung Eggs',
      name_ms: 'Telur Ayam Kampung Premium',
      price_per_unit: 14.80,
      unit: 'tray',
      category: 'eggs',
      min_order_qty: 2,
      available_qty: 50,
      image_urls: ['https://images.unsplash.com/photo-1506976785307-8732e854ad03?q=80&w=300'],
      farmer_profiles: { farm_name: 'Sentosa Poultry', profiles: { state: 'Selangor', verified: true } }
    },
    {
      id: 'p3',
      name_en: 'Sweet Harumanis Mangoes',
      name_ms: 'Mangga Harumanis Manis',
      price_per_unit: 18.00,
      unit: 'kg',
      category: 'fruits',
      min_order_qty: 10,
      available_qty: 80,
      image_urls: ['https://images.unsplash.com/photo-1553279768-865429fa0078?q=80&w=300'],
      farmer_profiles: { farm_name: 'Perlis Gold Orchard', profiles: { state: 'Perlis', verified: false } }
    }
  ];

  const mockFarmers = [
    {
      id: 'f1',
      farm_name: 'Cameron Highlands Organics',
      farm_location: 'Cameron Highlands, Pahang',
      farm_type: 'vegetables',
      description: 'Pioneers in high-altitude soil-less organic vegetable cultivation since 2012.',
      rating: 4.9,
      avatar_url: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?q=80&w=100',
      profiles: { state: 'Pahang', verified: true }
    },
    {
      id: 'f2',
      farm_name: 'Perak Poultry & Egg Farm',
      farm_location: 'Sitiawan, Perak',
      farm_type: 'eggs_poultry',
      description: 'Free-range antibiotic-free kampung chicken and organic egg farm.',
      rating: 4.8,
      avatar_url: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?q=80&w=100',
      profiles: { state: 'Perak', verified: true }
    }
  ];

  const displayedProducts = featuredProducts.length > 0 ? featuredProducts : mockProducts;
  const displayedFarmers = featuredFarmers.length > 0 ? featuredFarmers : mockFarmers;

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      {/* Hero Header Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-dark to-primary text-white py-20 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center">
        <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />

        <div className="max-w-4xl mx-auto relative z-10 space-y-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full border border-white/20 backdrop-blur-xs text-xs font-semibold text-accent shadow-sm animate-pulse-soft">
            <ShieldCheck className="h-4 w-4" />
            <span>100% Direct FPX Checkout & WhatsApp Updates</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black font-sans tracking-tight leading-none">
            {t('landing.heroTitle')}
          </h1>

          <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto font-medium">
            {t('landing.heroSubtitle')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <RouterLink
              to="/register/buyer"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-bold text-white bg-accent hover:bg-accent-light rounded-lg shadow-md transition-all hover:scale-105 btn-press"
            >
              <span>{t('landing.ctaBuyer')}</span>
              <ArrowRight className="h-4 w-4 ml-2" />
            </RouterLink>

            <RouterLink
              to="/register/farmer"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-bold text-white bg-transparent hover:bg-white/10 rounded-lg border border-white/40 shadow-sm transition-all btn-press"
            >
              <span>{t('landing.ctaFarmer')}</span>
            </RouterLink>
          </div>

          <div className="flex justify-center gap-6 pt-6 text-xs text-white/60">
            <RouterLink to="/login" className="hover:text-white underline font-semibold transition-colors">
              {t('landing.buyerLogin')}
            </RouterLink>
            <span>•</span>
            <RouterLink to="/login" className="hover:text-white underline font-semibold transition-colors">
              {t('landing.farmerLogin')}
            </RouterLink>
          </div>
        </div>
      </section>

      {/* Impact Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -translate-y-8 relative z-20">
        <div className="bg-white rounded-lg shadow-lg border border-border/20 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border/40 p-2 stagger-children">
          <div className="p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-2">
              <Sprout className="h-5 w-5" />
            </div>
            <p className="text-3xl font-extrabold text-primary">500+</p>
            <p className="text-xs font-bold text-text-muted mt-1 uppercase tracking-wider">{t('landing.impactFarmers')}</p>
          </div>

          <div className="p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/10 text-secondary mx-auto mb-2">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <p className="text-3xl font-extrabold text-secondary">2,400+</p>
            <p className="text-xs font-bold text-text-muted mt-1 uppercase tracking-wider">{t('landing.impactStores')}</p>
          </div>

          <div className="p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent-dark mx-auto mb-2">
              <Users className="h-5 w-5" />
            </div>
            <p className="text-3xl font-extrabold text-accent-dark">8% ONLY</p>
            <p className="text-xs font-bold text-text-muted mt-1 uppercase tracking-wider">{t('landing.impactCommission')}</p>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
            {t('landing.featuredProducts')}
          </h2>
          <RouterLink
            to="/login"
            className="text-xs sm:text-sm font-bold text-secondary hover:text-primary flex items-center gap-1 transition-colors"
          >
            <span>Browse All Marketplace</span>
            <ArrowRight className="h-4 w-4" />
          </RouterLink>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedProducts.map(prod => (
            <div key={prod.id} className="relative group">
              <div className="bg-white rounded-lg shadow-sm border border-border/30 overflow-hidden card-hover flex flex-col h-full">
                <div className="aspect-video w-full bg-background relative overflow-hidden flex items-center justify-center">
                  <img
                    src={prod.image_urls[0]}
                    alt={currentLanguage === 'ms' ? prod.name_ms : prod.name_en}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                  />
                  {prod.is_daily_essential && (
                    <span className="absolute top-2 left-2 bg-accent text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {t('marketplace.dailyEssential')}
                    </span>
                  )}
                </div>
                <div className="p-4 flex-grow flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-widest">
                      {prod.farmer_profiles?.farm_name} • {prod.farmer_profiles?.profiles?.state}
                    </span>
                    <h3 className="font-bold text-text-primary text-sm line-clamp-2 mt-1 mb-2">
                      {currentLanguage === 'ms' ? prod.name_ms : prod.name_en}
                    </h3>
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-lg font-black text-primary">RM {prod.price_per_unit.toFixed(2)}</span>
                    <span className="text-xs text-text-muted">/ {prod.unit}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Farmers */}
      <section className="bg-primary/5 py-12 px-4 sm:px-6 lg:px-8 w-full mt-12">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight text-center mb-8">
            {t('landing.featuredFarmers')}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayedFarmers.map(farmer => (
              <div key={farmer.id} className="bg-white rounded-lg shadow-sm border border-border/30 p-6 flex flex-col justify-between card-hover">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {farmer.avatar_url ? (
                      <img
                        src={farmer.avatar_url}
                        alt={farmer.farm_name}
                        className="h-12 w-12 rounded-full object-cover border-2 border-secondary"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary border-2 border-secondary">
                        <Sprout className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-text-primary text-base flex items-center gap-1">
                        <span>{farmer.farm_name}</span>
                        {farmer.profiles?.verified && (
                          <CheckCircle className="h-4 w-4 text-primary fill-primary/10 shrink-0" />
                        )}
                      </h3>
                      <p className="text-xs text-text-secondary">{farmer.farm_location || farmer.profiles?.state}</p>
                    </div>
                  </div>

                  <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">
                    {farmer.description || 'Tiada deskripsi didaftarkan.'}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/40">
                  <div className="flex items-center gap-0.5 text-accent-dark">
                    <Star className="h-4 w-4 fill-accent text-accent" />
                    <span className="text-xs font-bold">{parseFloat(farmer.rating).toFixed(1)}</span>
                  </div>
                  <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                    {farmer.total_orders || 0} Pesanan Selesai
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary-dark text-white/60 text-xs py-8 mt-auto border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-secondary" />
            <span className="font-bold text-white tracking-wide">FarmDirect Malaysia</span>
          </div>
          <p>© 2026 FarmDirect Malaysia B2B. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
