import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingCart, LogOut, Globe, User, LayoutDashboard, Store, Sprout } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';

export default function Navbar() {
  const { profile, logout } = useAuthStore();
  const { items } = useCartStore();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const currentLanguage = i18n.language;

  const toggleLanguage = () => {
    const nextLang = currentLanguage === 'ms' ? 'en' : 'ms';
    i18n.changeLanguage(nextLang);
    sessionStorage.setItem('farmdirect_language', nextLang);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const cartItemsCount = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <nav className="glass sticky top-0 z-50 w-full shadow-sm border-b border-border/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2">
              <Sprout className="h-7 w-7 text-secondary" />
              <span className="text-xl font-bold font-sans tracking-tight text-gradient">
                FarmDirect
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-widest text-secondary px-2 py-0.5 bg-primary/10 rounded-full">
                Malaysia
              </span>
            </Link>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/5 hover:bg-primary/10 text-primary transition-all border border-primary/10 btn-press"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="uppercase">{currentLanguage}</span>
            </button>

            {profile ? (
              <>
                {/* Role Specific Home Dashboard Link */}
                {profile.role === 'buyer' && (
                  <>
                    <Link
                      to="/buyer/marketplace"
                      className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary hover:text-primary rounded-md transition-colors"
                    >
                      <Store className="h-4 w-4" />
                      <span className="hidden md:inline">{t('common.marketplace')}</span>
                    </Link>

                    <Link
                      to="/buyer/dashboard"
                      className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary hover:text-primary rounded-md transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span className="hidden md:inline">{t('common.dashboard')}</span>
                    </Link>

                    {/* Cart Button */}
                    <Link
                      to="/buyer/cart"
                      className="relative p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-full transition-all"
                    >
                      <ShoppingCart className="h-5.5 w-5.5" />
                      {cartItemsCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white shadow-sm animate-pulse-soft">
                          {cartItemsCount}
                        </span>
                      )}
                    </Link>
                  </>
                )}

                {profile.role === 'farmer' && (
                  <Link
                    to="/farmer/dashboard"
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary hover:text-primary rounded-md transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span className="hidden md:inline">{t('common.dashboard')}</span>
                  </Link>
                )}

                {profile.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary hover:text-primary rounded-md transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Admin</span>
                  </Link>
                )}

                {/* Profile Link */}
                <Link
                  to={profile.role === 'farmer' ? '/farmer/profile' : '/buyer/dashboard'}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-primary/5 text-text-secondary transition-all"
                >
                  {profile.farmer_profile?.avatar_url ? (
                    <img
                      src={profile.farmer_profile.avatar_url}
                      alt="avatar"
                      className="h-7 w-7 rounded-full object-cover border border-secondary"
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <span className="hidden lg:inline text-xs font-semibold text-text-primary">
                    {profile.business_name || profile.full_name}
                  </span>
                </Link>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="p-2 text-text-muted hover:text-error hover:bg-error/5 rounded-full transition-all btn-press"
                  title={t('common.logout')}
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-text-secondary hover:text-primary px-3 py-2"
                >
                  Log In
                </Link>
                <Link
                  to="/register/buyer"
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-light rounded-lg shadow-sm transition-all btn-press"
                >
                  Register Store
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
