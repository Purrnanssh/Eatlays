import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { Check, CreditCard, Wallet, Smartphone, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import UnifiedDemoPaymentModal from '../../components/payments/UnifiedDemoPaymentModal';
import { getOrderPreference, setOrderPreference } from '../../utils/orderPreference';

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [orderType, setOrderTypeState] = useState(() => getOrderPreference() || 'TAKEAWAY');
  const setOrderType = (value) => {
    setOrderTypeState(value);
    setOrderPreference(value);
  };
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_PICKUP');
  const [demoPaymentsEnabled, setDemoPaymentsEnabled] = useState(false);
  const [paymentCapabilityStatus, setPaymentCapabilityStatus] = useState('loading');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shopName, setShopName] = useState('');
  const [pendingDemoOrder, setPendingDemoOrder] = useState(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    if (cart.items.length === 0) {
      navigate('/student/shops');
      return () => {
        isMounted = false;
      };
    }
    axios
      .get(`/api/shops/${cart.shopId}`)
      .then((res) => {
        if (isMounted) setShopName(res.data.name);
      })
      .catch(() => {
        if (isMounted) setShopName('Campus Food Court');
      });

    axios
      .get('/api/orders/config')
      .then((res) => {
        if (!isMounted) return;
        const enabled = res.data?.demoPaymentsEnabled === true;
        setDemoPaymentsEnabled(enabled);
        setPaymentCapabilityStatus('ready');
        setPaymentMethod(enabled ? 'DEMO_UPI' : 'CASH_ON_PICKUP');
      })
      .catch(() => {
        if (!isMounted) return;
        setDemoPaymentsEnabled(false);
        setPaymentCapabilityStatus('unavailable');
        setPaymentMethod('CASH_ON_PICKUP');
      });

    return () => {
      isMounted = false;
    };
  }, [cart, navigate]);

  const placeOrder = async () => {
    if (isSubmittingRef.current) return;

    const hasUnorderableItem = cart.items.some(
      (i) => i.isShowcaseOnly === true || i.isOrderable === false || !/^[a-fA-F0-9]{24}$/.test(String(i.menuItemId || ''))
    );
    if (hasUnorderableItem) {
      const msg = 'Your tray contains browse-only showcase items that cannot be pre-ordered yet. Please clear your tray and select an active outlet.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (['DEMO_UPI', 'DEMO_CARD'].includes(paymentMethod) && (!demoPaymentsEnabled || paymentCapabilityStatus !== 'ready')) {
      const disabledMsg =
        paymentCapabilityStatus === 'unavailable'
          ? 'Payment configuration could not be verified. Please use Cash on Counter Pickup.'
          : 'Simulated online payment is currently disabled. Please select Cash on Counter Pickup.';
      setPaymentMethod('CASH_ON_PICKUP');
      setError(disabledMsg);
      toast.error(disabledMsg);
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const payload = {
        shopId: cart.shopId,
        items: cart.items,
        orderType,
        paymentMethod,
      };
      const { data: createdOrder } = await axios.post('/api/orders', payload);

      if (['DEMO_UPI', 'DEMO_CARD'].includes(paymentMethod)) {
        setPendingDemoOrder(createdOrder);
        return;
      }

      clearCart();
      toast.success('Pre-order placed! Pay cash at pickup.');
      navigate(`/student/order/${createdOrder._id}`);
    } catch (err) {
      const errMsg =
        err.response?.status === 401
          ? 'Please sign in before placing your pre-order. Your tray is saved.'
          : err.response?.data?.message || 'Unable to place pre-order. Your tray has been preserved — please retry.';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
      setIsProcessingPayment(false);
      isSubmittingRef.current = false;
    }
  };

  const confirmLegacyDemoUpiDirect = async (orderId) => {
    setIsProcessingPayment(true);
    try {
      await axios.post(`/api/orders/${orderId}/demo-payment`, {});
      setPendingDemoOrder(null);
      clearCart();
      toast.success('Pre-order placed with simulated Demo UPI confirmation');
      navigate(`/student/order/${orderId}`);
    } catch (payErr) {
      toast.error(payErr.response?.data?.message || 'Simulated payment confirmation failed.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleSimulatedPayment = () => {
    if (isSubmittingRef.current || loading || isProcessingPayment) return;
    placeOrder();
  };

  const nextStep = () => setStep((s) => Math.min(s + 1, 3));
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        {/* Stepper Header */}
        <div className="pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <Link
            to="/student/cart"
            className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to tray
          </Link>
          <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
            Checkout
          </h1>

          {/* Clean Progress Steps */}
          <div className="flex items-center justify-between relative mt-8 max-w-md mx-auto">
            <div className="absolute left-6 right-6 top-4 h-[2px] bg-[#EBEBEB] -z-0">
              <div
                className="h-full bg-[#E23744] transition-all duration-300"
                style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
              ></div>
            </div>

            {[1, 2, 3].map((num) => (
              <div key={num} className="flex flex-col items-center gap-2 bg-[#FFFFFF] px-3 relative z-10">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-[13px] border transition-colors ${
                    step > num
                      ? 'bg-[#E23744] text-[#FFFFFF] border-[#E23744]'
                      : step === num
                      ? 'bg-[#FFFFFF] text-[#E23744] border-2 border-[#E23744]'
                      : 'bg-[#F7F7F7] text-[#8C8C8C] border-[#EBEBEB]'
                  }`}
                >
                  {step > num ? <Check className="w-4 h-4 stroke-[2.5]" /> : num}
                </div>
                <span className={`text-[12px] font-medium ${step >= num ? 'text-[#222222]' : 'text-[#8C8C8C]'}`}>
                  {num === 1 ? 'Dining' : num === 2 ? 'Payment' : 'Review'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-[#FFF1F2] border border-[#FFE1E4] text-[#C81E2E] p-4 rounded-2xl flex items-start gap-3 text-[13px] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-grow">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-8 space-y-6">
                    <h2 className="font-display font-bold text-[20px] text-[#222222]">
                      How would you like to enjoy your meal?
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setOrderType('TAKEAWAY')}
                        className={`p-5 rounded-2xl border text-left transition-all ${
                          orderType === 'TAKEAWAY'
                            ? 'border-[#E23744] bg-[#FFF1F2]/60'
                            : 'border-[#EBEBEB] bg-[#FFFFFF] hover:bg-[#F7F7F7]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-display font-semibold text-[16px] text-[#222222]">
                            Counter takeaway
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              orderType === 'TAKEAWAY' ? 'border-[#E23744] bg-[#E23744]' : 'border-[#DDDDDD]'
                            }`}
                          >
                            {orderType === 'TAKEAWAY' && <Check className="w-3 h-3 text-[#FFFFFF] stroke-[3]" />}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#6A6A6A] leading-relaxed">
                          Packed in convenient boxes to take back to your hostel or study spot.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOrderType('DINE_IN')}
                        className={`p-5 rounded-2xl border text-left transition-all ${
                          orderType === 'DINE_IN'
                            ? 'border-[#E23744] bg-[#FFF1F2]/60'
                            : 'border-[#EBEBEB] bg-[#FFFFFF] hover:bg-[#F7F7F7]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-display font-semibold text-[16px] text-[#222222]">
                            Dine at canteen
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              orderType === 'DINE_IN' ? 'border-[#E23744] bg-[#E23744]' : 'border-[#DDDDDD]'
                            }`}
                          >
                            {orderType === 'DINE_IN' && <Check className="w-3 h-3 text-[#FFFFFF] stroke-[3]" />}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#6A6A6A] leading-relaxed">
                          Served hot on a tray ready for the campus food court tables.
                        </p>
                      </button>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button type="button" onClick={nextStep} className="btn-primary w-full sm:w-auto px-6 py-3 text-[14px]">
                        Continue to payment
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-8 space-y-6">
                    <h2 className="font-display font-bold text-[20px] text-[#222222]">
                      Choose payment method
                    </h2>

                    <div className="space-y-3">
                      {paymentCapabilityStatus === 'ready' && demoPaymentsEnabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('DEMO_UPI')}
                            className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                              paymentMethod === 'DEMO_UPI'
                                ? 'border-[#E23744] bg-[#FFF1F2]/60'
                                : 'border-[#EBEBEB] bg-[#FFFFFF] hover:bg-[#F7F7F7]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] flex items-center justify-center text-[#E23744] border border-[#EBEBEB] shrink-0">
                                <Smartphone className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[14px] text-[#222222]">Student Demo UPI</p>
                                <p className="text-[12px] text-[#6A6A6A]">Simulated prototype — no real charge</p>
                              </div>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-[#E23744] bg-[#FFF1F2] border border-[#FFE1E4] px-2.5 py-0.5 rounded-full">
                              Demo
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod('DEMO_CARD')}
                            className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                              paymentMethod === 'DEMO_CARD'
                                ? 'border-[#E23744] bg-[#FFF1F2]/60'
                                : 'border-[#EBEBEB] bg-[#FFFFFF] hover:bg-[#F7F7F7]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] flex items-center justify-center text-[#E23744] border border-[#EBEBEB] shrink-0">
                                <CreditCard className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[14px] text-[#222222]">Student Demo Card</p>
                                <p className="text-[12px] text-[#6A6A6A]">Instant simulated outcome — no real card needed</p>
                              </div>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-[#E23744] bg-[#FFF1F2] border border-[#FFE1E4] px-2.5 py-0.5 rounded-full">
                              Demo
                            </span>
                          </button>
                        </>
                      ) : (
                        <div className="p-4 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] text-[13px] text-[#6A6A6A] flex items-start gap-3">
                          <AlertCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-[#222222]">
                              {paymentCapabilityStatus === 'loading'
                                ? 'Checking payment options...'
                                : paymentCapabilityStatus === 'unavailable'
                                ? 'Online Demo UPI temporarily unavailable'
                                : 'Simulated Demo UPI disabled'}
                            </p>
                            <p className="mt-0.5 leading-relaxed">
                              {paymentCapabilityStatus === 'loading'
                                ? 'Verifying available checkout methods with the server.'
                                : 'Cash on Counter Pickup remains available to complete your order.'}
                            </p>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('CASH_ON_PICKUP')}
                        className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          paymentMethod === 'CASH_ON_PICKUP'
                            ? 'border-[#E23744] bg-[#FFF1F2]/60'
                            : 'border-[#EBEBEB] bg-[#FFFFFF] hover:bg-[#F7F7F7]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] flex items-center justify-center text-[#222222] border border-[#EBEBEB]">
                            <Wallet className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold text-[14px] text-[#222222]">Cash on counter pickup</p>
                            <p className="text-[12px] text-[#6A6A6A]">Pay directly when collecting at the counter</p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-[#EBEBEB] flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                      <button type="button" onClick={prevStep} className="btn-secondary w-full sm:w-auto px-5 py-2.5 text-[14px]">
                        Back
                      </button>
                      <button type="button" onClick={nextStep} className="btn-primary w-full sm:w-auto px-6 py-2.5 text-[14px]">
                        Review order
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-8 space-y-6">
                    <h2 className="font-display font-bold text-[20px] text-[#222222]">
                      Confirm your pre-order
                    </h2>

                    <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 text-[14px] space-y-3">
                      <div className="flex justify-between">
                        <span className="text-[#6A6A6A]">Kitchen</span>
                        <span className="font-semibold text-[#222222]">{shopName || 'Campus Food Court'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6A6A6A]">Preference</span>
                        <span className="font-semibold text-[#222222]">
                          {orderType === 'TAKEAWAY' ? 'Counter takeaway' : 'Dine at canteen'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6A6A6A]">Payment</span>
                        <span className="font-semibold text-[#222222]">
                          {paymentMethod === 'DEMO_UPI'
                            ? 'Student Demo UPI'
                            : paymentMethod === 'DEMO_CARD'
                            ? 'Student Demo Card'
                            : 'Cash on pickup'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6A6A6A]">Pickup fee</span>
                        <span className="font-semibold text-[#E23744]">Free</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#EBEBEB] flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                      <button type="button" onClick={prevStep} className="btn-secondary w-full sm:w-auto px-5 py-3 text-[14px]">
                        Back
                      </button>

                      <button
                        type="button"
                        onClick={handleSimulatedPayment}
                        disabled={loading || isProcessingPayment || paymentCapabilityStatus === 'loading'}
                        className="btn-primary w-full sm:w-auto px-7 py-3 text-[14px]"
                      >
                        {isProcessingPayment
                          ? 'Processing demo payment...'
                          : loading
                          ? 'Placing order...'
                          : `Place pre-order · ₹${cartTotal}`}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Side Summary */}
          <div className="lg:w-72 shrink-0">
            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-5 sticky top-24 space-y-4">
              <h3 className="font-display font-semibold text-[15px] text-[#222222]">
                Your items ({cart.items.length})
              </h3>

              <div className="space-y-2 max-h-48 overflow-y-auto text-[13px] pr-1">
                {cart.items.map((i) => (
                  <div key={i.menuItemId} className="flex justify-between py-1.5 border-b border-[#EBEBEB] last:border-b-0">
                    <span className="text-[#6A6A6A]">{i.quantity}× {i.name}</span>
                    <span className="font-semibold text-[#222222] tabular-nums">₹{i.subtotal}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#EBEBEB] flex justify-between items-center">
                <span className="font-medium text-[14px] text-[#6A6A6A]">Total due</span>
                <span className="font-display font-bold text-[20px] text-[#222222] tabular-nums">₹{cartTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <UnifiedDemoPaymentModal
        isOpen={Boolean(pendingDemoOrder)}
        module="SKIP_THE_QUEUE"
        orderId={pendingDemoOrder?._id}
        orderNumber={pendingDemoOrder?.orderNumber}
        method={paymentMethod === 'DEMO_CARD' ? 'DEMO_CARD' : 'DEMO_UPI'}
        subtotalLabel={`₹${Number(pendingDemoOrder?.subtotal ?? cartTotal).toFixed(2)}`}
        feeLabel="₹0.00"
        totalLabel={`₹${Number(pendingDemoOrder?.total ?? cartTotal).toFixed(2)}`}
        items={(pendingDemoOrder?.items || cart.items).map((it) => ({
          name: it.name,
          quantity: it.quantity,
          priceLabel: `₹${it.subtotal}`,
        }))}
        onSuccess={() => {
          const id = pendingDemoOrder?._id;
          setPendingDemoOrder(null);
          clearCart();
          navigate(`/student/order/${id}`);
        }}
        onQuickUpiConfirm={
          paymentMethod === 'DEMO_UPI' && pendingDemoOrder?._id
            ? () => confirmLegacyDemoUpiDirect(pendingDemoOrder._id)
            : undefined
        }
        onClose={() => {
          const id = pendingDemoOrder?._id;
          setPendingDemoOrder(null);
          if (id) {
            clearCart();
            toast('Order saved as pending payment. You can view it in Orders.');
            navigate(`/student/order/${id}`);
          }
        }}
      />
    </div>
  );
};

export default Checkout;
