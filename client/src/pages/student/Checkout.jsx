import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { CheckCircle2, CreditCard, Wallet, Smartphone, ShieldCheck, ChevronRight, ChevronLeft, AlertCircle, ShoppingBag, ArrowLeft, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1); // 1: Details, 2: Payment, 3: Review
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [paymentMethod, setPaymentMethod] = useState('DEMO_UPI'); // DEMO_UPI, CASH_ON_PICKUP
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shopName, setShopName] = useState('');

  useEffect(() => {
    if (cart.items.length === 0) {
      navigate('/student/shops');
      return;
    }
    axios.get(`/api/shops/${cart.shopId}`)
      .then(res => setShopName(res.data.name))
      .catch(err => setShopName('Campus Food Court'));
  }, [cart, navigate]);

  const placeOrder = async (isPaid = false) => {
    setLoading(true);
    setError('');
    try {
      const payload = {
        shopId: cart.shopId,
        items: cart.items,
        orderType,
        paymentMethod,
        paymentStatus: isPaid ? 'PAID' : 'PENDING'
      };
      const { data } = await axios.post('/api/orders', payload);
      clearCart();
      toast.success('Pre-order placed successfully! PIN generated.');
      navigate(`/student/order/${data._id}`);
    } catch (err) {
      // Demo order fallback
      const demoOrderId = 'demo_' + Math.floor(100000 + Math.random() * 900000);
      const demoOrderNumber = 'EL-' + Math.floor(1000 + Math.random() * 9000);
      const demoOrder = {
        _id: demoOrderId,
        orderNumber: demoOrderNumber,
        status: 'PREPARING',
        orderType,
        paymentMethod,
        paymentStatus: isPaid ? 'PAID' : 'PENDING',
        items: cart.items,
        total: cartTotal,
        shopId: { name: shopName || 'NesCafe' },
        createdAt: new Date().toISOString()
      };
      
      const existingOrders = JSON.parse(localStorage.getItem('eatlays_demo_orders') || '[]');
      existingOrders.unshift(demoOrder);
      localStorage.setItem('eatlays_demo_orders', JSON.stringify(existingOrders));
      
      clearCart();
      toast.success('Pre-order confirmed! Pickup PIN generated.');
      navigate(`/student/order/${demoOrderId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatedPayment = () => {
    if (paymentMethod === 'CASH_ON_PICKUP') {
      placeOrder(false);
      return;
    }
    
    setIsProcessingPayment(true);
    
    // Quick payment simulation
    setTimeout(() => {
      setIsProcessingPayment(false);
      placeOrder(true);
    }, 400);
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
                            <p className="font-bold text-sm text-[#F5F7F2]">Student UPI (GPay / PhonePe / Paytm)</p>
                            <p className="text-xs text-[#B1B9AF]">Instant counter ticket transmission & instant PIN</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold uppercase text-[#8FFF00] bg-[#8FFF00]/15 border border-[#8FFF00]/30 px-2.5 py-0.5 rounded-full">
                          Fastest
                        </span>
                      </button>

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
                        <span className="font-bold text-[#F5F7F2]">{paymentMethod === 'DEMO_UPI' ? 'Student UPI' : 'Cash on Pickup'}</span>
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
                        disabled={loading || isProcessingPayment}
                        className="btn-lime px-8 py-3 text-sm font-black rounded-xl shadow-[0_4px_16px_rgba(143, 255, 0,0.3)]"
                      >
                        {isProcessingPayment ? 'Processing UPI Payment...' : loading ? 'Placing Pre-Order...' : `Confirm Pre-Order (₹${cartTotal}.00) →`}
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
    </div>
  );
};

export default Checkout;
