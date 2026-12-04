import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ShoppingBag, ArrowRight, RotateCw, MapPin, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const MinuteManOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/orders/my-orders');
      setOrders(data || []);
    } catch {
      toast.error('Failed to load your Minute Man orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/minuteman"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Minute Man store
            </Link>
            <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
              Minute Man orders
            </h1>
            <p className="text-[14px] text-[#6A6A6A] mt-1">
              Track live hostel snack and essential deliveries
            </p>
          </div>

          <button onClick={fetchOrders} className="btn-secondary px-4 py-2 text-[13px] self-start sm:self-auto">
            <RotateCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center items-center">
            <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] border border-[#EBEBEB] flex items-center justify-center mx-auto text-[#E23744]">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="font-display font-bold text-[20px] text-[#222222]">No Minute Man orders yet</h3>
            <p className="text-[14px] text-[#6A6A6A] max-w-sm mx-auto">
              Order snacks, beverages, and hostel essentials delivered right to your door.
            </p>
            <div className="pt-1">
              <Link to="/minuteman" className="btn-primary px-6 py-3 text-[14px]">
                Order from Minute Man <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-6 space-y-4 hover:shadow-[0_8px_24px_rgba(0,0,0,0.05)] transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#EBEBEB]">
                  <div>
                    <span className="font-display font-bold text-[16px] text-[#222222] tabular-nums">{ord.orderNumber}</span>
                    <p className="text-[13px] text-[#6A6A6A]">
                      {new Date(ord.createdAt).toLocaleDateString()} at{' '}
                      {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                      {ord.orderStatus}
                    </span>
                    <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]">
                      {ord.paymentMode} ({ord.paymentStatus})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[14px]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[#222222] font-medium">
                      <MapPin className="w-4 h-4 text-[#E23744]" />
                      <span>
                        {ord.hostelId?.name} · {ord.blockId?.name} (Room {ord.roomNumber})
                      </span>
                    </div>
                    <p className="text-[13px] text-[#6A6A6A] tabular-nums">
                      {ord.items?.length || 0} items · Total:{' '}
                      <strong className="text-[#222222]">
                        ₹{ord.totalRupees || (ord.total >= 100 ? (ord.total / 100).toFixed(2) : Number(ord.total || 0).toFixed(2))}
                      </strong>
                    </p>
                  </div>

                  <Link to={`/minuteman/order/${ord._id}`} className="btn-primary w-full sm:w-auto px-5 py-2.5 text-[13.5px]">
                    Track delivery <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MinuteManOrders;
