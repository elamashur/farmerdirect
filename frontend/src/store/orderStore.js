import { create } from 'zustand';
import supabase from '../lib/supabaseClient';

export const useOrderStore = create((set, get) => ({
  orders: [],
  currentOrder: null,
  loading: false,
  error: null,

  // Helper to get authorization headers
  getAuthHeaders: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return {};
    return {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json'
    };
  },

  placeOrder: async (orderPayload) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify(orderPayload)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to place order');

      set({ currentOrder: data.order, loading: false });
      return { success: true, order: data.order };
    } catch (err) {
      console.error('Error placing order:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  createBillplzBill: async (orderId) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch('/api/payments/create-bill', {
        method: 'POST',
        headers,
        body: JSON.stringify({ orderId })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to create payment bill');

      set({ loading: false });
      return { success: true, billUrl: data.billUrl };
    } catch (err) {
      console.error('Error creating Billplz payment:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  fetchOrderDetails: async (orderId) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch(`/api/orders/${orderId}`, { headers });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch order details');

      set({ currentOrder: data, loading: false });
      return data;
    } catch (err) {
      console.error('Error fetching order details:', err);
      set({ error: err.message, loading: false });
      return null;
    }
  },

  fetchBuyerOrders: async (buyerId) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch(`/api/orders/buyer/${buyerId}`, { headers });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch buyer orders');

      set({ orders: data, loading: false });
      return data;
    } catch (err) {
      console.error('Error fetching buyer orders:', err);
      set({ error: err.message, loading: false });
      return [];
    }
  },

  fetchFarmerOrders: async (farmerId) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch(`/api/orders/farmer/${farmerId}`, { headers });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch farmer orders');

      set({ orders: data, loading: false });
      return data;
    } catch (err) {
      console.error('Error fetching farmer orders:', err);
      set({ error: err.message, loading: false });
      return [];
    }
  },

  updateOrderStatus: async (orderId, status) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to update order status');

      // Update state
      const { orders, currentOrder } = get();
      const updatedOrders = orders.map(o => o.id === orderId ? { ...o, status } : o);
      const updatedCurrentOrder = currentOrder && currentOrder.id === orderId ? { ...currentOrder, status } : currentOrder;

      set({ 
        orders: updatedOrders, 
        currentOrder: updatedCurrentOrder,
        loading: false 
      });
      
      return { success: true };
    } catch (err) {
      console.error('Error updating status:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  subscribeOrder: async (orderId, frequency) => {
    set({ loading: true, error: null });
    try {
      const headers = await get().getAuthHeaders();
      const response = await fetch(`/api/orders/${orderId}/subscribe`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ frequency })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to subscribe order');

      // Update state
      const { orders, currentOrder } = get();
      const updatedOrders = orders.map(o => o.id === orderId ? { ...o, is_subscription: true, subscription_frequency: frequency } : o);
      const updatedCurrentOrder = currentOrder && currentOrder.id === orderId ? { ...currentOrder, is_subscription: true, subscription_frequency: frequency } : currentOrder;

      set({
        orders: updatedOrders,
        currentOrder: updatedCurrentOrder,
        loading: false
      });

      return { success: true };
    } catch (err) {
      console.error('Error subscribing order:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  // Setup Realtime Supabase updates on the orders table
  setupRealtimeOrders: (userId, role) => {
    console.log(`Setting up real-time orders channel for ${role}: ${userId}`);
    
    const channel = supabase
      .channel('orders-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: role === 'farmer' ? `farmer_id=eq.${userId}` : `buyer_id=eq.${userId}`
        },
        async (payload) => {
          console.log('Real-time order change detected:', payload);
          // Refresh lists
          if (role === 'farmer') {
            await get().fetchFarmerOrders(userId);
          } else {
            await get().fetchBuyerOrders(userId);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}));
