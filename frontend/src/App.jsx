import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import RegisterFarmer from './pages/auth/RegisterFarmer';
import RegisterBuyer from './pages/auth/RegisterBuyer';

// Farmer Portal
import FarmerDashboard from './pages/farmer/Dashboard';
import FarmerProducts from './pages/farmer/Products';
import ProductForm from './pages/farmer/ProductForm';
import FarmerOrders from './pages/farmer/Orders';
import FarmerPayouts from './pages/farmer/Payouts';
import FarmerProfile from './pages/farmer/Profile';

// Buyer Portal
import BuyerDashboard from './pages/buyer/Dashboard';
import BuyerMarketplace from './pages/buyer/Marketplace';
import BuyerCart from './pages/buyer/Cart';
import BuyerOrders from './pages/buyer/Orders';
import BuyerSubscriptions from './pages/buyer/Subscriptions';

// Admin Portal
import AdminDashboard from './pages/admin/Dashboard';

import { useAuthStore } from './store/authStore';
import './i18n'; // Initializes translations

// Private Route Guard
function PrivateRoute({ children, allowedRoles }) {
  const { user, profile, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const initializeAuth = useAuthStore(state => state.initialize);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-background font-sans">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            {/* Public / Landing */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            
            {/* Onboardings */}
            <Route path="/register/farmer" element={<RegisterFarmer />} />
            <Route path="/register/buyer" element={<RegisterBuyer />} />

            {/* Farmer Private Routes */}
            <Route
              path="/farmer/dashboard"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <FarmerDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/products"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <FarmerProducts />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/products/new"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <ProductForm />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/products/edit/:id"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <ProductForm />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/orders"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <FarmerOrders />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/payouts"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <FarmerPayouts />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer/profile"
              element={
                <PrivateRoute allowedRoles={['farmer', 'admin']}>
                  <FarmerProfile />
                </PrivateRoute>
              }
            />

            {/* Buyer Private Routes */}
            <Route
              path="/buyer/dashboard"
              element={
                <PrivateRoute allowedRoles={['buyer', 'admin']}>
                  <BuyerDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyer/marketplace"
              element={
                <PrivateRoute allowedRoles={['buyer', 'admin']}>
                  <BuyerMarketplace />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyer/cart"
              element={
                <PrivateRoute allowedRoles={['buyer', 'admin']}>
                  <BuyerCart />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyer/orders"
              element={
                <PrivateRoute allowedRoles={['buyer', 'admin']}>
                  <BuyerOrders />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyer/subscriptions"
              element={
                <PrivateRoute allowedRoles={['buyer', 'admin']}>
                  <BuyerSubscriptions />
                </PrivateRoute>
              }
            />

            {/* Admin Private Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <PrivateRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </PrivateRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
