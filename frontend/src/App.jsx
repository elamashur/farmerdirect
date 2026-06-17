import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/auth/Login'
import RegisterFarmer from './pages/auth/RegisterFarmer'
import RegisterBuyer from './pages/auth/RegisterBuyer'
import FarmerDashboard from './pages/farmer/Dashboard'
import FarmerProducts from './pages/farmer/Products'
import FarmerOrders from './pages/farmer/Orders'
import FarmerPayouts from './pages/farmer/Payouts'
import BuyerDashboard from './pages/buyer/Dashboard'
import BuyerMarketplace from './pages/buyer/Marketplace'
import BuyerCart from './pages/buyer/Cart'
import BuyerOrders from './pages/buyer/Orders'
import AdminDashboard from './pages/admin/Dashboard'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register/farmer" element={<RegisterFarmer />} />
        <Route path="/register/buyer" element={<RegisterBuyer />} />
        <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
        <Route path="/farmer/products" element={<FarmerProducts />} />
        <Route path="/farmer/orders" element={<FarmerOrders />} />
        <Route path="/farmer/payouts" element={<FarmerPayouts />} />
        <Route path="/buyer/dashboard" element={<BuyerDashboard />} />
        <Route path="/buyer/marketplace" element={<BuyerMarketplace />} />
        <Route path="/buyer/cart" element={<BuyerCart />} />
        <Route path="/buyer/orders" element={<BuyerOrders />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App