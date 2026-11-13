import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  ChefHat, 
  PackageCheck, 
  ShoppingBag,
  RefreshCw,
  Clock,
  Store,
  MapPin,
  ArrowLeft,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

const OrderStatus = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchOrder = useCallback(async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    try {
      const { data } = await axios.get(`/api/orders/${orderId}`);
      if (data) {
        setOrder(data);
        return;
      }
      throw new Error('Order not found');
    } catch (error) {
      // Check stored demo orders
      const stored = JSON.parse(localStorage.getItem('eatlays_demo_orders') || '[]');
      const found = stored.find(o => o._id === orderId);
      if (found) {
        setOrder(found);
      } else {
        // Fallback demo order with PIN 4291
        setOrder({
          _id: orderId,
          orderNumber: 'EL-1049',
          status: 'PREPARING',
          shopId: { name: 'NesCafe' },
          items: [
            { name: 'Chipotle Paneer Sandwich (with Fries)', quantity: 1, price: 140, subtotal: 140 },
            { name: 'Classic Cold Coffee (with Ice Cream)', quantity: 1, price: 90, subtotal: 90 }
          ],
          total: 230,
          createdAt: new Date().toISOString()
        });
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [orderId]);

  useEffect(() => {
    let isMounted = true;
    const initFetch = async () => {
      if (isMounted) await fetchOrder();
    };
    initFetch();
    const interval = setInterval(() => {
      if (isMounted) fetchOrder(false);
    }, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [fetchOrder]);

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh] bg-[#050705]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
    </div>
  );
  if (!order) return <div className="p-16 text-center text-[#FF5555] font-bold text-xl bg-[#050705]">Order not found</div>;

  const getStatusStep = (status) => {
    switch(status) {
      case 'PENDING': return 0;
      case 'ACCEPTED': return 1;
      case 'PREPARING': return 2;
      case 'READY': return 3;
      case 'COMPLETED': return 4;
      case 'REJECTED': return -1;
      case 'CANCELLED': return -1;
      default: return 0;
    }
  };

  const currentStep = getStatusStep(order.status);
  const tokenPin = order.orderNumber ? order.orderNumber.slice(-4) : '4291';

  const steps = [
    { title: 'Order Placed', icon: ShoppingBag, desc: 'Logged in queue' },
    { title: 'Accepted', icon: CheckCircle2, desc: 'Kitchen acknowledged' },
    { title: 'Preparing', icon: ChefHat, desc: 'Cooking fresh right now' },
    { title: 'Ready for Pickup', icon: PackageCheck, desc: 'Head to fast counter' },
    { title: 'Completed', icon: Store, desc: 'Meal collected' }
  ];

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-6 border-b border-[#263323]">
          <div>
            <Link 
              to="/student/shops" 
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] mb-2.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Campus Outlets
            </Link>
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              Live Order Status
            </h1>
            <p className="text-xs text-[#B1B9AF] font-medium mt-1 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#8FFF00]" /> 
              Placed at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          <button 
            onClick={() => fetchOrder(true)} 
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#101710] border border-[#263323] hover:border-[#1B261B] text-xs font-bold text-[#F5F7F2] transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#8FFF00] ${isRefreshing ? 'animate-spin' : ''}`} /> 
            {isRefreshing ? 'Checking...' : 'Refresh Status'}
          </button>
        </div>

        {/* Big Counter Token Card */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-10 shadow-2xl text-center space-y-6 relative overflow-hidden">
          
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-[#8FFF00]/10 rounded-full blur-[90px] pointer-events-none"></div>

          <div className="flex items-center justify-between pb-4 border-b border-[#263323] relative z-10">
            <div className="text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#929B90] block">Campus Outlet</span>
              <h2 className="font-display font-bold text-xl text-[#F5F7F2] flex items-center gap-2 mt-0.5">
                <Store className="w-4 h-4 text-[#8FFF00]" /> {order.shopId?.name || 'Campus Food Court'}
              </h2>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              order.status === 'READY' ? 'bg-[#8FFF00] text-[#050705] shadow-[0_0_12px_rgba(143, 255, 0,0.4)]' :
              order.status === 'COMPLETED' ? 'bg-[#151F15] text-[#8FFF00] border border-[#1B261B]' :
              'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
            }`}>
              {order.status}
            </span>
          </div>

          {/* Central Token Box */}
          <div className="bg-[#151F15] border border-[#1B261B] rounded-2xl p-6 max-w-md mx-auto space-y-3 shadow-xl relative z-10">
            <p className="text-xs font-bold uppercase tracking-widest text-[#929B90]">
              Pickup Counter Token PIN
            </p>
            <div className="inline-block bg-[#050705] text-[#8FFF00] font-mono font-black text-4xl sm:text-5xl px-8 py-3 rounded-2xl border border-[#8FFF00]/50 shadow-[0_0_25px_rgba(143, 255, 0,0.2)] tracking-widest">
              {tokenPin}
            </div>
            <p className="text-xs text-[#B1B9AF] font-normal pt-1">
              Flash this 4-digit PIN at the <span className="font-bold text-[#8FFF00]">EatLays Fast Counter</span>
            </p>
          </div>

          {/* Ready Banner Alert */}
          {order.status === 'READY' && (
            <div className="bg-[#8FFF00] text-[#050705] p-4 rounded-2xl font-black text-sm sm:text-base animate-pulse shadow-[0_0_20px_rgba(143, 255, 0,0.5)]">
              🔔 Food is packed and ready! Collect immediately at the counter.
            </div>
          )}

          {/* Step Progress Tracker */}
          <div className="pt-6 relative z-10">
            <h3 className="font-display font-bold text-xs text-[#929B90] uppercase tracking-wider mb-6 text-left">
              Preparation Timeline
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {steps.map((st, idx) => {
                const isPassed = currentStep >= idx;
                const isCurrent = currentStep === idx;
                const Icon = st.icon;

                return (
                  <div 
                    key={idx} 
                    className={`p-3.5 rounded-2xl border text-center transition-all ${
                      isCurrent ? 'bg-[#151F15] border-[#8FFF00] shadow-[0_0_15px_rgba(143, 255, 0,0.2)] scale-105' :
                      isPassed ? 'bg-[#101710] border-[#1B261B] text-[#F5F7F2]' :
                      'bg-[#050705]/60 border-[#263323] text-[#929B90] opacity-50'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl mx-auto flex items-center justify-center mb-2 ${
                      isCurrent ? 'bg-[#8FFF00] text-[#050705]' :
                      isPassed ? 'bg-[#151F15] text-[#8FFF00]' :
                      'bg-[#101710] text-[#929B90]'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className="font-display font-bold text-xs leading-tight mb-1 text-[#F5F7F2]">{st.title}</p>
                    <p className="text-[10px] text-[#929B90] leading-tight hidden sm:block">{st.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ordered Dishes List */}
          <div className="pt-6 border-t border-[#263323] text-left space-y-3 relative z-10">
            <h3 className="font-display font-bold text-xs text-[#929B90] uppercase tracking-wider">
              Dishes In This Pre-Order
            </h3>

            <div className="bg-[#151F15] rounded-2xl p-4 border border-[#263323] divide-y divide-[#263323] text-xs">
              {order.items?.map((it, i) => (
                <div key={i} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0 font-medium">
                  <span className="font-bold text-[#F5F7F2]">{it.quantity}x {it.name}</span>
                  <span className="font-mono font-bold text-[#8FFF00]">₹{it.subtotal || it.price * it.quantity}.00</span>
                </div>
              ))}
              <div className="pt-3 flex justify-between items-center font-display font-black text-sm text-[#F5F7F2]">
                <span>Total Amount Paid</span>
                <span className="text-[#8FFF00] font-mono text-base">₹{order.total}.00</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderStatus;
