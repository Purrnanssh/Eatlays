import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { CheckCircle2, CreditCard, Wallet, Smartphone, ShieldCheck, ChevronRight, ChevronLeft, AlertCircle, ShoppingBag, ArrowLeft, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import UnifiedDemoPaymentModal from '../../components/payments/UnifiedDemoPaymentModal';

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1); // 1: Details, 2: Payment, 3: Review
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_PICKUP'); // CASH_ON_PICKUP default until capabilities confirm DEMO_UPI
  const [demoPaymentsEnabled, setDemoPaymentsEnabled] = useState(false);
  const [paymentCapabilityStatus, setPaymentCapabilityStatus] = useState('loading'); // loading | ready | unavailable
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
      return () => { isMounted = false; };
    }
    axios.get(`/api/shops/${cart.shopId}`)
      .then((res) => {
        if (isMounted) setShopName(res.data.name);
      })
      .catch(() => {
        if (isMounted) setShopName('Campus Food Court');
      });

    axios.get('/api/orders/config')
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
      toast.success('Pre-order placed successfully! Pay cash on pickup.');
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
      toast.success('Pre-order placed with simulated DEMO UPI confirmation!');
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

  const nextStep = () => setStep(s => Math.min(s + 1, 3));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Stepper Header */}
        <div className="pb-6 border-b border-[#263323]">
          <Link
            to="/student/cart"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Tray
          </Link>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
            Checkout & Counter Pickup
          </h1>
          
          {/* Progress Steps */}
          <div className="flex items-center justify-between relative mt-8 max-w-md mx-auto">
            <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-[#151F15] -z-10 -translate-y-1/2">
              <div 
                className="h-full bg-[#8FFF00] transition-all duration-300"
                style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
              ></div>
            </div>
            
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex flex-col items-center gap-1.5 bg-[#050705] px-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs border transition-all ${
                  step > num ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_12px_rgba(143, 255, 0,0.4)]' : 
                  step === num ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_15px_rgba(143, 255, 0,0.5)] scale-110' : 
                  'bg-[#101710] text-[#929B90] border-[#263323]'
                }`}>
                  {step > num ? <CheckCircle2 className="w-4 h-4" /> : num}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${step >= num ? 'text-[#F5F7F2]' : 'text-[#929B90]'}`}>
                  {num === 1 ? 'Dining' : num === 2 ? 'Payment' : 'Review'}
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {error && (
          <div className="bg-[#101710] border border-[#FF5555]/40 text-[#FF5555] p-4 rounded-2xl flex items-start gap-3 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-grow">
            <AnimatePresence mode="wait">
              {/* STEP 1: DINING PREFERENCE */}
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-xl">
                    <h2 className="font-display font-bold text-xl text-[#F5F7F2] mb-5">
                      Pickup / Dining Preference
                    </h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button 
                        type="button"
                        onClick={() => setOrderType('TAKEAWAY')}
                        className={`p-5 rounded-2xl border text-left transition-all ${
                          orderType === 'TAKEAWAY' 
                            ? 'border-[#8FFF00] bg-[#151F15] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]' 
                            : 'border-[#263323] bg-[#101710] hover:border-[#1B261B]'
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            orderType === 'TAKEAWAY' ? 'bg-[#8FFF00] text-[#050705]' : 'bg-[#151F15] text-[#929B90]'
                          }`}>
                            01
                          </span>
                          <span className="font-display font-bold text-base text-[#F5F7F2]">Counter Takeaway</span>
                        </div>
                        <p className="text-xs text-[#B1B9AF] font-normal leading-relaxed">
                          Pack dishes in eco-friendly meal boxes to eat back at your hostel or lecture hall.
                        </p>
                      </button>

                      <button 
                        type="button"
                        onClick={() => setOrderType('DINE_IN')}
                        className={`p-5 rounded-2xl border text-left transition-all ${
                          orderType === 'DINE_IN' 
                            ? 'border-[#8FFF00] bg-[#151F15] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]' 
                            : 'border-[#263323] bg-[#101710] hover:border-[#1B261B]'
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            orderType === 'DINE_IN' ? 'bg-[#8FFF00] text-[#050705]' : 'bg-[#151F15] text-[#929B90]'
                          }`}>
                            02
                          </span>
                          <span className="font-display font-bold text-base text-[#F5F7F2]">Dine At Canteen</span>
                        </div>
                        <p className="text-xs text-[#B1B9AF] font-normal leading-relaxed">
                          Serve hot on a cafeteria tray to eat at the campus food court tables.
                        </p>
                      </button>
                    </div>

                    <div className="mt-8 flex justify-end">
                      <button 
                        type="button" 
                        onClick={nextStep}
                        className="btn-lime px-6 py-2.5 text-xs font-bold rounded-xl shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]"
                      >
                        Next: Payment Method →
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: PAYMENT METHOD */}
              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                    <h2 className="font-display font-bold text-xl text-[#F5F7F2]">
                      Select Payment Method
                    </h2>
                    
                    <div className="space-y-3.5">
                      {paymentCapabilityStatus === 'ready' && demoPaymentsEnabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('DEMO_UPI')}
                            className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                              paymentMethod === 'DEMO_UPI'
                                ? 'border-[#8FFF00] bg-[#151F15] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]'
                                : 'border-[#263323] bg-[#101710] hover:border-[#1B261B]'
                            }`}
                          >
                            <div className="flex items-center gap-3.5">
                              <div className="w-10 h-10 rounded-xl bg-[#151F15] flex items-center justify-center text-[#8FFF00] border border-[#1B261B]">
                                <Smartphone className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm text-[#F5F7F2]">Student Demo UPI (Simulated Prototype)</p>
                                <p className="text-xs text-[#B1B9AF]">DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED</p>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold uppercase text-[#8FFF00] bg-[#8FFF00]/15 border border-[#8FFF00]/30 px-2.5 py-0.5 rounded-full">
                              DEMO
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod('DEMO_CARD')}
                            className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                              paymentMethod === 'DEMO_CARD'
                                ? 'border-[#8FFF00] bg-[#151F15] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]'
                                : 'border-[#263323] bg-[#101710] hover:border-[#1B261B]'
                            }`}
                          >
                            <div className="flex items-center gap-3.5">
                              <div className="w-10 h-10 rounded-xl bg-[#151F15] flex items-center justify-center text-[#8FFF00] border border-[#1B261B]">
                                <CreditCard className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm text-[#F5F7F2]">Student Demo Card (Simulated Prototype)</p>
                                <p className="text-xs text-[#B1B9AF]">Instant card outcome simulation — no real card details collected</p>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold uppercase text-[#8FFF00] bg-[#8FFF00]/15 border border-[#8FFF00]/30 px-2.5 py-0.5 rounded-full">
                              DEMO
                            </span>
                          </button>
                        </>
                      ) : (
                        <div className="p-4 rounded-2xl border border-[#263323] bg-[#151F15] text-xs text-[#B1B9AF] flex items-start gap-3">
                          <AlertCircle className="w-4 h-4 text-[#8FFF00] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-[#F5F7F2]">
                              {paymentCapabilityStatus === 'loading'
                                ? 'Checking payment options...'
                                : paymentCapabilityStatus === 'unavailable'
                                ? 'Online Demo UPI Temporarily Unavailable'
                                : 'Simulated Demo UPI Disabled'}
                            </p>
                            <p className="mt-0.5 leading-relaxed">
                              {paymentCapabilityStatus === 'loading'
                                ? 'Verifying available checkout methods with the server.'
                                : paymentCapabilityStatus === 'unavailable'
                                ? 'Could not confirm online payment availability. Cash on Counter Pickup remains available.'
                                : 'Simulated online UPI payment is currently turned off by server configuration. Complete your order using Cash on Counter Pickup.'}
                            </p>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('CASH_ON_PICKUP')}
                        className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          paymentMethod === 'CASH_ON_PICKUP'
                            ? 'border-[#8FFF00] bg-[#151F15] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]'
                            : 'border-[#263323] bg-[#101710] hover:border-[#1B261B]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-[#151F15] flex items-center justify-center text-[#8FFF00] border border-[#1B261B]">
                            <Wallet className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-sm text-[#F5F7F2]">Cash on Counter Pickup</p>
                            <p className="text-xs text-[#B1B9AF]">Pay cash directly when collecting at the fast counter</p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="mt-8 flex justify-between pt-4 border-t border-[#263323]">
                      <button 
                        type="button" 
                        onClick={prevStep}
                        className="btn-secondary px-5 py-2 text-xs font-bold rounded-xl"
                      >
                        ← Back
                      </button>
                      <button 
                        type="button" 
                        onClick={nextStep}
                        className="btn-lime px-6 py-2.5 text-xs font-bold rounded-xl shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]"
                      >
                        Next: Final Review →
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: REVIEW & CONFIRM */}
              {step === 3 && (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
                    <h2 className="font-display font-bold text-xl text-[#F5F7F2]">
                      Review Pre-Order & Generate Token
                    </h2>

                    <div className="bg-[#151F15] border border-[#1B261B] rounded-2xl p-5 text-xs space-y-3">
                      <div className="flex justify-between">
                        <span className="text-[#B1B9AF]">Canteen Outlet:</span>
                        <span className="font-bold text-[#F5F7F2]">{shopName || 'Campus Food Court'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#B1B9AF]">Dining Preference:</span>
                        <span className="font-bold text-[#8FFF00]">{orderType === 'TAKEAWAY' ? 'Counter Takeaway' : 'Dine In Food Court'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#B1B9AF]">Payment Mode:</span>
                        <span className="font-bold text-[#F5F7F2]">
                          {paymentMethod === 'DEMO_UPI'
                            ? 'Student Demo UPI (Simulated)'
                            : paymentMethod === 'DEMO_CARD'
                              ? 'Student Demo Card (Simulated)'
                              : 'Cash on Pickup'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#B1B9AF]">Service & Packing Fee:</span>
                        <span className="font-bold text-[#8FFF00]">₹0.00 (Zero Surcharge)</span>
                      </div>
                    </div>

                    <div className="flex justify-between pt-4 border-t border-[#263323]">
                      <button 
                        type="button" 
                        onClick={prevStep}
                        className="btn-secondary px-5 py-2 text-xs font-bold rounded-xl"
                      >
                        ← Back
                      </button>
                      
                      <button 
                        type="button"
                        onClick={handleSimulatedPayment}
                        disabled={loading || isProcessingPayment || paymentCapabilityStatus === 'loading'}
                        className="btn-lime px-8 py-3 text-sm font-black rounded-xl shadow-[0_4px_16px_rgba(143, 255, 0,0.3)] disabled:opacity-50"
                      >
                        {isProcessingPayment ? 'Processing Demo UPI Payment...' : loading ? 'Placing Pre-Order...' : `Confirm Pre-Order (₹${cartTotal}.00) →`}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sticky Side Summary */}
          <div className="lg:w-72 shrink-0">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-5 shadow-xl sticky top-24 space-y-3">
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#929B90]">
                Order Items ({cart.items.length})
              </h3>

              <div className="space-y-2 max-h-48 overflow-y-auto text-xs pr-1">
                {cart.items.map((i) => (
                  <div key={i.menuItemId} className="flex justify-between py-1.5 border-b border-[#263323]/50">
                    <span className="text-[#B1B9AF]">{i.quantity}x {i.name}</span>
                    <span className="font-mono font-bold text-[#8FFF00]">₹{i.subtotal}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#263323] flex justify-between items-center text-sm">
                <span className="font-bold text-[#B1B9AF]">Total Due</span>
                <span className="font-display font-black text-xl text-[#8FFF00]">₹{cartTotal}.00</span>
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
