import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { RefreshCw, Clock, CheckCircle, ChefHat, PackageCheck, AlertCircle, Store } from 'lucide-react';

const VendorDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchOrders = useCallback(async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    try {
      const token = localStorage.getItem('eazyeats_token');
      const { data } = await axios.get('/api/orders/vendor', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const initFetch = async () => {
      if (isMounted) await fetchOrders();
    };
    initFetch();
    const interval = setInterval(() => {
      if (isMounted) fetchOrders(false);
    }, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [fetchOrders]);

  const updateStatus = async (orderId, status) => {
    try {
      const token = localStorage.getItem('eazyeats_token');
      await axios.put(`/api/orders/${orderId}/status`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Order marked as ${status}`);
      fetchOrders();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update status');
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );

  // Only show orders that are either PAID or CASH_ON_PICKUP
  const validOrders = orders.filter(o => o.paymentStatus === 'PAID' || o.paymentMethod === 'CASH_ON_PICKUP');
  
  const pendingOrders = validOrders.filter(o => o.status === 'PENDING' || o.status === 'ACCEPTED' || o.status === 'PREPARING' || o.status === 'READY');
  const completedOrders = validOrders.filter(o => o.status === 'COMPLETED');

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING': return <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold flex items-center"><Clock className="w-3 h-3 mr-1"/> Pending</span>;
      case 'ACCEPTED': return <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold flex items-center"><CheckCircle className="w-3 h-3 mr-1"/> Accepted</span>;
      case 'PREPARING': return <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-xs font-bold flex items-center"><ChefHat className="w-3 h-3 mr-1"/> Preparing</span>;
      case 'READY': return <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold flex items-center"><PackageCheck className="w-3 h-3 mr-1"/> Ready</span>;
      case 'COMPLETED': return <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-xs font-bold flex items-center"><CheckCircle className="w-3 h-3 mr-1"/> Completed</span>;
      default: return <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-bold">{status}</span>;
    }
  };

  const renderOrderCard = (order) => (
    <motion.div key={order._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-lg text-text-primary">Order #{order.orderNumber}</h3>
          <p className="text-text-secondary text-sm font-medium">{order.studentId?.name || 'Customer'}</p>
          <p className="text-gray-400 text-xs mt-1 flex items-center gap-1"><Store className="w-3 h-3"/> {order.shopId?.name || 'Shop'}</p>
        </div>
        {getStatusBadge(order.status)}
      </div>
      
      <div className="flex-grow">
        <div className="space-y-2 mb-4 bg-gray-50 p-3 rounded-xl">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span className="font-medium text-text-primary">{item.quantity}x {item.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
        <span className="font-extrabold text-primary">₹{order.total}</span>
        
        <div className="flex gap-2">
          {order.status === 'PENDING' && (
            <button onClick={() => updateStatus(order._id, 'ACCEPTED')} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition">Accept</button>
          )}
          {order.status === 'ACCEPTED' && (
            <button onClick={() => updateStatus(order._id, 'PREPARING')} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition">Start</button>
          )}
          {order.status === 'PREPARING' && (
            <button onClick={() => updateStatus(order._id, 'READY')} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition">Ready</button>
          )}
          {order.status === 'READY' && (
            <button onClick={() => updateStatus(order._id, 'COMPLETED')} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition">Complete</button>
          )}
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary">Vendor Dashboard</h1>
          <p className="text-text-secondary mt-1">Manage your active orders</p>
        </div>
        <button 
          onClick={() => fetchOrders(true)} 
          className="flex items-center text-sm font-bold bg-white text-primary hover:bg-blue-50 border border-blue-100 px-4 py-2.5 rounded-xl transition shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} /> 
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="mb-10">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <AlertCircle className="text-primary w-5 h-5"/> Active Orders ({pendingOrders.length})
        </h2>
        {pendingOrders.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center text-text-secondary shadow-sm">
            No active orders at the moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingOrders.map(renderOrderCard)}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Recent Completed Orders ({completedOrders.length})</h2>
        {completedOrders.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center text-text-secondary shadow-sm">
            No completed orders yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-75">
            {completedOrders.slice(0, 6).map(renderOrderCard)}
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorDashboard;
