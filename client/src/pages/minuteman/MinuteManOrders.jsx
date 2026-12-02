import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Zap, Clock, ShoppingBag, ArrowRight, RotateCw, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

const MinuteManOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/orders/my-orders');
      setOrders(data || []);
    } catch (err) {
      toast.error('Failed to load your Minute Man orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 text-[#F5F7F2] space-y-8">
      <div className="flex items-center justify-between pb-4 border-b border-[#263323]">
        <div>
          <h1 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#8FFF00] fill-[#8FFF00]" /> My Minute Man Orders
          </h1>
          <p className="text-xs text-[#B1B9AF]">Track your live hostel snack and grocery deliveries</p>
        </div>

        <button
          onClick={fetchOrders}
          className="btn-secondary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#8FFF00]" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8FFF00] border-t-transparent"></div>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-12 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#929B90] mx-auto opacity-40" />
          <h3 className="font-display font-bold text-lg text-[#F5F7F2]">No Minute Man Orders Placed Yet</h3>
          <p className="text-xs text-[#B1B9AF] max-w-sm mx-auto">
            Order snacks, beverages, and hostel room essentials with guaranteed delivery to your door.
          </p>
          <Link to="/minuteman" className="btn-lime px-6 py-2.5 rounded-xl text-xs font-bold inline-block">
            Order from Minute Man →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord._id}
              className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4 shadow-xl hover:border-[#8FFF00]/40 transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#263323]">
                <div>
                  <span className="font-mono font-bold text-sm text-[#8FFF00]">{ord.orderNumber}</span>
                  <p className="text-xs text-[#B1B9AF]">
                    {new Date(ord.createdAt).toLocaleDateString()} at{' '}
                    {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/30">
                    {ord.orderStatus}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30">
                    {ord.paymentMode} ({ord.paymentStatus})
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[#F5F7F2]">
                    <MapPin className="w-3.5 h-3.5 text-[#8FFF00]" />
                    <span>
                      {ord.hostelId?.name} • {ord.blockId?.name} (Room {ord.roomNumber})
                    </span>
                  </div>
                  <p className="text-[#929B90]">
                    {ord.items?.length || 0} items • Grand Total: <strong className="text-[#8FFF00] font-mono">₹{ord.totalRupees || (ord.total >= 100 ? (ord.total / 100).toFixed(2) : Number(ord.total || 0).toFixed(2))}</strong>
                  </p>
                </div>

                <Link
                  to={`/minuteman/order/${ord._id}`}
                  className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  Track Live Delivery →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MinuteManOrders;
