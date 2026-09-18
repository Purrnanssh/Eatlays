import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { CheckCircle2, CreditCard, Wallet, Smartphone, ShieldCheck, ChevronRight, ChevronLeft, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1); // 1: Details, 2: Payment, 3: Review
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [paymentMethod, setPaymentMethod] = useState('DEMO_UPI'); // DEMO_UPI, DEMO_CARD, CASH_ON_PICKUP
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
      .catch(err => console.error(err));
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
      toast.success('Order placed successfully!');
      navigate(`/student/order/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
      setLoading(false);
    }
  };

  const handleSimulatedPayment = () => {
    if (paymentMethod === 'CASH_ON_PICKUP') {
      placeOrder(false);
      return;
    }
    
    setIsProcessingPayment(true);
    
    // Simulate payment delay
    setTimeout(() => {
      setIsProcessingPayment(false);
      placeOrder(true);
    }, 2000);
  };

  const nextStep = () => setStep(s => Math.min(s + 1, 3));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pb-32 lg:pb-8">
      {/* Stepper Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-text-primary mb-6">Checkout</h1>
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-gray-200 -z-10 -translate-y-1/2"></div>
          
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex flex-col items-center gap-2 bg-background px-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 ${
                step > num ? 'bg-success text-white' : 
                step === num ? 'bg-primary text-white shadow-lg shadow-primary/30' : 
                'bg-gray-100 text-gray-400'
              }`}>
                {step > num ? <CheckCircle2 className="w-5 h-5" /> : num}
              </div>
              <span className={`text-xs font-bold uppercase tracking-wider ${step >= num ? 'text-text-primary' : 'text-gray-400'}`}>
                {num === 1 ? 'Details' : num === 2 ? 'Payment' : 'Review'}
              </span>
            </div>
          ))}
        </div>
      </div>
      
      {error && (
        <div className="bg-error/10 border border-error/20 text-error p-4 rounded-xl mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8 relative">
        <div className="flex-grow min-w-0">
          <AnimatePresence mode="wait">
            {/* STEP 1: ORDER DETAILS */}
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="card p-6 md:p-8 border-t-4 border-t-primary">
                  <h2 className="text-2xl font-bold mb-6 text-text-primary">Dining Preference</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <button 
                      type="button"
                      onClick={() => setOrderType('TAKEAWAY')}
                      className={`p-5 rounded-2xl border-2 text-left transition-all duration-300 relative overflow-hidden ${orderType === 'TAKEAWAY' ? 'border-primary bg-blue-50/50 ring-4 ring-primary/10' : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'}`}
                    >
                      {orderType === 'TAKEAWAY' && <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 rounded-bl-full"></div>}
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${orderType === 'TAKEAWAY' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-gray-100 text-gray-400'}`}>
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <div className={`font-bold text-lg mb-1 ${orderType === 'TAKEAWAY' ? 'text-primary-dark' : 'text-gray-700'}`}>Takeaway</div>
                          <div className="text-sm text-text-secondary">Pack in a box to go</div>
                        </div>
                      </div>
                    </button>
                    
                    <button 
                      type="button"
                      onClick={() => setOrderType('DINE_IN')}
                      className={`p-5 rounded-2xl border-2 text-left transition-all duration-300 relative overflow-hidden ${orderType === 'DINE_IN' ? 'border-primary bg-blue-50/50 ring-4 ring-primary/10' : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'}`}
                    >
                      {orderType === 'DINE_IN' && <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 rounded-bl-full"></div>}
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${orderType === 'DINE_IN' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-gray-100 text-gray-400'}`}>
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <div className={`font-bold text-lg mb-1 ${orderType === 'DINE_IN' ? 'text-primary-dark' : 'text-gray-700'}`}>Dine-In</div>
                          <div className="text-sm text-text-secondary">Eat at the food court</div>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: PAYMENT METHOD */}
            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="card p-6 md:p-8 border-t-4 border-t-primary relative overflow-hidden">
                  <div className="absolute top-4 right-4 bg-warning/10 text-warning px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border border-warning/20">
                    <ShieldCheck className="w-4 h-4" /> SIMULATED PAYMENT
                  </div>
                  
                  <h2 className="text-2xl font-bold mb-2 text-text-primary">Payment Method</h2>
                  <p className="text-text-secondary mb-8">Select how you want to pay. <span className="font-medium text-text-primary">Note: No real money is charged.</span></p>
                  
                  <div className="space-y-4">
                    {[
                      { id: 'DEMO_UPI', icon: Smartphone, title: 'Demo UPI', desc: 'Simulate a UPI transaction (Google Pay, PhonePe)' },
                      { id: 'DEMO_CARD', icon: CreditCard, title: 'Demo Card', desc: 'Simulate a mock credit/debit card payment' },
                      { id: 'CASH_ON_PICKUP', icon: Wallet, title: 'Pay on Pickup', desc: 'Pay directly at the counter when you collect' }
                    ].map(method => (
                      <button 
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`w-full p-5 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-200 ${
                          paymentMethod === method.id 
                            ? 'border-primary bg-blue-50/30 ring-4 ring-primary/5' 
                            : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          paymentMethod === method.id ? 'border-primary' : 'border-gray-300'
                        }`}>
                          {paymentMethod === method.id && <div className="w-3 h-3 bg-primary rounded-full" />}
                        </div>
                        
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          paymentMethod === method.id ? 'bg-primary text-white shadow-md' : 'bg-white border border-gray-200 text-gray-500'
                        }`}>
                          <method.icon className="w-6 h-6" />
                        </div>
                        
                        <div>
                          <div className={`font-bold text-lg mb-0.5 ${paymentMethod === method.id ? 'text-primary-dark' : 'text-gray-800'}`}>{method.title}</div>
                          <div className="text-sm text-text-secondary">{method.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 3: REVIEW */}
            {step === 3 && (
              <motion.div 
                key="step3"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="card p-6 md:p-8 border-t-4 border-t-primary">
                  <h2 className="text-2xl font-bold mb-6 text-text-primary">Review & Confirm</h2>
                  
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 mb-8 space-y-6">
                    <div className="flex justify-between items-start border-b border-gray-200 pb-4">
                      <div>
                        <p className="text-sm text-text-secondary font-medium mb-1">Ordering from</p>
                        <p className="text-lg font-bold text-text-primary">{shopName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-text-secondary font-medium mb-1">Order Type</p>
                        <p className="font-bold text-text-primary bg-white px-3 py-1 rounded-lg border border-gray-200 shadow-sm inline-block">
                          {orderType === 'TAKEAWAY' ? '📦 Takeaway' : '🍽️ Dine-In'}
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <p className="text-sm text-text-secondary font-medium">Payment Method</p>
                        <button onClick={() => setStep(2)} className="text-primary text-sm font-bold hover:underline">Change</button>
                      </div>
                      <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                        {paymentMethod === 'DEMO_UPI' && <Smartphone className="text-primary w-5 h-5" />}
                        {paymentMethod === 'DEMO_CARD' && <CreditCard className="text-primary w-5 h-5" />}
                        {paymentMethod === 'CASH_ON_PICKUP' && <Wallet className="text-primary w-5 h-5" />}
                        <span className="font-bold text-gray-800">
                          {paymentMethod === 'DEMO_UPI' ? 'Demo UPI (Google Pay / PhonePe)' : 
                           paymentMethod === 'DEMO_CARD' ? 'Demo Card Payment' : 
                           'Pay on Pickup'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isProcessingPayment && (
                    <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-2xl">
                      <div className="w-16 h-16 border-4 border-gray-200 border-t-primary rounded-full animate-spin mb-6 shadow-lg"></div>
                      <h3 className="text-xl font-bold text-text-primary mb-2">Processing Demo Payment...</h3>
                      <p className="text-text-secondary">Please don't close this window</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="mt-8 flex items-center justify-between">
            {step > 1 ? (
              <button onClick={prevStep} disabled={isProcessingPayment} className="btn-outline px-6 flex items-center gap-2 rounded-xl font-bold hover:bg-gray-100 disabled:opacity-50">
                <ChevronLeft className="w-5 h-5" /> Back
              </button>
            ) : <div></div>}
            
            {step < 3 ? (
              <button onClick={nextStep} className="btn-primary px-8 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-transform">
                Continue to {step === 1 ? 'Payment' : 'Review'} <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button 
                onClick={handleSimulatedPayment}
                disabled={loading || isProcessingPayment}
                className="btn-primary px-8 rounded-xl font-bold flex items-center gap-2 shadow-xl shadow-primary/30 hover:-translate-y-0.5 transition-transform min-w-[200px] justify-center"
              >
                {loading || isProcessingPayment ? 'Processing...' : (paymentMethod === 'CASH_ON_PICKUP' ? 'Place Order' : 'Pay & Place Order')}
              </button>
            )}
          </div>
        </div>

        {/* Sticky Cart Summary */}
        <div className="lg:w-80 flex-shrink-0 mt-10 lg:mt-0">
          <div className="card p-0 sticky top-8 border-primary/10 shadow-xl shadow-blue-900/5">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h3 className="font-bold text-lg text-text-primary">Order Summary</h3>
            </div>
            
            <div className="p-5">
              <div className="space-y-4 mb-6 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {cart.items.map(item => (
                  <div key={item.menuItemId} className="flex justify-between text-sm items-start gap-2">
                    <div className="flex-1">
                      <span className="font-bold text-text-primary mr-2">{item.quantity}x</span> 
                      <span className="text-text-secondary leading-tight">{item.name}</span>
                    </div>
                    <span className="font-bold text-text-primary">₹{item.subtotal}</span>
                  </div>
                ))}
              </div>
              
              <div className="border-t border-gray-100 pt-5">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-text-secondary text-sm">Subtotal</span>
                  <span className="font-medium">₹{cartTotal}</span>
                </div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-text-secondary text-sm">Taxes & Fees</span>
                  <span className="font-medium text-success">Included</span>
                </div>
                <div className="flex justify-between items-center border-t border-dashed border-gray-200 pt-4 mt-2">
                  <span className="text-lg font-bold text-text-primary">Total Pay</span>
                  <span className="text-2xl font-extrabold text-primary">₹{cartTotal}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
