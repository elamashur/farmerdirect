import React from 'react';
import { MessageSquare, Check, Truck, ClipboardCheck, Award } from 'lucide-react';

export default function OrderStatusTracker({ order, role }) {
  const statusSteps = [
    { key: 'pending', label: 'Dihantar / Pending', icon: ClipboardCheck, desc: 'Awaiting farmer confirmation' },
    { key: 'confirmed', label: 'Disahkan / Confirmed', icon: Check, desc: 'Order approved by farmer' },
    { key: 'dispatched', label: 'Dihantar / Dispatched', icon: Truck, desc: 'Produce on the way' },
    { key: 'delivered', label: 'Diterima / Delivered', icon: Award, desc: 'Delivery completed' }
  ];

  const currentStatusIndex = statusSteps.findIndex(step => step.key === order.status);
  const isCancelled = order.status === 'cancelled';

  // Generate WhatsApp text messages
  const getWhatsAppShareLink = () => {
    const shortId = order.id.substring(0, 8).toUpperCase();
    const amount = parseFloat(order.total_amount).toFixed(2);
    let message = '';

    if (role === 'farmer') {
      if (order.status === 'pending') {
        message = `Pesanan baharu dari FarmDirect Malaysia. ID Pesanan: ${shortId} bernilai RM ${amount}. Saya sedang mengesahkan pesanan anda. Terima kasih!`;
      } else if (order.status === 'confirmed') {
        message = `Hai, pesanan FarmDirect anda (${shortId}) bernilai RM ${amount} telah disahkan dan sedang disediakan untuk dihantar.`;
      } else if (order.status === 'dispatched') {
        message = `Hai, pesanan FarmDirect anda (${shortId}) sedang dalam perjalanan untuk dihantar ke alamat anda.`;
      } else if (order.status === 'delivered') {
        message = `Hai, pesanan FarmDirect anda (${shortId}) telah selamat dihantar. Terima kasih!`;
      }
    } else {
      // Buyer sharing
      message = `Hai, ini berkenaan pesanan FarmDirect saya (${shortId}) berjumlah RM ${amount}. Boleh saya dapatkan status terkini?`;
    }

    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-border/30 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h4 className="text-sm font-bold text-text-muted uppercase tracking-wider">
            Status Pesanan / Order Tracking
          </h4>
          <span className="text-xs font-medium text-text-secondary">
            ID: <span className="font-mono text-text-primary font-bold">{order.id.toUpperCase()}</span>
          </span>
        </div>

        {/* WhatsApp Share Button */}
        <a
          href={getWhatsAppShareLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold rounded-lg shadow-sm transition-all btn-press shrink-0"
        >
          <MessageSquare className="h-4 w-4 fill-white text-[#25D366]" />
          <span>Kongsi Status / Share WA</span>
        </a>
      </div>

      {isCancelled ? (
        <div className="bg-error/5 border border-error/20 rounded-lg p-4 text-center">
          <p className="text-sm font-bold text-error">PESANAN DIBATALKAN / ORDER CANCELLED</p>
          <p className="text-xs text-text-secondary mt-1">This order was cancelled and stocks were returned to inventory.</p>
        </div>
      ) : (
        /* Progress Steps Line */
        <div className="relative mt-8 mb-4">
          {/* Progress Bar Track */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-border -translate-y-1/2 rounded-full z-0 hidden md:block" />
          <div 
            className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 rounded-full z-0 transition-all duration-500 hidden md:block"
            style={{ width: `${(Math.max(0, currentStatusIndex) / (statusSteps.length - 1)) * 100}%` }}
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
            {statusSteps.map((step, idx) => {
              const StepIcon = step.icon;
              const isCompleted = idx <= currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;

              return (
                <div key={step.key} className="flex md:flex-col items-center md:text-center gap-3 md:gap-2">
                  {/* Step Bubble */}
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                      isCompleted
                        ? 'bg-primary border-primary text-white shadow-md scale-105'
                        : 'bg-white border-border text-text-muted'
                    } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
                  >
                    <StepIcon className="h-5 w-5" />
                  </div>

                  {/* Step Text */}
                  <div>
                    <p className={`text-xs font-bold ${isCompleted ? 'text-primary' : 'text-text-muted'}`}>
                      {step.label}
                    </p>
                    <p className="text-[10px] text-text-muted mt-0.5 leading-tight hidden md:block">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
