-- ═══════════════════════════════════════════════════════════════
-- FarmDirect Malaysia — Full Supabase Schema
-- B2B Marketplace: Farmer → Grocery Store
-- ═══════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ───────────────────────────────────────────────────────────────
-- CUSTOM TYPES (ENUMS)
-- ───────────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('farmer', 'buyer', 'admin');
CREATE TYPE farm_type AS ENUM ('vegetables', 'eggs_poultry', 'fruits', 'herbs', 'mixed');
CREATE TYPE product_category AS ENUM ('vegetables', 'eggs', 'fruits', 'herbs', 'poultry', 'other');
CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'dispatched', 'delivered', 'cancelled');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded');
CREATE TYPE subscription_frequency AS ENUM ('daily', 'weekly');
CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'failed');

-- ───────────────────────────────────────────────────────────────
-- TABLE: profiles
-- ───────────────────────────────────────────────────────────────
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'buyer',
  full_name TEXT NOT NULL,
  phone TEXT,
  business_name TEXT,
  state TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  referral_code TEXT UNIQUE,
  referred_by TEXT REFERENCES profiles(referral_code),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: farmer_profiles
-- ───────────────────────────────────────────────────────────────
CREATE TABLE farmer_profiles (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  farm_name TEXT NOT NULL,
  farm_location TEXT,
  farm_type farm_type NOT NULL DEFAULT 'mixed',
  description TEXT,
  avatar_url TEXT,
  banner_url TEXT,
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  total_orders INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: products
-- ───────────────────────────────────────────────────────────────
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id UUID NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
  name_en TEXT NOT NULL,
  name_ms TEXT NOT NULL,
  category product_category NOT NULL DEFAULT 'other',
  price_per_unit NUMERIC(10,2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  min_order_qty NUMERIC(10,2) NOT NULL DEFAULT 1,
  available_qty NUMERIC(10,2) NOT NULL DEFAULT 0,
  harvest_date DATE,
  image_urls TEXT[] DEFAULT '{}',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_daily_essential BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: orders
-- ───────────────────────────────────────────────────────────────
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_id UUID NOT NULL REFERENCES profiles(id),
  farmer_id UUID NOT NULL REFERENCES farmer_profiles(id),
  status order_status NOT NULL DEFAULT 'pending',
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  commission_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  farmer_payout NUMERIC(10,2) NOT NULL DEFAULT 0,
  delivery_address TEXT,
  delivery_date DATE,
  notes TEXT,
  is_subscription BOOLEAN NOT NULL DEFAULT FALSE,
  subscription_frequency subscription_frequency,
  payment_status payment_status NOT NULL DEFAULT 'pending',
  billplz_bill_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: order_items
-- ───────────────────────────────────────────────────────────────
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  qty NUMERIC(10,2) NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: transactions
-- ───────────────────────────────────────────────────────────────
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id),
  amount NUMERIC(10,2) NOT NULL,
  commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  farmer_payout NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT DEFAULT 'fpx',
  billplz_transaction_id TEXT,
  status transaction_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ───────────────────────────────────────────────────────────────
-- TABLE: referrals
-- ───────────────────────────────────────────────────────────────
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID NOT NULL REFERENCES profiles(id),
  referred_id UUID NOT NULL REFERENCES profiles(id),
  commission_earned NUMERIC(10,2) NOT NULL DEFAULT 0,
  order_id UUID REFERENCES orders(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ───────────────────────────────────────────────────────────────
-- INDEXES
-- ───────────────────────────────────────────────────────────────
CREATE INDEX idx_products_farmer ON products(farmer_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_available ON products(is_available);
CREATE INDEX idx_products_daily_essential ON products(is_daily_essential);
CREATE INDEX idx_orders_buyer ON orders(buyer_id);
CREATE INDEX idx_orders_farmer ON orders(farmer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_transactions_order ON transactions(order_id);
CREATE INDEX idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_referral_code ON profiles(referral_code);

-- ───────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY — Enable on all tables
-- ───────────────────────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- ───────────────────────────────────────────────────────────────
-- HELPER FUNCTION: Check user role
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: profiles
-- ───────────────────────────────────────────────────────────────
-- Everyone can read profiles (needed for display names, farmer info)
CREATE POLICY "profiles_select_all" ON profiles
  FOR SELECT USING (TRUE);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Users can insert their own profile on signup
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Admins can update any profile (e.g. verification)
CREATE POLICY "profiles_admin_update" ON profiles
  FOR UPDATE USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: farmer_profiles
-- ───────────────────────────────────────────────────────────────
-- Everyone can read farmer profiles (marketplace browsing)
CREATE POLICY "farmer_profiles_select_all" ON farmer_profiles
  FOR SELECT USING (TRUE);

-- Farmers can insert their own farmer profile
CREATE POLICY "farmer_profiles_insert_own" ON farmer_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Farmers can update their own farmer profile
CREATE POLICY "farmer_profiles_update_own" ON farmer_profiles
  FOR UPDATE USING (auth.uid() = id);

-- Admins can update any farmer profile
CREATE POLICY "farmer_profiles_admin_update" ON farmer_profiles
  FOR UPDATE USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: products
-- ───────────────────────────────────────────────────────────────
-- Everyone can read available products
CREATE POLICY "products_select_all" ON products
  FOR SELECT USING (TRUE);

-- Farmers can insert their own products
CREATE POLICY "products_insert_own" ON products
  FOR INSERT WITH CHECK (auth.uid() = farmer_id);

-- Farmers can update their own products
CREATE POLICY "products_update_own" ON products
  FOR UPDATE USING (auth.uid() = farmer_id);

-- Farmers can delete their own products
CREATE POLICY "products_delete_own" ON products
  FOR DELETE USING (auth.uid() = farmer_id);

-- Admins can manage all products
CREATE POLICY "products_admin_all" ON products
  FOR ALL USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: orders
-- ───────────────────────────────────────────────────────────────
-- Buyers can read their own orders
CREATE POLICY "orders_select_buyer" ON orders
  FOR SELECT USING (auth.uid() = buyer_id);

-- Farmers can read orders assigned to them
CREATE POLICY "orders_select_farmer" ON orders
  FOR SELECT USING (auth.uid() = farmer_id);

-- Admins can read all orders
CREATE POLICY "orders_select_admin" ON orders
  FOR SELECT USING (is_admin());

-- Buyers can insert orders
CREATE POLICY "orders_insert_buyer" ON orders
  FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Farmers can update status on their orders
CREATE POLICY "orders_update_farmer" ON orders
  FOR UPDATE USING (auth.uid() = farmer_id);

-- Admins can update any order
CREATE POLICY "orders_update_admin" ON orders
  FOR UPDATE USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: order_items
-- ───────────────────────────────────────────────────────────────
-- Users can see order items for orders they own
CREATE POLICY "order_items_select_buyer" ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.buyer_id = auth.uid())
  );

CREATE POLICY "order_items_select_farmer" ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.farmer_id = auth.uid())
  );

