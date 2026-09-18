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
  CreditCard,
  ChevronLeft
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
      setOrder(data);
    } catch (error) {
      console.error(error);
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
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );
  if (!order) return <div className="p-12 text-center text-error font-bold text-xl">Order not found</div>;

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
  const isErrorState = currentStep === -1;

  const steps = [
    { title: 'Placed', icon: ShoppingBag, desc: 'Waiting for vendor' },
    { title: 'Accepted', icon: CheckCircle2, desc: 'Vendor confirmed' },
    { title: 'Preparing', icon: ChefHat, desc: 'Cooking in progress' },
    { title: 'Ready', icon: PackageCheck, desc: 'Ready for pickup' },
    { title: 'Completed', icon: Store, desc: 'Order picked up' }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-100 pb-6">
        <div>
          <Link to="/student/shops" className="text-text-secondary hover:text-primary flex items-center gap-1 text-sm font-bold mb-4 w-fit">
            <ChevronLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl font-extrabold text-text-primary">Order Status</h1>
          <p className="text-text-secondary mt-1 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Placed at {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          </p>
        </div>
        <button 
          onClick={() => fetchOrder(true)} 
          className="flex items-center text-sm font-bold bg-white text-primary hover:bg-blue-50 border border-blue-100 px-4 py-2.5 rounded-xl transition shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} /> 
          {isRefreshing ? 'Updating...' : 'Refresh Status'}
        </button>
      </div>

      {isErrorState ? (
        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="card p-10 bg-error/5 border-error/20 text-center mb-10 shadow-lg">
          <div className="w-20 h-20 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </div>
          <h2 className="text-3xl font-bold text-error mb-3">Order {order.status}</h2>
          <p className="text-error/80 font-medium text-lg">Unfortunately, this order cannot be fulfilled.</p>
        </motion.div>
      ) : order.status === 'COMPLETED' ? (
        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="card p-10 bg-success/5 border-success/20 text-center mb-10 shadow-lg">
          <div className="w-24 h-24 bg-success text-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-success/30">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h2 className="text-4xl font-extrabold text-success-dark mb-3">Enjoy your meal!</h2>
          <p className="text-success/80 font-bold text-lg">This order has been completed and collected.</p>
        </motion.div>
      ) : (
        <div className="card p-8 md:p-12 mb-10 shadow-xl shadow-blue-900/5 relative overflow-hidden">
          {order.status === 'READY' && (
             <motion.div 
               initial={{ y: -50, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               className="bg-food-accent text-white p-6 md:p-8 rounded-2xl mb-12 text-center shadow-2xl shadow-orange-500/40 relative overflow-hidden"
             >
               <div className="absolute top-0 left-0 w-full h-full bg-white/10 skew-x-12 translate-x-[-150%] animate-[shine_3s_infinite]"></div>
               <h2 className="text-3xl md:text-4xl font-black uppercase tracking-wider mb-2">Your Food is Ready!</h2>
               <p className="font-medium text-orange-50 text-lg">Please proceed to <strong>{order.shopId.name}</strong> and show your order number.</p>
             </motion.div>
          )}
          
          <div className="text-center mb-16">
            <p className="text-sm text-text-secondary uppercase tracking-[0.2em] font-extrabold mb-3">Order Number</p>
            <div className="text-7xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-dark tracking-tighter drop-shadow-sm py-2">
              {order.orderNumber}
            </div>
            <p className="text-text-secondary mt-4 font-medium">Show this number at the counter</p>
          </div>

          <div className="relative max-w-md mx-auto">
            {/* Connecting vertical line */}
            <div className="absolute top-8 bottom-8 left-[31px] w-1.5 bg-gray-100 z-0 rounded-full overflow-hidden">
               <motion.div 
                 className="absolute top-0 left-0 w-full bg-primary rounded-full" 
                 initial={{ height: 0 }}
                 animate={{ height: `${Math.min(100, (currentStep / (steps.length - 1)) * 100)}%` }}
                 transition={{ duration: 1, ease: "easeOut" }}
               ></motion.div>
            </div>

            <div className="relative z-10 flex flex-col gap-10">
              {steps.map((step, index) => {
                const isCompleted = currentStep > index;
                const isCurrent = currentStep === index;
                const Icon = step.icon;
                
                return (
                  <div key={step.title} className="flex items-center gap-6 relative">
                    <motion.div 
                      initial={false}
                      animate={{ 
                        scale: isCurrent ? 1.1 : 1,
                        backgroundColor: isCompleted ? '#2563EB' : isCurrent ? '#FFFFFF' : '#F3F4F6',
                        borderColor: isCompleted || isCurrent ? '#2563EB' : '#E5E7EB',
                        color: isCompleted ? '#FFFFFF' : isCurrent ? '#2563EB' : '#9CA3AF'
                      }}
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center border-4 z-10 shrink-0 ${
                        isCurrent ? 'shadow-xl shadow-primary/20 ring-4 ring-blue-50' : 
                        isCompleted ? 'shadow-md shadow-primary/30' : ''
                      }`}
                    >
                      <Icon className="w-7 h-7" />
                    </motion.div>
                    
                    <div className={`text-left ${
                      isCompleted ? 'text-primary' : isCurrent ? 'text-text-primary' : 'text-gray-400'
                    }`}>
                      <h4 className="text-xl uppercase tracking-wider font-extrabold">{step.title}</h4>
                      <p className={`text-sm mt-1 font-medium ${isCurrent ? 'text-text-secondary' : 'opacity-70'}`}>
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card p-8 shadow-md border-gray-100">
          <h3 className="font-extrabold text-xl text-text-primary mb-6 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary" /> Order Details
          </h3>
          <div className="space-y-4 mb-6">
            {order.items.map(item => (
              <div key={item._id} className="flex justify-between items-center text-sm p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="font-black text-primary bg-blue-100 px-2 py-1 rounded-md">{item.quantity}x</span>
                  <span className="font-bold text-text-primary text-base">{item.name}</span>
                </div>
                <span className="font-bold text-text-primary text-base">₹{item.subtotal}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 pt-6 flex justify-between items-center">
            <span className="font-bold text-text-secondary">Total Amount</span>
            <span className="font-black text-primary text-2xl">₹{order.total}</span>
          </div>
        </div>
        
        <div className="card p-8 shadow-md border-gray-100 h-fit">
          <h3 className="font-extrabold text-xl text-text-primary mb-6 flex items-center gap-2">
            <Store className="w-5 h-5 text-primary" /> Information
          </h3>
          <div className="space-y-5 text-sm">
            <div>
              <p className="text-text-secondary font-medium mb-1">Outlet</p>
              <p className="font-bold text-text-primary text-base">{order.shopId.name}</p>
            </div>
            <div>
              <p className="text-text-secondary font-medium mb-1">Order Type</p>
              <p className="font-bold text-text-primary bg-gray-100 inline-block px-3 py-1 rounded-lg border border-gray-200">
                {order.orderType === 'TAKEAWAY' ? '📦 Takeaway' : '🍽️ Dine-In'}
              </p>
            </div>
            <div>
              <p className="text-text-secondary font-medium mb-1">Payment</p>
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" />
                <span className="font-bold text-text-primary">
                  {order.paymentMethod === 'CASH_ON_PICKUP' ? 'Pay on Pickup' : 
                   order.paymentMethod === 'DEMO_UPI' ? 'Demo UPI' : 'Demo Card'}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-bold uppercase ${
                  order.paymentStatus === 'PAID' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                }`}>
                  {order.paymentStatus}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default OrderStatus;
