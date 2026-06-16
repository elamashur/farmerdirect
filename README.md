# FarmDirect Malaysia — Farmer to Grocery B2B Marketplace

FarmDirect Malaysia is a premium, mobile-first B2B marketplace platform connecting local farmers (specifically in Cameron Highlands, Pahang, Perlis, and Perak) directly to grocery store owners, supermarkets, and restaurants. It enables direct checkout payments via Billplz FPX online banking and provides real-time notifications via the WhatsApp Business API.

---

## Technical Stack
- **Frontend:** React + Vite (PWA, mobile-first design system)
- **Backend:** Node.js + Express (REST API)
- **Database:** Supabase (PostgreSQL + Auth + Storage + Realtime listeners)
- **Payments:** Billplz API (Malaysian FPX / online banking)
- **Messaging:** WhatsApp Business Cloud API (Bahasa Malaysia notification triggers)
- **Styling:** Tailwind CSS (Custom color theme, smooth transitions, glassmorphism UI)
- **State Management:** Zustand (Session authorization, cart management, orders caching)
- **Language Localization:** i18next (Bahasa Malaysia + English language toggle)

---

## Project Structure
```text
farmdirect-malaysia/
├── frontend/             → React + Vite PWA Client
│   ├── src/
│   │   ├── components/   → Shared layout widgets (Navbar, Tracker, Breakdowns)
│   │   ├── pages/        → Onboarding & Dashboards (Farmer, Buyer, Admin)
│   │   ├── store/        → Zustand state containers (Auth, Cart, Orders)
│   │   ├── lib/          → SupabaseClient initializer
│   │   ├── i18n/         → en.json + ms.json translation dictionaries
│   │   ├── index.css     → Custom Tailwind v4 premium tokens & animation theme
│   │   ├── App.jsx       → Page routes and role gate guards
│   │   └── main.jsx      → React DOM mounting
│   └── vite.config.js    → Dev server configs & backend api proxies
├── backend/              → Express REST API Server
│   ├── middleware/       → Supabase Auth verify & commission deduction logs
│   ├── routes/           → Route handlers (Farmers, Products, Orders, Payments, Notifs)
│   ├── services/         → Core modules (Billplz FPX, WhatsApp cloud API, PDF Invoices)
│   ├── package.json      → Express modules configuration
│   └── index.js          → Server entry point
└── supabase/
    └── schema.sql        → PostgreSQL tables, triggers, indexes & RLS policies
```

---

## Setup & Installations

### 1. Database Setup (Supabase)
1. Create a new project in the [Supabase Dashboard](https://supabase.com).
2. Open the **SQL Editor** in Supabase and paste the contents of `supabase/schema.sql`. Run the query to create all tables, indexes, triggers, custom enums, and row-level security (RLS) policies.
3. In the Supabase dashboard, navigate to **Storage**, and create a new bucket named `product-images`. Ensure the bucket is set to **Public** read access.
4. Navigate to **Table Editor** -> `orders` & `products` -> **Realtime** -> Enable Realtime on both tables.

### 2. Environment Variables Configuration
Create a `.env` file in the `backend/` directory based on `backend/.env.example`:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-secret-service-role-key-for-admin-operations

# Billplz FPX Gateway Credentials
BILLPLZ_API_KEY=your-billplz-api-key
BILLPLZ_COLLECTION_ID=your-billplz-fpx-collection-id
BILLPLZ_X_SIGNATURE=your-signature-key-for-webhook-callbacks

# WhatsApp Messaging Credentials
WHATSAPP_API_KEY=your-meta-cloud-whatsapp-token
WHATSAPP_PHONE_NUMBER_ID=your-whatsapp-phone-id

# Backend Server Settings
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

For the `frontend/` directory, create a `.env` file containing:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 3. Backend Execution
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server (runs with watch mode on Node 18+):
   ```bash
   npm run dev
   ```

### 4. Frontend Execution
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies (using legacy-peer-deps to ignore React 19 / Lucide dependency mismatch):
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the portal at `http://localhost:5173`.

---

## Core Features & Workflows

### 8% Platform Commission & Referral Model
- Platform automatically takes a flat **8% commission** on successful payments, leaving **92%** as the net payout to the farmer.
- If a buyer registered using a **referral code**, **20% of the platform's commission** (1.6% of the total order value) is awarded to the referrer (another farmer or buyer) and logged under the `referrals` table.

### Payments Callback Flow
1. Buyer sets cart items and proceeds to checkout: calls `/api/payments/create-bill`.
2. Backend generates a Billplz bill URL and returns it to the client.
3. Buyer is redirected to the Billplz FPX portal to pay via Malaysian online banking (sandbox handles mock banking).
4. Upon payment success, Billplz sends a POST webhook callback to `/api/payments/callback`.
5. The callback signature is verified using HMAC SHA256 (keys are sorted case-insensitive and joined by `|` pipes).
6. Backend processes payouts, logs the transaction, updates order status, and fires a WhatsApp notification to the farmer.

### Bilingual Translation Toggle
Supported natively on all dashboards (BM + EN toggle). Click the Globe icon in the navigation bar to switch language contexts on-the-fly.
