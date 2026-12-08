import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Store, ChevronRight, Package, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { DEMO_PAST_ORDERS, createDemoActiveOrder } from '../../data/demoAccounts';

const Orders = () => {
  const { user } = useAuth();
  const isDemo = Boolean(user?.isDemoAccount);
  const [orders, setOrders] = useState(() =>
    isDemo ? [createDemoActiveOrder(), ...DEMO_PAST_ORDERS] : []
  );
  const [loading, setLoading] = useState(() => !isDemo);

  useEffect(() => {
    if (isDemo) {
      return undefined;
    }

    const fetchOrders = async () => {
      try {
        const { data } = await axios.get('/api/orders/my-orders');
        setOrders(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching orders', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [isDemo]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh] bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'READY':
        return 'bg-[#E23744] text-[#FFFFFF]';
      case 'PREPARING':
      case 'ACCEPTED':
      case 'PENDING':
        return 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]';
      case 'REJECTED':
      case 'CANCELLED':
        return 'bg-[#FFF1F2] text-[#C81E2E] border border-[#FFE1E4]';
      default:
        return 'bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]';
    }
  };

  const activeOrders = orders.filter((o) => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status));
  const pastOrders = orders.filter((o) => !['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status));

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        {/* Header */}
        <div className="pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <Link
            to="/student/shops"
            className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to campus canteens
          </Link>
          <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
            My pre-orders
          </h1>
          <p className="text-[15px] text-[#6A6A6A] mt-1">
            Follow live kitchen updates and review your previous pickups.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-16 text-center space-y-4">
            <div className="w-16 h-16 bg-[#FFFFFF] rounded-2xl border border-[#EBEBEB] flex items-center justify-center mx-auto text-[#E23744]">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="font-display font-bold text-[20px] text-[#222222]">No orders yet</h3>
            <p className="text-[14px] text-[#6A6A6A] max-w-sm mx-auto">
              Pre-order ahead of your next break and skip the counter queue.
            </p>
            <div className="pt-2">
              <Link to="/student/shops" className="btn-primary px-6 py-3 text-[14px]">
                Explore campus canteens
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {activeOrders.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-[20px] text-[#222222] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#E23744]" /> Active orders ({activeOrders.length})
                </h2>

                <div className="space-y-4">
                  {activeOrders.map((order) => (
                    <div
                      key={order._id}
                      className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-[0_8px_24px_rgba(0,0,0,0.05)] transition-shadow"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-[12px] font-medium text-[#6A6A6A] tabular-nums">#{order.orderNumber}</span>
                          <span className="badge-token">PIN {order.orderNumber?.slice(-4) || '4291'}</span>
                          <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${getStatusBadge(order.status)}`}>
                            {order.status}
                          </span>
                        </div>

                        <h3 className="font-display font-semibold text-[17px] text-[#222222] flex items-center gap-2">
                          <Store className="w-4 h-4 text-[#E23744]" /> {order.shopId?.name || 'Campus Food Court'}
                        </h3>

                        <p className="text-[13px] text-[#6A6A6A]">
                          {order.items?.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                        </p>

                        <div className="text-[13px] text-[#6A6A6A] flex items-center gap-2 tabular-nums">
                          <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <span>·</span>
                          <span className="font-semibold text-[#222222]">₹{order.total}</span>
                        </div>
                      </div>

                      <Link
                        to={
                          String(order._id || '').startsWith('demo-preparing')
                            ? '/student/order-status'
                            : `/student/order/${order._id}`
                        }
                        className="btn-primary w-full md:w-auto px-5 py-2.5 text-[13px] shrink-0"
                      >
                        Track order <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h2 className="font-display font-bold text-[20px] text-[#222222]">
                Past orders
              </h2>

              {pastOrders.length === 0 ? (
                <p className="text-[14px] text-[#6A6A6A]">No completed orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {pastOrders.map((order) => (
                    <Link
                      key={order._id}
                      to={`/student/order/${order._id}`}
                      className="bg-[#F7F7F7] hover:bg-[#EFEFEF]/70 border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-[#6A6A6A] tabular-nums">#{order.orderNumber}</span>
                          <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${getStatusBadge(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                        <h4 className="font-display font-semibold text-[15px] text-[#222222]">
                          {order.shopId?.name || 'Campus Food Court'}
                        </h4>
                        <p className="text-[13px] text-[#6A6A6A]">
                          {order.items?.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                        </p>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto">
                        <div className="text-right tabular-nums">
                          <p className="font-display font-bold text-[15px] text-[#222222]">₹{order.total}</p>
                          <p className="text-[12px] text-[#8C8C8C]">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#8C8C8C]" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
