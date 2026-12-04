import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { getMinuteManSocket } from '../../services/minutemanSocket';
import {
  Clock,
  CheckCircle2,
  Truck,
  Package,
  KeyRound,
  Phone,
  CreditCard,
  RotateCw,
  ArrowLeft,
  ShieldCheck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import UnifiedDemoPaymentModal from '../../components/payments/UnifiedDemoPaymentModal';

const STEPS = [
  { key: 'PLACED', label: 'Order placed', icon: Clock },
  { key: 'ACCEPTED', label: 'Partner assigned', icon: CheckCircle2 },
  { key: 'PACKING', label: 'Packing items', icon: Package },
  { key: 'READY_FOR_PICKUP', label: 'Ready at hub', icon: Package },
  { key: 'PICKED_UP', label: 'Picked up', icon: Truck },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery', icon: Truck },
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
    } catch {
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;

    const socket = getMinuteManSocket();
    if (!socket) return;

    socket.emit('order:join', { orderId });

    const handleStatusUpdate = (payload) => {
      if (payload.orderId === orderId) {
        toast(`Order updated: ${payload.orderStatus}`);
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

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center bg-[#FFFFFF] text-[#222222] space-y-4">
        <h2 className="font-display text-[22px] font-bold">Order not found</h2>
        <Link to="/minuteman" className="btn-primary px-6 py-2.5 text-[14px]">
          Back to store
        </Link>
      </div>
    );
  }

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
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/minuteman/orders"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> My Minute Man orders
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display font-bold text-[26px] sm:text-[34px] text-[#222222] tracking-[-0.03em] tabular-nums">
                {order.orderNumber}
              </h1>
              <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                {order.orderStatus}
              </span>
            </div>
            <p className="text-[14px] text-[#6A6A6A] mt-1">
              {order.hostelId?.name} · {order.blockId?.name} · Room {order.roomNumber}
            </p>
          </div>

          <button onClick={fetchOrder} className="btn-secondary px-4 py-2 text-[13px]">
            <RotateCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* 4-Digit Delivery OTP */}
        {order.deliveryOtp && !['DELIVERED', 'COMPLETED', 'CANCELLED'].includes(order.orderStatus) && (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-5 sm:p-8 text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[#E23744] text-[13px] font-semibold">
              <KeyRound className="w-4 h-4" /> Your 4-digit delivery OTP
            </div>
            <div className="inline-block bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl px-6 sm:px-8 py-3 font-display font-bold text-[36px] sm:text-[48px] tracking-[0.2em] text-[#222222] tabular-nums">
              {order.deliveryOtp}
            </div>
            <p className="text-[13px] text-[#6A6A6A] max-w-md mx-auto">
              Share this code with your student partner when they arrive at <strong className="text-[#222222]">Room {order.roomNumber}</strong>.
            </p>
          </div>
        )}

        {/* Payment Settlement */}
        {order.paymentStatus === 'PENDING' && !['CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.orderStatus) && (
          <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-[24px] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#E23744]">
              <CreditCard className="w-5 h-5" />
              <h3 className="font-display font-bold text-[17px] text-[#222222]">
                {order.paymentMode === 'PREPAID'
                  ? `Complete prepaid demo payment (₹${orderTotalFormatted})`
                  : `Pay after delivery settlement (₹${orderTotalFormatted})`}
              </h3>
            </div>
            <p className="text-[13px] text-[#6A6A6A]">
              {order.orderStatus === 'DELIVERED'
                ? 'Your order has arrived! Complete simulated online payment below.'
                : 'Use our simulated Demo UPI or Demo Card gateway (no real money charged).'}
            </p>
            <button onClick={() => setDemoModalOpen(true)} className="btn-primary w-full sm:w-auto px-6 py-3 text-[13.5px]">
              Complete simulated payment (₹{orderTotalFormatted})
            </button>
          </div>
        )}

        {/* Delivery Steps */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-8 space-y-5">
          <h3 className="font-display font-bold text-[18px] text-[#222222]">Delivery progress</h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isPassed = currentStepIdx >= idx;
              const isCurrent = normalizedStatus === step.key;

              return (
                <div
                  key={step.key}
                  className={`p-4 rounded-2xl border transition-colors ${
                    isCurrent
                      ? 'bg-[#FFF1F2] border-[#E23744]'
                      : isPassed
                      ? 'bg-[#F7F7F7] border-[#EBEBEB]'
                      : 'bg-[#FFFFFF] border-[#EBEBEB] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={`w-4 h-4 ${isCurrent ? 'text-[#E23744]' : isPassed ? 'text-[#222222]' : 'text-[#8C8C8C]'}`} />
                    {isPassed && <span className="text-[11px] font-bold text-[#E23744]">✓</span>}
                  </div>
                  <span className="font-semibold text-[13px] text-[#222222] block">{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Partner */}
        {order.assignedPartnerId && (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
                <User className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[12px] font-semibold text-[#E23744]">Student delivery partner</span>
                <h4 className="font-display font-bold text-[17px] text-[#222222]">
                  {order.assignedPartnerId.userId?.name || order.assignedPartnerId.studentId}
                </h4>
                <p className="text-[13px] text-[#6A6A6A]">
                  {order.assignedPartnerId.totalDeliveries || 0} completed hostel drops
                </p>
              </div>
            </div>

            {order.assignedPartnerId.phone && (
              <a href={`tel:${order.assignedPartnerId.phone}`} className="btn-secondary w-full sm:w-auto px-5 py-2.5 text-[13.5px]">
                <Phone className="w-3.5 h-3.5 text-[#E23744]" /> Call partner
              </a>
            )}
          </div>
        )}

        {/* Items */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 space-y-4">
          <h3 className="font-display font-bold text-[18px] text-[#222222]">Items ordered</h3>

          <div className="divide-y divide-[#EBEBEB] text-[14px]">
            {order.items?.map((it, idx) => (
              <div key={idx} className="py-3 flex justify-between">
                <div>
                  <span className="font-semibold text-[#222222]">{it.quantity}× {it.name}</span>
                  <span className="text-[12px] text-[#6A6A6A] block tabular-nums">₹{formatPrice(it.price)} each</span>
                </div>
                <span className="font-semibold text-[#222222] tabular-nums">₹{formatPrice(it.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EBEBEB] space-y-2 text-[14px] text-[#6A6A6A]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-[#222222] tabular-nums">₹{order.subtotalRupees || formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Hostel delivery fee</span>
              <span className="text-[#222222] tabular-nums">₹{order.deliveryFeeRupees || formatPrice(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-[16px] text-[#222222] pt-2 border-t border-[#EBEBEB]">
              <span>Total</span>
              <span className="text-[#E23744] tabular-nums">₹{orderTotalFormatted}</span>
            </div>
          </div>
        </div>

        {['PLACED', 'ACCEPTED'].includes(order.orderStatus) && (
          <div className="text-center pt-2">
            <button
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="min-h-[44px] px-5 rounded-full text-[13.5px] font-semibold text-[#E23744] hover:bg-[#FFF1F2] transition-colors"
            >
              {cancelling ? 'Cancelling order...' : 'Cancel order & restore stock'}
            </button>
          </div>
        )}
      </div>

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
