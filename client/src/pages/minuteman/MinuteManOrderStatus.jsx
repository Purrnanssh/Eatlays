import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { getMinuteManSocket } from '../../services/minutemanSocket';
import { 
  Zap, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  Truck, 
  Package, 
  KeyRound, 
  Phone, 
  CreditCard, 
  AlertCircle, 
  XCircle, 
  RotateCw,
  ArrowLeft,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import UnifiedDemoPaymentModal from '../../components/payments/UnifiedDemoPaymentModal';

const STEPS = [
  { key: 'PLACED', label: 'Order Placed', icon: Clock },
  { key: 'ACCEPTED', label: 'Partner Assigned', icon: CheckCircle2 },
  { key: 'PACKING', label: 'Packing Items', icon: Package },
  { key: 'READY_FOR_PICKUP', label: 'Ready at Hub', icon: Package },
  { key: 'PICKED_UP', label: 'Picked Up', icon: Truck },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
  { key: 'COMPLETED', label: 'Completed', icon: ShieldCheck },
];

const MinuteManOrderStatus = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const fetchOrder = async () => {
    try {
      const { data } = await axios.get(`/api/minuteman/orders/${orderId}`);
      setOrder(data);
    } catch (err) {
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  // Real-time Socket listener for status updates
  useEffect(() => {
    if (!orderId) return;

    const socket = getMinuteManSocket();
    if (!socket) return;

    socket.emit('order:join', { orderId });

    const handleStatusUpdate = (payload) => {
      if (payload.orderId === orderId) {
        toast(`Order updated: ${payload.orderStatus}`, {
          icon: '⚡',
          style: { background: '#101710', color: '#F5F7F2', border: '1px solid #8FFF00' },
        });
        fetchOrder();
      }
    };

    socket.on('order:status_update', handleStatusUpdate);

    return () => {
      socket.emit('order:leave', { orderId });
      socket.off('order:status_update', handleStatusUpdate);
    };
  }, [orderId]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;

    setCancelling(true);
    try {
      await axios.post(`/api/minuteman/orders/${orderId}/cancel`, {
        reason: 'Cancelled by student from tracking screen',
      });
      toast.success('Order cancelled and reserved items restored');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenDemoSettlement = () => {
    setDemoModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#050705]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-[#F5F7F2]">
        <h2 className="text-xl font-bold">Order Not Found</h2>
        <Link to="/minuteman" className="btn-lime px-4 py-2 rounded-xl mt-4 inline-block text-xs font-bold">
          Back to Store
        </Link>
      </div>
    );
  }

  // Support status aliases for stepper
  const statusAliases = {
    ASSIGNMENT_PENDING: 'PLACED',
    PARTNER_ASSIGNED: 'ACCEPTED',
    PREPARING: 'PACKING',
    READY: 'READY_FOR_PICKUP',
  };
  const normalizedStatus = statusAliases[order.orderStatus] || order.orderStatus;
  const currentStepIdx = STEPS.findIndex((s) => s.key === normalizedStatus);

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '0.00';
    const num = Number(val);
    return num >= 100 ? (num / 100).toFixed(2) : num.toFixed(2);
  };
  const orderTotalFormatted = order.totalRupees || formatPrice(order.total);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 text-[#F5F7F2] space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div className="flex items-center gap-3">
          <Link to="/minuteman/orders" className="p-2 rounded-xl bg-[#101710] border border-[#263323] text-[#B1B9AF] hover:text-[#8FFF00]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-xl sm:text-2xl text-[#8FFF00]">
                {order.orderNumber}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/30">
                {order.orderStatus}
              </span>
            </div>
            <p className="text-xs text-[#B1B9AF] mt-0.5">
              Destination: {order.hostelId?.name} • {order.blockId?.name} (Room {order.roomNumber})
            </p>
          </div>
        </div>

        <button
          onClick={fetchOrder}
          className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#8FFF00]" /> Refresh
        </button>
      </div>

      {/* 4-DIGIT STUDENT DELIVERY OTP CARD */}
      {order.deliveryOtp && !['DELIVERED', 'COMPLETED', 'CANCELLED'].includes(order.orderStatus) && (
        <div className="bg-gradient-to-r from-[#101710] via-[#151F15] to-[#101710] border-2 border-[#8FFF00] rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-[0_0_30px_rgba(143,255,0,0.2)]">
          <div className="inline-flex items-center gap-1.5 text-[#8FFF00] text-xs font-bold uppercase tracking-wider">
            <KeyRound className="w-4 h-4" /> Secure Handover Confirmation
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-widest block">
              Your 4-Digit Delivery OTP
            </span>
            <div className="font-mono font-black text-4xl sm:text-5xl tracking-[0.3em] text-[#8FFF00] py-2">
              {order.deliveryOtp}
            </div>
            <p className="text-xs text-[#B1B9AF] max-w-md mx-auto">
              Show this code to your student delivery partner when they arrive at <strong>Room {order.roomNumber}</strong>. Never share this code prior to physical handover.
            </p>
          </div>
        </div>
      )}

      {/* DEMO / PAY AFTER DELIVERY SETTLEMENT ACTION CARD */}
      {order.paymentStatus === 'PENDING' && !['CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.orderStatus) && (
        <div className="bg-[#151F15] border-2 border-[#FFB547] rounded-3xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-[#FFB547]">
            <CreditCard className="w-5 h-5" />
            <h3 className="font-display font-black text-base text-[#F5F7F2]">
              {order.paymentMode === 'PREPAID'
                ? `Complete Prepaid Demo Payment (₹${orderTotalFormatted})`
                : `Pay After Delivery Settlement (₹${orderTotalFormatted})`}
            </h3>
          </div>
          <p className="text-xs text-[#B1B9AF]">
            {order.orderStatus === 'DELIVERED'
              ? 'Your order has been delivered! Complete simulated online payment now.'
              : 'Use our simulated Demo UPI or Demo Card gateway (no real money charged).'}
          </p>

          <button
            onClick={handleOpenDemoSettlement}
            className="btn-lime px-6 py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg"
          >
            Complete Simulated Demo Payment (₹{orderTotalFormatted}) →
          </button>
        </div>
      )}

      {/* STEPPER PROGRESS */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <h3 className="font-display font-bold text-base text-[#F5F7F2]">Delivery Progress Stream</h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isPassed = currentStepIdx >= idx;
            const isCurrent = order.orderStatus === step.key;

            return (
              <div
                key={step.key}
                className={`p-4 rounded-2xl border transition ${
                  isCurrent
                    ? 'bg-[#151F15] border-[#8FFF00] shadow-[0_0_15px_rgba(143,255,0,0.2)]'
                    : isPassed
                    ? 'bg-[#151F15]/40 border-[#263323] text-[#8FFF00]'
                    : 'bg-[#050705] border-[#1B261B] opacity-40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className={`w-4 h-4 ${isPassed ? 'text-[#8FFF00]' : 'text-[#929B90]'}`} />
                  {isPassed && <span className="text-[10px] text-[#8FFF00] font-black">✓</span>}
                </div>
                <span className="font-bold text-xs text-[#F5F7F2] block leading-tight">{step.label}</span>
                <span className="text-[10px] text-[#929B90] block mt-0.5">{step.key}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ASSIGNED PARTNER DETAILS */}
      {order.assignedPartnerId && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#151F15] border border-[#263323] flex items-center justify-center text-[#8FFF00] font-bold text-lg">
              🛵
            </div>
            <div>
              <span className="text-[10px] text-[#8FFF00] uppercase font-bold tracking-wider">Your Student Partner</span>
              <h4 className="font-display font-bold text-base text-[#F5F7F2]">
                {order.assignedPartnerId.userId?.name || order.assignedPartnerId.studentId}
              </h4>
              <p className="text-xs text-[#929B90]">
                Hostel Peer • {order.assignedPartnerId.totalDeliveries || 0} completed drops
              </p>
            </div>
          </div>

          {order.assignedPartnerId.phone && (
            <a
              href={`tel:${order.assignedPartnerId.phone}`}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Phone className="w-3.5 h-3.5 text-[#8FFF00]" /> Call Partner
            </a>
          )}
        </div>
      )}

      {/* ORDER ITEMS & BREAKDOWN */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4 shadow-xl">
        <h3 className="font-display font-bold text-base text-[#F5F7F2]">Packaged Items Ordered</h3>

        <div className="divide-y divide-[#263323] text-xs">
          {order.items?.map((it, idx) => (
            <div key={idx} className="py-2.5 flex justify-between">
              <div>
                <span className="font-bold text-[#F5F7F2]">{it.quantity}x {it.name}</span>
                <span className="text-[10px] text-[#929B90] block">₹{formatPrice(it.price)} each</span>
              </div>
              <span className="font-mono font-bold text-[#F5F7F2]">₹{formatPrice(it.subtotal)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#263323] space-y-1.5 text-xs text-[#B1B9AF]">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span className="font-mono text-[#F5F7F2]">₹{order.subtotalRupees || formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Hostel Delivery Fee:</span>
            <span className="font-mono text-[#8FFF00]">₹{order.deliveryFeeRupees || formatPrice(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between font-bold text-sm text-[#F5F7F2] pt-2 border-t border-[#263323]">
            <span>Total:</span>
            <span className="font-mono font-black text-base text-[#8FFF00]">₹{orderTotalFormatted}</span>
          </div>
        </div>
      </div>

      {/* CANCEL ACTION (IF APPLICABLE) */}
      {['PLACED', 'ACCEPTED'].includes(order.orderStatus) && (
        <div className="text-center pt-2">
          <button
            onClick={handleCancelOrder}
            disabled={cancelling}
            className="text-xs font-bold text-[#FF5555] hover:underline"
          >
            {cancelling ? 'Cancelling Order...' : 'Cancel Order & Restore Stock'}
          </button>
        </div>
      )}

      <UnifiedDemoPaymentModal
        isOpen={demoModalOpen}
        module="MINUTE_MAN"
        orderId={order._id}
        orderNumber={order.orderNumber}
        method="DEMO_UPI"
        subtotalLabel={`₹${order.subtotalRupees || formatPrice(order.subtotal)}`}
        feeLabel={`₹${order.deliveryFeeRupees || formatPrice(order.deliveryFee)}`}
        totalLabel={`₹${orderTotalFormatted}`}
        items={(order.items || []).map((it) => ({
          name: it.name,
          quantity: it.quantity,
          priceLabel: `₹${formatPrice(it.subtotal)}`,
        }))}
        onSuccess={() => {
          setDemoModalOpen(false);
          fetchOrder();
        }}
        onClose={() => setDemoModalOpen(false)}
      />
    </div>
  );
};

export default MinuteManOrderStatus;
