import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Calendar, User, FileText, CheckCircle, Truck, Phone, MessageSquare, Clipboard } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import OrderStatusTracker from '../../components/OrderStatusTracker';

export default function FarmerOrders() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { orders, loading, fetchFarmerOrders, updateOrderStatus, setupRealtimeOrders } = useOrderStore();
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (user) {
      fetchFarmerOrders(user.id);
      
      // Setup realtime listener
      const cleanup = setupRealtimeOrders(user.id, 'farmer');
      return cleanup;
    }
  }, [user]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    const res = await updateOrderStatus(orderId, newStatus);
    if (res.success) {
      // If the currently viewed order was updated, sync its view state
      if (selectedOrder && selectedOrder.id === orderId) {
        // Fetch fresh copy
        const headers = await useOrderStore.getState().getAuthHeaders();
        const response = await fetch(`/api/orders/${orderId}`, { headers });
        const updatedDetail = await response.json();
        setSelectedOrder(updatedDetail);
      }
    } else {
      alert('Gagal mengemas kini status / Failed to update status');
    }
    setUpdatingId(null);
  };

  const handleViewDetails = async (order) => {
    try {
      const headers = await useOrderStore.getState().getAuthHeaders();
      const response = await fetch(`/api/orders/${order.id}`, { headers });
      const orderDetails = await response.json();
      setSelectedOrder(orderDetails);
    } catch (err) {
      console.error('Error fetching order details:', err);
      setSelectedOrder(order); // fallback
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
          Pesanan Masuk / Incoming Orders
        </h2>
        <p className="text-xs text-text-secondary">Urus dan sahkan pesanan yang dihantar oleh kedai runcit rakan kongsi.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Orders List (Left Col) */}
        <div className="lg:col-span-2 space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg border border-border/30 p-12 text-center">
              <Clipboard className="h-10 w-10 text-primary/10 mx-auto mb-2" />
              <p className="text-xs font-semibold text-text-muted">Tiada pesanan masuk lagi / No incoming orders yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map(order => {
                const isSelected = selectedOrder && selectedOrder.id === order.id;
                
                return (
                  <div
                    key={order.id}
                    className={`bg-white rounded-lg border transition-all p-5 flex flex-col sm:flex-row justify-between gap-4 cursor-pointer hover:border-secondary/60 ${
                      isSelected ? 'border-primary ring-2 ring-primary/15' : 'border-border/40 shadow-xs'
                    }`}
                    onClick={() => handleViewDetails(order)}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-text-primary bg-background px-2.5 py-0.5 rounded-sm">
                          ID: {order.id.substring(0, 8).toUpperCase()}
                        </span>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full status-${order.status} uppercase tracking-wider`}>
                          {order.status}
                        </span>
                      </div>

                      <div className="text-xs space-y-1 text-text-secondary">
                        <p className="font-semibold text-text-primary flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-text-muted" />
                          <span>{order.buyer_profile?.business_name || order.buyer_profile?.full_name}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-text-muted" />
                          <span>Tarikh Hantar: {order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ms-MY') : 'N/A'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between items-end gap-2 text-right shrink-0">
                      <div>
                        <p className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Jumlah Pembayaran</p>
                        <p className="text-base font-extrabold text-primary">RM {parseFloat(order.total_amount).toFixed(2)}</p>
                        <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-sm ${order.payment_status === 'paid' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                          {order.payment_status === 'paid' ? 'DIBAAYAR / PAID' : 'PENDING FPX'}
                        </span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(order);
                        }}
                        className="text-xs font-bold text-secondary hover:text-primary flex items-center gap-0.5"
                      >
                        <span>Lihat Butiran</span>
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Order Details View (Right Col) */}
        <div className="lg:col-span-1">
          {selectedOrder ? (
            <div className="bg-white rounded-lg shadow-md border border-border/30 overflow-hidden sticky top-24 animate-scale-in">
              <div className="bg-primary px-6 py-4 flex items-center justify-between text-white">
                <span className="font-bold text-xs uppercase tracking-wider">Butiran Pesanan / Order Detail</span>
                <span className="font-mono text-xs font-semibold">#{selectedOrder.id.substring(0, 8).toUpperCase()}</span>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Status Actions */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Status & Tindakan</h4>
                  
                  {/* Tracker Widget */}
                  <OrderStatusTracker order={selectedOrder} role="farmer" />

                  {/* Actions buttons */}
                  {selectedOrder.status === 'pending' && selectedOrder.payment_status === 'paid' && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, 'confirmed')}
                      disabled={updatingId === selectedOrder.id}
                      className="w-full py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>{t('farmer.confirmOrder')}</span>
                    </button>
                  )}

                  {selectedOrder.status === 'confirmed' && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, 'dispatched')}
                      disabled={updatingId === selectedOrder.id}
                      className="w-full py-2.5 bg-secondary hover:bg-secondary-light text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press flex items-center justify-center gap-1.5"
                    >
                      <Truck className="h-4 w-4" />
                      <span>{t('farmer.dispatchOrder')}</span>
                    </button>
                  )}

                  {selectedOrder.status === 'pending' && selectedOrder.payment_status !== 'paid' && (
                    <div className="bg-warning/5 border border-warning/20 rounded-lg p-3 text-center">
                      <p className="text-[10px] font-bold text-warning-dark uppercase tracking-wider">Menunggu Pembayaran FPX</p>
                      <p className="text-[9px] text-text-muted mt-0.5">Sila sahkan pesanan selepas pembeli menyelesaikan pembayaran FPX.</p>
                    </div>
                  )}
                </div>

                {/* Buyer Details */}
                <div className="space-y-2 border-t border-border/40 pt-4">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Maklumat Pembeli</h4>
                  <div className="text-xs text-text-secondary space-y-1">
                    <p className="font-bold text-text-primary">{selectedOrder.buyer_profile?.business_name}</p>
                    <p className="text-text-muted">Penerima: {selectedOrder.buyer_profile?.full_name}</p>
                    <p className="flex items-center gap-1 text-[11px]">
                      <Phone className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      <span>{selectedOrder.buyer_profile?.phone}</span>
                    </p>
                    <p className="mt-1 leading-relaxed bg-background/50 p-2 rounded-md border border-border/30">
                      Alamat: {selectedOrder.delivery_address}
                    </p>
                  </div>
                </div>

                {/* Itemized Produce List */}
                <div className="space-y-3 border-t border-border/40 pt-4">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Senarai Hasil Tani</h4>
                  <div className="space-y-2 divide-y divide-border/20">
                    {selectedOrder.order_items?.map(item => (
                      <div key={item.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs gap-3">
                        <div>
                          <p className="font-bold text-text-primary">{item.products?.name_ms || item.products?.name_en}</p>
                          <span className="text-[10px] text-text-muted">
                            {item.qty} {item.products?.unit || 'kg'} x RM {parseFloat(item.unit_price).toFixed(2)}
                          </span>
                        </div>
                        <span className="font-bold text-text-primary shrink-0">RM {parseFloat(item.subtotal).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-border/40 text-xs">
                    <span className="font-bold text-text-primary">Jumlah Kasar (Gross)</span>
                    <span className="font-black text-primary text-sm">RM {parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-error">
                    <span>Yuran Platform (8%)</span>
                    <span className="font-bold">- RM {parseFloat(selectedOrder.commission_amount || 0).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-success bg-success/5 p-2 rounded-md border border-success/15">
                    <span className="font-bold">Bayaran Bersih (Net)</span>
                    <span className="font-black text-sm">RM {parseFloat(selectedOrder.farmer_payout || 0).toFixed(2)}</span>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="border-t border-border/40 pt-4 text-xs">
                    <span className="font-bold text-text-primary block">Nota Pembeli:</span>
                    <p className="text-text-muted mt-1 bg-background/50 p-2 rounded-md border border-border/30 italic">
                      "{selectedOrder.notes}"
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex flex-col items-center justify-center border border-dashed border-border/60 rounded-lg p-12 text-center text-text-muted h-96 bg-white/40">
              <FileText className="h-10 w-10 text-primary/10 mb-2" />
              <p className="text-xs">Sila pilih pesanan dari senarai di sebelah untuk melihat butiran lengkap.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