CREATE POLICY "order_items_select_admin" ON order_items
  FOR SELECT USING (is_admin());

-- Buyers can insert order items (when creating an order)
CREATE POLICY "order_items_insert_buyer" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.buyer_id = auth.uid())
  );

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: transactions
-- ───────────────────────────────────────────────────────────────
-- Only the farmer/buyer involved + admin can read transactions
CREATE POLICY "transactions_select_farmer" ON transactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = transactions.order_id AND orders.farmer_id = auth.uid())
  );

CREATE POLICY "transactions_select_buyer" ON transactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = transactions.order_id AND orders.buyer_id = auth.uid())
  );

CREATE POLICY "transactions_select_admin" ON transactions
  FOR SELECT USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- RLS POLICIES: referrals
-- ───────────────────────────────────────────────────────────────
-- Users can read their own referrals
CREATE POLICY "referrals_select_own" ON referrals
  FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

-- Admins can read all referrals
CREATE POLICY "referrals_select_admin" ON referrals
  FOR SELECT USING (is_admin());

-- ───────────────────────────────────────────────────────────────
-- TRIGGER: Auto-generate referral code on profile creation
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.referral_code IS NULL THEN
    NEW.referral_code := 'FD-' || UPPER(SUBSTRING(MD5(NEW.id::TEXT || NOW()::TEXT) FROM 1 FOR 8));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_generate_referral_code
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION generate_referral_code();

-- ───────────────────────────────────────────────────────────────
-- TRIGGER: Auto-calculate order commission on update
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION calculate_commission()
RETURNS TRIGGER AS $$
BEGIN
  NEW.commission_amount := ROUND(NEW.total_amount * 0.08, 2);
  NEW.farmer_payout := ROUND(NEW.total_amount - NEW.commission_amount, 2);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_calculate_commission
  BEFORE INSERT OR UPDATE OF total_amount ON orders
  FOR EACH ROW
  EXECUTE FUNCTION calculate_commission();

-- ───────────────────────────────────────────────────────────────
-- TRIGGER: Increment farmer total_orders on delivery
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION increment_farmer_orders()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
    UPDATE farmer_profiles
    SET total_orders = total_orders + 1
    WHERE id = NEW.farmer_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_increment_farmer_orders
  AFTER UPDATE OF status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION increment_farmer_orders();

-- ───────────────────────────────────────────────────────────────
-- STORAGE: Create product-images bucket
-- ───────────────────────────────────────────────────────────────
-- NOTE: Run this via Supabase Dashboard or API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true);

-- ───────────────────────────────────────────────────────────────
-- REALTIME: Enable on orders and products tables
-- ───────────────────────────────────────────────────────────────
-- NOTE: Enable Realtime via Supabase Dashboard for: orders, products
