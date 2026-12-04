import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import { useAuth } from '../../hooks/useAuth';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Package,
  RefreshCw,
  ArrowRight,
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

  useEffect(() => {
    if (user?.roomNumber && !roomNumber) setRoomNumber(user.roomNumber);
    if (user?.phone && !deliveryContact) setDeliveryContact(user.phone);
  }, [user, roomNumber, deliveryContact]);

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

      const { data: destRes } = await axios.get('/api/minuteman/my-destination', { headers });
      setDestination(destRes?.data || null);
      if (destRes?.data?.roomNumber && !roomNumber) {
        setRoomNumber(destRes.data.roomNumber);
      }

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
  const subtotalRupees = validationResult?.subtotalRupees !== undefined ? validationResult.subtotalRupees : 0;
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
      toast.success('Order placed! Pay on room delivery handover.');
      navigate(`/minuteman/order/${placedOrder._id}`);
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to place order. Please try again.';
      toast.error(errMsg);
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center px-5 bg-[#FFFFFF] text-[#222222] space-y-3">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
        <p className="text-[15px] font-semibold">Checking live depot stock...</p>
        <p className="text-[13px] text-[#6A6A6A]">Verifying items and prices for your hostel.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/minuteman/cart"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Minute Bag
            </Link>
            <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
              Confirm room delivery
            </h1>
          </div>

          <button
            onClick={performValidation}
            disabled={validating || submitting}
            className="btn-secondary text-[13px] px-4 py-2 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${validating ? 'animate-spin' : ''}`} /> Re-validate
          </button>
        </div>

        {error && (
          <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-2xl p-4 flex items-start gap-3 text-[13px] text-[#C81E2E]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#222222]">Validation warning</p>
              <p className="text-[#6A6A6A] mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Destination */}
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-[18px] text-[#222222] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#E23744]" /> Delivery destination
                </h2>
                <span className="text-[11px] font-semibold text-[#E23744] bg-[#FFF1F2] px-2.5 py-1 rounded-full">
                  Hub verified
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#F7F7F7] p-4 rounded-2xl border border-[#EBEBEB] space-y-1">
                  <span className="text-[12px] text-[#6A6A6A]">Hostel residence</span>
                  <p className="font-display font-semibold text-[16px] text-[#222222]">
                    {destination?.hostel?.name || validationResult?.destination?.hostel?.name || 'Boys Hostel BH-1'}
                  </p>
                  <span className="text-[12px] text-[#6A6A6A]">
                    {destination?.block?.name || validationResult?.destination?.block?.name || 'Block A'}
                  </span>
                </div>

                <div className="bg-[#F7F7F7] p-4 rounded-2xl border border-[#EBEBEB] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[12px] font-medium text-[#222222] block mb-1">Room no. *</label>
                      <input
                        type="text"
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        placeholder="e.g. 204"
                        required
                        className="input-field py-2.5"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-medium text-[#222222] block mb-1">Phone</label>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={deliveryContact}
                        onChange={(e) => setDeliveryContact(e.target.value)}
                        placeholder="Contact number"
                        className="input-field py-2.5"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#6A6A6A]">Handover verified with a 4-digit student OTP</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EBEBEB] flex items-center justify-between text-[13px]">
                <span className="text-[#6A6A6A]">Fulfilment hub</span>
                <span className="font-semibold text-[#222222]">
                  {validationResult?.location?.name || destination?.location?.name || 'Local Fulfilment Depot'}
                </span>
              </div>
            </div>

            {/* Validated Items */}
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 space-y-4">
              <h2 className="font-display font-bold text-[18px] text-[#222222] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#E23744]" /> Validated items
              </h2>

              <div className="space-y-3">
                {(validationResult?.items || cartItems).map((item, idx) => {
                  const isValid = item.isValid !== false;
                  const isAvail = item.isAvailable !== false;

                  return (
                    <div
                      key={item.productId || idx}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-4 ${
                        !isValid || !isAvail
                          ? 'bg-[#FFF1F2] border-[#FFE1E4]'
                          : 'bg-[#F7F7F7] border-[#EBEBEB]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image || 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=150'}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover bg-[#FFFFFF]"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=150';
                          }}
                        />
                        <div>
                          <h4 className="font-semibold text-[14px] text-[#222222]">{item.name}</h4>
                          <p className="text-[12px] text-[#6A6A6A] tabular-nums">
                            {item.requestedQuantity || item.quantity}× ₹{Number(item.unitPriceRupees || item.price).toFixed(2)}
                            {item.packageSize ? ` · ${item.packageSize}` : ''}
                          </p>
                          {item.error && <span className="text-[12px] font-medium text-[#C81E2E] block mt-0.5">{item.error}</span>}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-display font-bold text-[14px] text-[#222222] tabular-nums block">
                          ₹{Number(item.lineTotalRupees || item.subtotal || 0).toFixed(2)}
                        </span>
                        <span className={`text-[11px] font-medium ${isAvail ? 'text-[#6A6A6A]' : 'text-[#E23744]'}`}>
                          {isAvail ? 'In stock' : 'Out of stock'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Payment Summary */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-6 space-y-5 h-fit sticky top-24">
            <h2 className="font-display font-bold text-[19px] text-[#222222] pb-3 border-b border-[#EBEBEB]">
              Bill summary
            </h2>

            <div className="space-y-2.5 text-[14px] text-[#6A6A6A]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-[#222222] tabular-nums">₹{Number(subtotalRupees).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Hostel delivery fee</span>
                <span className="font-semibold text-[#222222] tabular-nums">₹{deliveryFee.toFixed(2)}</span>
              </div>
              <div className="pt-3 border-t border-[#EBEBEB] flex justify-between items-center text-[15px] font-bold text-[#222222]">
                <span>Grand total</span>
                <span className="font-display text-[22px] text-[#222222] tabular-nums">₹{grandTotalRupees}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#EBEBEB]">
              <label className="text-[13px] font-semibold text-[#222222] block">Payment method</label>

              <button
                type="button"
                onClick={() => setPaymentMode('PAY_AFTER_DELIVERY')}
                className={`w-full p-3.5 rounded-xl border text-left transition-colors ${
                  paymentMode === 'PAY_AFTER_DELIVERY'
                    ? 'bg-[#FFFFFF] border-[#E23744] text-[#222222]'
                    : 'bg-[#FFFFFF] border-[#EBEBEB] text-[#6A6A6A]'
                }`}
              >
                <div className="font-semibold text-[13px] flex items-center gap-2 text-[#222222]">
                  <CheckCircle2 className={`w-4 h-4 ${paymentMode === 'PAY_AFTER_DELIVERY' ? 'text-[#E23744]' : 'text-[#DDDDDD]'}`} />
                  Pay after delivery
                </div>
                <span className="text-[11px] text-[#6A6A6A] block mt-0.5 pl-6">Settle on room handover</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('PREPAID');
                    setDemoDigitalMethod('DEMO_UPI');
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMode === 'PREPAID' && demoDigitalMethod === 'DEMO_UPI'
                      ? 'bg-[#FFFFFF] border-[#E23744] text-[#222222]'
                      : 'bg-[#FFFFFF] border-[#EBEBEB] text-[#6A6A6A]'
                  }`}
                >
                  <div className="font-semibold text-[13px] text-[#222222]">Demo UPI</div>
                  <span className="text-[11px] text-[#8C8C8C]">Prepaid sandbox</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('PREPAID');
                    setDemoDigitalMethod('DEMO_CARD');
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMode === 'PREPAID' && demoDigitalMethod === 'DEMO_CARD'
                      ? 'bg-[#FFFFFF] border-[#E23744] text-[#222222]'
                      : 'bg-[#FFFFFF] border-[#EBEBEB] text-[#6A6A6A]'
                  }`}
                >
                  <div className="font-semibold text-[13px] text-[#222222]">Demo Card</div>
                  <span className="text-[11px] text-[#8C8C8C]">Prepaid sandbox</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting || !allItemsValid || cartItems.length === 0}
                className="btn-primary w-full py-3.5 text-[14px]"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Placing order...</span>
                  </>
                ) : (
                  <>
                    <span>Place order · ₹{grandTotalRupees}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <Link to="/minuteman" className="btn-secondary w-full py-2.5 text-[13px]">
                Back to store
              </Link>
            </div>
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
