import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import { useAuth } from '../../hooks/useAuth';
import { 
  Zap, 
  MapPin, 
  Building, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  ShieldCheck,
  Package,
  ShoppingBag,
  RefreshCw,
  Info,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import UnifiedDemoPaymentModal from '../../components/payments/UnifiedDemoPaymentModal';

const MinuteManCheckout = () => {
  const { cartItems, deliveryHostelId, deliveryBlockId, clearCart } = useMinuteManCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [validationResult, setValidationResult] = useState(null);
  const [destination, setDestination] = useState(null);
  const [roomNumber, setRoomNumber] = useState('');
  const [deliveryContact, setDeliveryContact] = useState('');
  const [paymentMode, setPaymentMode] = useState('PAY_AFTER_DELIVERY');
  const [demoDigitalMethod, setDemoDigitalMethod] = useState('DEMO_UPI');
  const [pendingDemoOrder, setPendingDemoOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Set initial room and contact from user profile or destination
  useEffect(() => {
    if (user?.roomNumber && !roomNumber) {
      setRoomNumber(user.roomNumber);
    }
    if (user?.phone && !deliveryContact) {
      setDeliveryContact(user.phone);
    }
  }, [user, roomNumber, deliveryContact]);

  // Validate cart and fetch destination
  const performValidation = useCallback(async () => {
    if (cartItems.length === 0) {
      navigate('/minuteman');
      return;
    }

    setValidating(true);
    setError(null);
    try {
      const token = localStorage.getItem('eatlays_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Fetch resolved destination
      const { data: destRes } = await axios.get('/api/minuteman/my-destination', { headers });
      setDestination(destRes?.data || null);
      if (destRes?.data?.roomNumber && !roomNumber) {
        setRoomNumber(destRes.data.roomNumber);
      }

      // 2. Validate cart items with backend
      const payload = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        destinationHostelId: deliveryHostelId || destRes?.data?.hostel?._id,
        destinationBlockId: deliveryBlockId || destRes?.data?.block?._id,
      };

      const { data: valRes } = await axios.post('/api/minuteman/cart/validate', payload, { headers });
      setValidationResult(valRes?.data || null);
    } catch (err) {
      console.error('Validation error:', err);
      setError(err.response?.data?.message || 'Failed to validate cart with server');
    } finally {
      setLoading(false);
      setValidating(false);
    }
  }, [cartItems, deliveryHostelId, deliveryBlockId, navigate, roomNumber]);

  useEffect(() => {
    performValidation();
  }, [performValidation]);

  const deliveryFee = 10;
  const subtotalRupees = validationResult?.subtotalRupees !== undefined 
    ? validationResult.subtotalRupees 
    : 0;
  const grandTotalRupees = (Number(subtotalRupees) + deliveryFee).toFixed(2);

  const allItemsValid = validationResult?.isValid === true;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!roomNumber.trim()) {
      toast.error('Please enter your room number for delivery');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const idempotencyKey = `mm_order_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const orderPayload = {
        hostelId: destination?.hostel?._id || deliveryHostelId,
        blockId: destination?.block?._id || deliveryBlockId,
        roomNumber: roomNumber.trim(),
        deliveryContact: deliveryContact.trim(),
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        paymentMode,
        idempotencyKey,
      };

      const { data: placedOrder } = await axios.post('/api/minuteman/orders', orderPayload, { headers });

      if (paymentMode === 'PREPAID') {
        setPendingDemoOrder(placedOrder);
        return;
      }

      clearCart();
      toast.success('Order placed successfully! Pay on delivery handover.');
      navigate(`/minuteman/order/${placedOrder._id}`);
    } catch (err) {
      console.error('Order placement failed:', err);
      const errMsg = err.response?.data?.message || 'Failed to place order. Please try again.';
      toast.error(errMsg);
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-[#F5F7F2] space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8FFF00] border-t-transparent mx-auto"></div>
        <p className="text-sm font-bold text-[#F5F7F2]">Validating live inventory and prices with server...</p>
        <p className="text-xs text-[#929B90]">Checking real-time depot stock for your residential hostel.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 text-[#F5F7F2] space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#263323]">
        <div className="flex items-center gap-3">
          <Link 
            to="/minuteman/cart" 
            className="p-2 rounded-xl bg-[#101710] border border-[#263323] text-[#B1B9AF] hover:text-[#8FFF00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#151F15] border border-[#8FFF00]/40 text-[#8FFF00] text-[10px] font-black uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3 h-3 text-[#8FFF00]" /> Milestone 6 • Instant Campus Dispatch
            </div>
            <h1 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#8FFF00] fill-[#8FFF00]" /> Review Delivery & Bill Summary
            </h1>
          </div>
        </div>

        <button
          onClick={performValidation}
          disabled={validating || submitting}
          className="text-xs text-[#8FFF00] hover:text-[#B6FF4D] transition flex items-center gap-1 font-bold disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${validating ? 'animate-spin' : ''}`} /> Re-validate
        </button>
      </div>

      {/* Live Dispatch Info Banner */}
      <div className="bg-gradient-to-r from-[#101710] via-[#151F15] to-[#101710] border-2 border-[#8FFF00]/40 rounded-3xl p-6 shadow-xl space-y-2">
        <div className="flex items-center gap-2 text-[#8FFF00]">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <h3 className="font-display font-black text-base">Instant Residential Delivery Ready</h3>
        </div>
        <p className="text-xs text-[#B1B9AF] leading-relaxed">
          Your order will be instantly dispatched to student delivery partners in your residential block.
          Stock is reserved with atomic concurrency, and handover is verified with your secret 4-digit student delivery OTP.
        </p>
      </div>

      {error && (
        <div className="bg-[#FF5555]/10 border border-[#FF5555]/40 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#FF5555]">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div>
            <span className="font-bold block">Validation Warning</span>
            <p className="text-[11px] text-[#B1B9AF]">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Destination & Items Summary */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Resolved Residential Destination */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#F5F7F2] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#8FFF00]" /> 1. Delivery Destination
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8FFF00] bg-[#151F15] px-2.5 py-1 rounded-lg border border-[#8FFF00]/20">
                Server Verified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#151F15] p-3.5 rounded-2xl border border-[#263323] space-y-1">
                <span className="text-[10px] text-[#929B90] uppercase font-bold tracking-wider block">Hostel Residence</span>
                <p className="font-bold text-[#F5F7F2] text-sm">
                  {destination?.hostel?.name || validationResult?.destination?.hostel?.name || 'Boys Hostel BH-1'}
                </p>
                <span className="text-[10px] text-[#8FFF00]">
                  Category: {destination?.hostel?.category || 'BOYS'}
                </span>
              </div>

              <div className="bg-[#151F15] p-3.5 rounded-2xl border border-[#263323] space-y-2">
                <span className="text-[10px] text-[#929B90] uppercase font-bold tracking-wider block">Block & Room Details</span>
                <p className="font-bold text-[#F5F7F2] text-sm">
                  {destination?.block?.name || validationResult?.destination?.block?.name || 'Block A'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-[#929B90] block mb-1">Room No. *</label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="e.g. 204"
                      required
                      className="w-full bg-[#101710] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#929B90] block mb-1">Contact Phone</label>
                    <input
                      type="tel"
                      value={deliveryContact}
                      onChange={(e) => setDeliveryContact(e.target.value)}
                      placeholder="Phone number"
                      className="w-full bg-[#101710] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] font-bold outline-none"
                    />
                  </div>
                </div>
                <span className="text-[10px] text-[#929B90] block mt-1">Verified with 4-Digit Student OTP upon handover</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-[#929B90] border-t border-[#263323]">
              <span>Serving Fulfilment Hub:</span>
              <strong className="text-[#8FFF00]">
                {validationResult?.location?.name || destination?.location?.name || 'Local Fulfilment Depot'}
              </strong>
            </div>
          </div>

          {/* Section 2: Validated Cart Items */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="font-display font-bold text-base text-[#F5F7F2] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#8FFF00]" /> 2. Server-Validated Items
            </h2>

            <div className="space-y-3">
              {(validationResult?.items || cartItems).map((item, idx) => {
                const isValid = item.isValid !== false;
                const isAvail = item.isAvailable !== false;

                return (
                  <div
                    key={item.productId || idx}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-4 transition ${
                      !isValid || !isAvail
                        ? 'bg-[#181111] border-[#FF5555]/40'
                        : 'bg-[#151F15] border-[#263323]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image || 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=150'}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover bg-[#101710] border border-[#263323]"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=150';
                        }}
                      />
                      <div>
                        <h4 className="font-bold text-xs text-[#F5F7F2]">{item.name}</h4>
                        <div className="flex items-center gap-2 text-[10px] text-[#929B90]">
                          <span>{item.requestedQuantity || item.quantity}x @ ₹{Number(item.unitPriceRupees || item.price).toFixed(2)}</span>
                          {item.packageSize && <span>• {item.packageSize}</span>}
                        </div>
                        {item.error && (
                          <span className="text-[10px] font-bold text-[#FF5555] block mt-0.5">
                            {item.error}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono font-black text-xs text-[#8FFF00] block">
                        ₹{Number(item.lineTotalRupees || item.subtotal || 0).toFixed(2)}
                      </span>
                      {isAvail ? (
                        <span className="text-[9px] font-bold text-[#8FFF00] uppercase">Stock Available</span>
                      ) : (
                        <span className="text-[9px] font-bold text-[#FF5555] uppercase">Out of Stock</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Payment Method & Place Order */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-6 shadow-2xl h-fit">
          <h2 className="font-display font-bold text-base text-[#F5F7F2]">Bill Summary & Payment</h2>

          <div className="space-y-3 text-xs text-[#B1B9AF]">
            <div className="flex justify-between">
              <span>Items Subtotal:</span>
              <span className="font-mono font-bold text-[#F5F7F2]">₹{Number(subtotalRupees).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Internal Precision (Paise):</span>
              <span className="font-mono font-bold text-[#929B90]">
                {validationResult?.subtotalPaise || 0} paise
              </span>
            </div>
            <div className="flex justify-between">
              <span>Hostel Room Delivery Fee:</span>
              <span className="font-mono font-bold text-[#8FFF00]">₹{deliveryFee.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-[#263323] flex justify-between text-sm font-bold text-[#F5F7F2]">
              <span>Grand Total:</span>
              <span className="font-mono font-black text-xl text-[#8FFF00]">₹{grandTotalRupees}</span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2 pt-2 border-t border-[#263323]">
            <label className="text-xs font-bold text-[#F5F7F2] block">Select Payment Mode</label>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPaymentMode('PAY_AFTER_DELIVERY')}
                className={`p-3 rounded-xl border text-left transition ${
                  paymentMode === 'PAY_AFTER_DELIVERY'
                    ? 'bg-[#151F15] border-[#8FFF00] text-[#8FFF00]'
                    : 'bg-[#101710] border-[#263323] text-[#B1B9AF]'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Cash on Delivery / Pay After Delivery
                </div>
                <span className="text-[10px] text-[#929B90] block mt-0.5">UPI / Cash settled on room handover</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('PREPAID');
                    setDemoDigitalMethod('DEMO_UPI');
                  }}
                  className={`p-3 rounded-xl border text-left transition ${
                    paymentMode === 'PREPAID' && demoDigitalMethod === 'DEMO_UPI'
                      ? 'bg-[#151F15] border-[#8FFF00] text-[#8FFF00]'
                      : 'bg-[#101710] border-[#263323] text-[#B1B9AF]'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Demo UPI
                  </div>
                  <span className="text-[10px] text-[#929B90] block mt-0.5">Prepaid Sandbox</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('PREPAID');
                    setDemoDigitalMethod('DEMO_CARD');
                  }}
                  className={`p-3 rounded-xl border text-left transition ${
                    paymentMode === 'PREPAID' && demoDigitalMethod === 'DEMO_CARD'
                      ? 'bg-[#151F15] border-[#8FFF00] text-[#8FFF00]'
                      : 'bg-[#101710] border-[#263323] text-[#B1B9AF]'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Demo Card
                  </div>
                  <span className="text-[10px] text-[#929B90] block mt-0.5">Prepaid Sandbox</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={submitting || !allItemsValid || cartItems.length === 0}
              className="w-full btn-lime py-3.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg hover:shadow-[0_0_20px_rgba(143,255,0,0.3)] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Reserving Stock & Dispatching...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-current" />
                  <span>Confirm & Place Order (₹{grandTotalRupees})</span>
                </>
              )}
            </button>

            <Link
              to="/minuteman"
              className="w-full btn-secondary py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 text-[#929B90] hover:text-[#F5F7F2]"
            >
              ← Back to Minute Man Catalogue
            </Link>
          </div>
        </div>
      </div>

      <UnifiedDemoPaymentModal
        isOpen={Boolean(pendingDemoOrder)}
        module="MINUTE_MAN"
        orderId={pendingDemoOrder?._id}
        orderNumber={pendingDemoOrder?.orderNumber}
        method={demoDigitalMethod}
        subtotalLabel={`₹${Number(subtotalRupees).toFixed(2)}`}
        feeLabel={`₹${deliveryFee.toFixed(2)}`}
        totalLabel={`₹${pendingDemoOrder?.totalRupees || grandTotalRupees}`}
        items={cartItems.map((it) => ({
          name: it.name,
          quantity: it.quantity,
          priceLabel: `₹${Number(it.price || 0).toFixed(2)}`,
        }))}
        onSuccess={() => {
          const id = pendingDemoOrder?._id;
          setPendingDemoOrder(null);
          clearCart();
          navigate(`/minuteman/order/${id}`);
        }}
        onClose={() => {
          const id = pendingDemoOrder?._id;
          setPendingDemoOrder(null);
          if (id) {
            clearCart();
            toast('Order created! Complete simulated payment anytime from order status.');
            navigate(`/minuteman/order/${id}`);
          }
        }}
      />
    </div>
  );
};

export default MinuteManCheckout;
