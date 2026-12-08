import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  CheckCircle2,
  ChefHat,
  PackageCheck,
  ShoppingBag,
  RefreshCw,
  Clock,
  Store,
  ArrowLeft,
} from 'lucide-react';
import { DEMO_PAST_ORDERS, createDemoActiveOrder } from '../../data/demoAccounts';

const OrderStatus = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const fetchOrder = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setIsRefreshing(true);
      setFetchError('');

      if (String(orderId || '').startsWith('demo-')) {
        const demoOrders = [createDemoActiveOrder(), ...DEMO_PAST_ORDERS];
        const found = demoOrders.find((item) => item._id === orderId) || demoOrders[0];
        setOrder(found);
        setLoading(false);
        setIsRefreshing(false);
        return;
      }

      try {
        const { data } = await axios.get(`/api/orders/${orderId}`);
        if (data) {
          setOrder(data);
          return;
        }
        throw new Error('Order not found');
      } catch (error) {
        setOrder(null);
        setFetchError(error.response?.data?.message || 'Order not found or unavailable');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [orderId]
  );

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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh] bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="p-20 text-center bg-[#FFFFFF] space-y-4">
        <p className="text-[#222222] font-display font-bold text-xl">{fetchError || 'Order not found'}</p>
        <Link to="/student/orders" className="inline-flex items-center h-10 px-5 rounded-full bg-[#FFF1F2] text-[14px] font-semibold text-[#E23744] hover:bg-[#FFE1E4] transition-colors">
          View my pre-orders
        </Link>
      </div>
    );
  }

  const getStatusStep = (status) => {
    switch (status) {
      case 'PENDING': return 0;
      case 'ACCEPTED': return 1;
      case 'PREPARING': return 2;
      case 'READY': return 3;
      case 'COMPLETED': return 4;
      case 'REJECTED':
      case 'CANCELLED': return -1;
      default: return 0;
    }
  };

  const currentStep = getStatusStep(order.status);
  const tokenPin = order.orderNumber ? order.orderNumber.slice(-4) : '4291';

  const steps = [
    { title: 'Placed', icon: ShoppingBag, desc: 'Sent to counter' },
    { title: 'Accepted', icon: CheckCircle2, desc: 'Kitchen confirmed' },
    { title: 'Preparing', icon: ChefHat, desc: 'Cooking fresh' },
    { title: 'Ready', icon: PackageCheck, desc: 'At pickup counter' },
    { title: 'Collected', icon: Store, desc: 'Enjoy your meal' },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/student/shops"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to canteens
            </Link>
            <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
              Live order status
            </h1>
            <p className="text-[13px] text-[#6A6A6A] mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#E23744]" />
              Placed at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          <button
            onClick={() => fetchOrder(true)}
            className="btn-secondary text-[13px] px-4 py-2.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Checking...' : 'Refresh'}
          </button>
        </div>

        {/* Main Status Card */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[28px] p-6 sm:p-10 space-y-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EBEBEB]">
            <div>
              <p className="text-[12px] text-[#6A6A6A]">Campus outlet</p>
              <h2 className="font-display font-bold text-[20px] text-[#222222] flex items-center gap-2 mt-0.5">
                <Store className="w-4 h-4 text-[#E23744]" />
                {order.shopId?.name || 'Campus Food Court'}
              </h2>
            </div>

            <span
              className={`px-3.5 py-1 rounded-full text-[12px] font-semibold ${
                order.status === 'READY'
                  ? 'bg-[#E23744] text-[#FFFFFF]'
                  : order.status === 'COMPLETED'
                  ? 'bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB]'
                  : 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]'
              }`}
            >
              {order.status}
            </span>
          </div>

          {/* Central Pickup PIN */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[22px] p-5 sm:p-7 max-w-md mx-auto text-center space-y-3">
            <p className="text-[13px] font-medium text-[#6A6A6A]">
              Pickup counter token PIN
            </p>
            <div className="inline-block bg-[#FFFFFF] text-[#222222] font-display font-bold text-[36px] sm:text-[48px] px-6 sm:px-9 py-2.5 rounded-2xl border border-[#EBEBEB] tracking-[0.16em] tabular-nums">
              {tokenPin}
            </div>
            <p className="text-[13px] text-[#6A6A6A]">
              Share this 4-digit PIN at the <span className="font-semibold text-[#222222]">EatLays fast counter</span>
            </p>
          </div>

          {order.status === 'READY' && (
            <div className="bg-[#E23744] text-[#FFFFFF] p-4 rounded-2xl font-semibold text-[15px] text-center">
              Your order is packed and ready for pickup at the counter.
            </div>
          )}

          {/* 5-Stage Timeline */}
          <div className="pt-2">
            <h3 className="font-display font-semibold text-[14px] text-[#6A6A6A] mb-5">
              Preparation timeline
            </h3>

            <div className="flex flex-col sm:grid sm:grid-cols-5 gap-2.5 sm:gap-3">
              {steps.map((st, idx) => {
                const isPassed = currentStep >= idx;
                const isCurrent = currentStep === idx;
                const Icon = st.icon;

                return (
                  <div
                    key={idx}
                    className={`p-3.5 sm:p-4 rounded-2xl border flex sm:flex-col items-center sm:text-center gap-3.5 sm:gap-0 transition-colors ${
                      isCurrent
                        ? 'bg-[#FFF1F2] border-[#E23744]'
                        : isPassed
                        ? 'bg-[#F7F7F7] border-[#EBEBEB]'
                        : 'bg-[#FFFFFF] border-[#EBEBEB] opacity-55'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full shrink-0 sm:mx-auto flex items-center justify-center sm:mb-2.5 ${
                        isCurrent
                          ? 'bg-[#E23744] text-[#FFFFFF]'
                          : isPassed
                          ? 'bg-[#222222] text-[#FFFFFF]'
                          : 'bg-[#F7F7F7] text-[#8C8C8C]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-[14px] sm:text-[13px] text-[#222222]">{st.title}</p>
                      <p className="text-[12px] sm:text-[11px] text-[#6A6A6A] mt-0.5">{st.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dishes List */}
          <div className="pt-6 border-t border-[#EBEBEB] space-y-3">
            <h3 className="font-display font-semibold text-[14px] text-[#6A6A6A]">
              Dishes in this order
            </h3>

            <div className="bg-[#F7F7F7] rounded-2xl p-5 border border-[#EBEBEB] divide-y divide-[#EBEBEB] text-[14px]">
              {order.items?.map((it, i) => (
                <div key={i} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0">
                  <span className="font-medium text-[#222222]">{it.quantity}× {it.name}</span>
                  <span className="font-semibold text-[#222222] tabular-nums">₹{it.subtotal || it.price * it.quantity}</span>
                </div>
              ))}
              <div className="pt-3.5 flex justify-between items-center font-display font-bold text-[16px] text-[#222222]">
                <span>Total</span>
                <span className="text-[#E23744] tabular-nums">₹{order.total}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderStatus;
