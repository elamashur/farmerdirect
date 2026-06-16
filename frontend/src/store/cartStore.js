import { create } from 'zustand';

export const useCartStore = create((set, get) => ({
  items: [], // [{ product, qty, subtotal }]
  farmerId: null, // Cart belongs to one farmer at a time
  farmerName: null,

  addToCart: (product, qty = 1) => {
    const { items, farmerId } = get();
    const orderQty = parseFloat(qty);

    // Enforce single-farmer checkout constraint
    if (farmerId && farmerId !== product.farmer_id) {
      return {
        success: false,
        error: 'different_farmer',
        message: 'Your cart contains items from another farmer. Please complete or clear that order first.'
      };
    }

    const existingIndex = items.findIndex(item => item.product.id === product.id);
    let updatedItems = [...items];

    if (existingIndex > -1) {
      const newQty = updatedItems[existingIndex].qty + orderQty;
      
      // Stock limit check
      if (newQty > parseFloat(product.available_qty)) {
        return {
          success: false,
          error: 'out_of_stock',
          message: `Cannot add more. Available stock: ${product.available_qty} ${product.unit}`
        };
      }

      updatedItems[existingIndex].qty = newQty;
      updatedItems[existingIndex].subtotal = Math.round(newQty * parseFloat(product.price_per_unit) * 100) / 100;
    } else {
      // Stock limit check
      if (orderQty > parseFloat(product.available_qty)) {
        return {
          success: false,
          error: 'out_of_stock',
          message: `Available stock: ${product.available_qty} ${product.unit}`
        };
      }

      // Min order check
      if (orderQty < parseFloat(product.min_order_qty)) {
        return {
          success: false,
          error: 'min_order',
          message: `Minimum order for this product is ${product.min_order_qty} ${product.unit}`
        };
      }

      updatedItems.push({
        product,
        qty: orderQty,
        subtotal: Math.round(orderQty * parseFloat(product.price_per_unit) * 100) / 100
      });
    }

    set({
      items: updatedItems,
      farmerId: product.farmer_id,
      farmerName: product.farmer_profiles?.farm_name || 'Peladang'
    });

    return { success: true };
  },

  updateQty: (productId, qty) => {
    const { items } = get();
    const orderQty = parseFloat(qty);
    const existingIndex = items.findIndex(item => item.product.id === productId);

    if (existingIndex === -1) return;

    let updatedItems = [...items];
    const product = updatedItems[existingIndex].product;

    if (orderQty <= 0) {
      // Remove item
      updatedItems.splice(existingIndex, 1);
    } else {
      // Validate bounds
      if (orderQty < parseFloat(product.min_order_qty)) {
        return {
          success: false,
          error: 'min_order',
          message: `Minimum order for this product is ${product.min_order_qty} ${product.unit}`
        };
      }

      if (orderQty > parseFloat(product.available_qty)) {
        return {
          success: false,
          error: 'out_of_stock',
          message: `Cannot exceed available stock: ${product.available_qty} ${product.unit}`
        };
      }

      updatedItems[existingIndex].qty = orderQty;
      updatedItems[existingIndex].subtotal = Math.round(orderQty * parseFloat(product.price_per_unit) * 100) / 100;
    }

    if (updatedItems.length === 0) {
      set({ items: [], farmerId: null, farmerName: null });
    } else {
      set({ items: updatedItems });
    }

    return { success: true };
  },

  removeFromCart: (productId) => {
    const { items } = get();
    const updatedItems = items.filter(item => item.product.id !== productId);

    if (updatedItems.length === 0) {
      set({ items: [], farmerId: null, farmerName: null });
    } else {
      set({ items: updatedItems });
    }
  },

  clearCart: () => {
    set({ items: [], farmerId: null, farmerName: null });
  },

  getCartTotal: () => {
    const { items } = get();
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    return Math.round(total * 100) / 100;
  }
}));
