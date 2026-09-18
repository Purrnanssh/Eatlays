import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Store, ChevronRight, Package } from 'lucide-react';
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
    // Auto-refresh active orders
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-700';
      case 'ACCEPTED': return 'bg-gray-100 text-gray-700';
      case 'PREPARING': return 'bg-blue-100 text-blue-700';
      case 'READY': return 'bg-orange-100 text-orange-700';
      case 'COMPLETED': return 'bg-success/10 text-success-dark';
      case 'REJECTED': 
      case 'CANCELLED': return 'bg-error/10 text-error';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8 border-b border-gray-100 pb-6">
        <h1 className="text-3xl font-extrabold text-text-primary">My Orders</h1>
        <p className="text-text-secondary mt-1">Track your active orders and view history</p>
      </div>

      {orders.length === 0 ? (
        <div className="card p-16 text-center text-gray-500 border-dashed bg-gray-50/50">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-xl font-bold text-gray-400 mb-2">No orders yet</h3>
          <p className="text-gray-500 mb-6">You haven't placed any orders yet.</p>
          <Link to="/student/shops" className="btn-primary">Browse Shops</Link>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Active Orders */}
          <div>
            <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> Active Orders
            </h2>
            <div className="space-y-4">
              {orders.filter(o => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).length === 0 ? (
                <div className="text-gray-500 italic py-4">No active orders</div>
              ) : (
                orders.filter(o => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).map(order => (
                  <motion.div 
                    key={order._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-2 border-primary/20 shadow-md shadow-blue-500/5"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-gray-400">#{order.orderNumber}</span>
                        <span className={`text-xs px-2.5 py-1 rounded-md font-bold uppercase tracking-wide ${getStatusBadge(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-text-primary mb-1 flex items-center gap-2">
                        <Store className="w-4 h-4 text-primary" /> {order.shopId?.name || 'Shop'}
                      </h3>
                      <div className="text-sm text-text-secondary flex items-center gap-3">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(order.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="font-medium text-text-primary">₹{order.total}</span>
                      </div>
                      <div className="mt-3 text-sm text-gray-600">
                        {order.items.map(item => `${item.quantity}x ${item.name}`).join(', ')}
                      </div>
                    </div>

                    <div className="w-full md:w-auto mt-4 md:mt-0">
                      <Link to={`/student/order/${order._id}`} className="w-full md:w-auto bg-primary hover:bg-primary-dark text-white font-bold py-3 px-8 rounded-full flex justify-center items-center gap-2 shadow-lg shadow-blue-500/30 hover:-translate-y-1 transition-all">
                        Track Live <ChevronRight className="w-5 h-5" />
                      </Link>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Past Orders */}
          <div>
            <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-gray-400" /> Past Orders
            </h2>
            <div className="space-y-4">
              {orders.filter(o => !['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).length === 0 ? (
                <div className="text-gray-500 italic py-4">No past orders</div>
              ) : (
                orders.filter(o => !['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).map(order => (
                  <motion.div 
                    key={order._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-50/50"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-gray-400">#{order.orderNumber}</span>
                        <span className={`text-xs px-2.5 py-1 rounded-md font-bold uppercase tracking-wide ${getStatusBadge(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-text-primary mb-1 flex items-center gap-2">
                        <Store className="w-4 h-4 text-primary" /> {order.shopId?.name || 'Shop'}
                      </h3>
                      <div className="text-sm text-text-secondary flex items-center gap-3">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(order.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="font-medium text-text-primary">₹{order.total}</span>
                      </div>
                      <div className="mt-3 text-sm text-gray-600">
                        {order.items.map(item => `${item.quantity}x ${item.name}`).join(', ')}
                      </div>
                    </div>

                    <div className="w-full md:w-auto mt-4 md:mt-0">
                      <Link to={`/student/order/${order._id}`} className="w-full md:w-auto bg-white hover:bg-gray-50 text-gray-700 font-bold py-3 px-8 rounded-full flex justify-center items-center gap-2 border border-gray-200 transition-colors shadow-sm">
                        View Details
                      </Link>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
