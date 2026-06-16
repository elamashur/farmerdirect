import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, CreditCard, ChevronRight, FileText, CheckCircle, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import supabase from '../../lib/supabaseClient';
import OrderStatusTracker from '../../components/OrderStatusTracker';

export default function BuyerOrders() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { orders, fetchBuyerOrders, createBillplzBill, fetchOrderDetails, setupRealtimeOrders, loading } = useOrderStore();
  
  const [searchParams] = useSearchParams();
  const orderIdParam = searchParams.get('order_id');

  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      fetchBuyerOrders(user.id);

      // Setup postgres realtime listener
      const cleanup = setupRealtimeOrders(user.id, 'buyer');
      return cleanup;
    }
  }, [user]);

  // Load single order if checkout mode
  useEffect(() => {
    if (orderIdParam) {
      async function loadCheckoutDetail() {
        const orderDetail = await fetchOrderDetails(orderIdParam);
        if (orderDetail) {
          if (orderDetail.payment_status === 'paid') {
            setSelectedOrder(orderDetail);
          } else {
            setCheckoutOrder(orderDetail);
          }
        }
      }
      loadCheckoutDetail();
    }
  }, [orderIdParam]);

  const handlePayFPX = async () => {
    if (!checkoutOrder) return;
    setPaying(true);

    const res = await createBillplzBill(checkoutOrder.id);
    if (res.success && res.billUrl) {
      // Redirect buyer directly to Billplz FPX portal
      window.location.href = res.billUrl;
    } else {
      alert('Gagal menghasilkan bil pembayaran / Failed to generate payment bill: ' + res.error);
      setPaying(false);
    }
  };

  const handleViewOrderHistoryDetail = async (order) => {
    const detail = await fetchOrderDetails(order.id);
    if (detail) setSelectedOrder(detail);
  };

  if (loading && orders.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  // CHECKOUT PAYMENT REDIRECT MODE
  if (checkoutOrder && checkoutOrder.payment_status !== 'paid') {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 space-y-6 animate-scale-in">
        <div className="bg-white rounded-lg border border-border/30 overflow-hidden shadow-md p-6 space-y-6">
          <div className="text-center pb-4 border-b border-border/40">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-accent mx-auto mb-3">
              <CreditCard className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-black text-text-primary uppercase tracking-tight">
              {t('checkout.summary')}
            </h2>
            <p className="text-xs text-text-secondary">Sila selesaikan pembayaran FPX online banking Malaysia.</p>
          </div>

          {/* Details */}
          <div className="space-y-4 text-xs text-text-secondary">
            <div className="flex justify-between items-center">
              <span>Order ID:</span>
              <span className="font-mono font-bold text-text-primary uppercase">{checkoutOrder.id.substring(0, 8)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Tarikh Penghantaran:</span>
              <span className="font-bold text-text-primary">{checkoutOrder.delivery_date}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Alamat Penghantaran:</span>
              <span className="font-bold text-text-primary text-right max-w-xs">{checkoutOrder.delivery_address}</span>
            </div>

            <div className="border-t border-border/45 pt-4">
              <div className="flex justify-between items-center text-sm font-bold text-text-primary bg-primary/5 p-3 rounded-lg border border-primary/10">
                <span>Jumlah Pembayaran FPX:</span>
                <span className="text-primary text-lg font-black">RM {parseFloat(checkoutOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handlePayFPX}
            disabled={paying}
            className="w-full py-3.5 bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all btn-press disabled:opacity-40"
          >
            <CreditCard className="h-4.5 w-4.5" />
            <span>{paying ? t('checkout.redirecting') : t('checkout.fpxPay')}</span>
          </button>
        </div>
      </div>
    );
  }

  // ORDER LIST HISTORY & TRACING MODE
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-text-primary uppercase tracking-tight">
          Pesanan & Pembelian / Order History
        </h2>
        <p className="text-xs text-text-secondary">Trace status pesanan dan muat turun invois rasmi pembelian kedai.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Orders List */}
        <div className="lg:col-span-2 space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg border border-border/30 p-12 text-center">
              <ClipboardList className="h-10 w-10 text-primary/10 mx-auto mb-2" />
              <p className="text-xs font-semibold text-text-muted">Tiada pesanan lagi / No orders yet</p>
              <Link to="/buyer/marketplace" className="text-secondary font-bold underline text-xs">Marketplace</Link>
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
                    onClick={() => handleViewOrderHistoryDetail(order)}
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
                        <p className="font-bold text-text-primary">Peladang: {order.farmer_profile?.farm_name}</p>
                        <p>Tarikh Penghantaran: {order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ms-MY') : 'N/A'}</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between items-end gap-2 text-right shrink-0">
                      <div>
                        <p className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Jumlah Pesanan</p>
                        <p className="text-base font-extrabold text-primary">RM {parseFloat(order.total_amount).toFixed(2)}</p>
                        <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-sm ${order.payment_status === 'paid' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                          {order.payment_status === 'paid' ? 'DIBAYAR' : 'TERTUNGGAK / UNPAID'}
                        </span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewOrderHistoryDetail(order);
                        }}
                        className="text-xs font-bold text-secondary hover:text-primary flex items-center gap-0.5"
                      >
                        <span>Jejak Pesanan</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Order Tracking & Invoice (Right Col) */}
        <div className="lg:col-span-1">
          {selectedOrder ? (
            <div className="bg-white rounded-lg shadow-md border border-border/30 overflow-hidden sticky top-24 animate-scale-in">
              <div className="bg-primary px-6 py-4 flex items-center justify-between text-white">
                <span className="font-bold text-xs uppercase tracking-wider">Jejakan Pesanan / Tracking Detail</span>
                <span className="font-mono text-xs font-semibold">#{selectedOrder.id.substring(0, 8).toUpperCase()}</span>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Tracker Component */}
                <OrderStatusTracker order={selectedOrder} role="buyer" />

                {/* PDF Invoices Downloads */}
                {selectedOrder.payment_status === 'paid' && (
                  <div className="bg-primary/5 border border-primary/10 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-secondary" />
                      <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">Download PDF Invoice</h4>
                    </div>
                    <p className="text-[10px] text-text-secondary leading-relaxed">
                      Unduh invois dwibahasa (BM + EN) sebagai rekod perakaunan perniagaan anda.
                    </p>
                    <a
                      href={`/api/invoices/generate/${selectedOrder.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 bg-primary hover:bg-primary-light text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-all btn-press"
                    >
                      <FileText className="h-4 w-4" />
                      <span>{t('buyer.downloadInvoice')}</span>
                    </a>
                  </div>
                )}

                {/* Order Items Table */}
                <div className="space-y-3 border-t border-border/40 pt-4">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Senarai Barangan</h4>
                  <div className="space-y-2 divide-y divide-border/20">
                    {selectedOrder.order_items?.map(item => (
                      <div key={item.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs gap-3">
                        <div>
                          <p className="font-semibold text-text-primary">{item.products?.name_ms}</p>
                          <span className="text-[10px] text-text-muted">
                            {item.qty} {item.products?.unit || 'kg'} x RM {parseFloat(item.unit_price).toFixed(2)}
                          </span>
                        </div>
                        <span className="font-bold text-text-primary shrink-0">RM {parseFloat(item.subtotal).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-border/40 text-xs">
                    <span className="font-bold text-text-primary">Jumlah Pembelian</span>
                    <span className="font-black text-primary text-sm">RM {parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
                  </div>
                </div>

                {/* Notes */}
                {selectedOrder.notes && (
                  <div className="border-t border-border/40 pt-4 text-xs">
                    <span className="font-bold text-text-primary block">Nota Arahan:</span>
                    <p className="text-text-muted mt-1 bg-background/50 p-2 rounded-md border border-border/30 italic">
                      "{selectedOrder.notes}"
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex flex-col items-center justify-center border border-dashed border-border/60 rounded-lg p-12 text-center text-text-muted h-96 bg-white/40">
              <ClipboardList className="h-10 w-10 text-primary/10 mb-2" />
              <p className="text-xs">Sila klik mana-mana pesanan dari senarai jualan di sebelah untuk menjejaki status penghantaran.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
