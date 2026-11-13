import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Store, ChevronRight, Package, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await axios.get('/api/orders/my-orders');
        setOrders(data);
      } catch (error) {
        console.error('Error fetching orders', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center min-h-[50vh] bg-[#050705]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
    </div>
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING': return 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30';
      case 'ACCEPTED': return 'bg-[#151F15] text-[#67A6C8] border border-[#67A6C8]/30';
      case 'PREPARING': return 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40';
      case 'READY': return 'bg-[#8FFF00] text-[#050705] font-bold shadow-[0_0_10px_rgba(143, 255, 0,0.4)]';
      case 'COMPLETED': return 'bg-[#151F15] text-[#B1B9AF] border border-[#1B261B]';
      case 'REJECTED': 
      case 'CANCELLED': return 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30';
      default: return 'bg-[#101710] text-[#B1B9AF] border border-[#263323]';
    }
  };

  const activeOrders = orders.filter(o => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status));
  const pastOrders = orders.filter(o => !['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status));

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="pb-6 border-b border-[#263323] flex justify-between items-end">
          <div>
            <Link
              to="/student/shops"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] mb-2.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Campus Canteens
            </Link>
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              My Pre-Orders
            </h1>
            <p className="text-xs sm:text-sm text-[#B1B9AF] font-normal mt-1">
              Track live kitchen status and view your past campus break pickups
            </p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-16 text-center shadow-xl">
            <div className="w-16 h-16 bg-[#151F15] rounded-2xl border border-[#1B261B] flex items-center justify-center mx-auto mb-4 text-[#8FFF00]">
              <Package className="w-8 h-8 stroke-[1.8]" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#F5F7F2] mb-2">No orders placed yet</h3>
            <p className="text-xs text-[#B1B9AF] mb-6 font-normal">Order ahead to pick up between classes!</p>
            <Link to="/student/shops" className="btn-lime px-6 py-2.5 text-xs font-bold rounded-xl shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]">
              Explore Campus Canteens →
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Active Orders Section */}
            {activeOrders.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-xl text-[#F5F7F2] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#8FFF00]" /> Live Kitchen Orders ({activeOrders.length})
                </h2>
                
                <div className="space-y-4">
                  {activeOrders.map(order => (
                    <div 
                      key={order._id}
                      className="bg-[#101710] border border-[#263323] rounded-2xl p-5 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-[#8FFF00]/40 transition-all"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-bold text-[#929B90]">#{order.orderNumber}</span>
                          <span className="badge-token py-0.5 text-xs">PIN {order.orderNumber?.slice(-4) || '4291'}</span>
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${getStatusBadge(order.status)}`}>
                            {order.status}
                          </span>
                        </div>

                        <h3 className="font-display font-bold text-base text-[#F5F7F2] flex items-center gap-2">
                          <Store className="w-4 h-4 text-[#8FFF00]" /> {order.shopId?.name || 'Campus Food Court'}
                        </h3>

                        <p className="text-xs text-[#B1B9AF]">
                          {order.items?.map(it => `${it.quantity}x ${it.name}`).join(', ')}
                        </p>

                        <div className="text-xs text-[#929B90] flex items-center gap-2 pt-1 font-medium">
                          <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <span>•</span>
                          <span className="font-bold text-[#8FFF00]">Total: ₹{order.total}.00</span>
                        </div>
                      </div>

                      <div className="w-full md:w-auto shrink-0">
                        <Link 
                          to={`/student/order/${order._id}`} 
                          className="btn-lime w-full md:w-auto px-5 py-2.5 text-xs font-bold rounded-xl shadow-[0_2px_10px_rgba(143, 255, 0,0.25)] flex items-center justify-center gap-1.5"
                        >
                          Track Live Status <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Past Orders Section */}
            <div>
              <h2 className="font-display font-bold text-xl text-[#F5F7F2] mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-[#929B90]" /> Past Orders History
              </h2>

              {pastOrders.length === 0 ? (
                <p className="text-xs text-[#929B90] font-normal">No past completed orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {pastOrders.map(order => (
                    <div 
                      key={order._id}
                      className="bg-[#101710] border border-[#263323] rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 hover:border-[#1B261B] transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#929B90]">#{order.orderNumber}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusBadge(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-[#F5F7F2]">{order.shopId?.name || 'Campus Food Court'}</h4>
                        <p className="text-xs text-[#B1B9AF]">{order.items?.map(it => `${it.quantity}x ${it.name}`).join(', ')}</p>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto">
                        <div className="text-right">
                          <p className="font-display font-black text-sm text-[#8FFF00]">₹{order.total}.00</p>
                          <p className="text-[10px] text-[#929B90]">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <Link 
                          to={`/student/order/${order._id}`} 
                          className="p-2 text-[#929B90] hover:text-[#8FFF00] rounded-lg hover:bg-[#151F15] transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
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
