import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ShoppingBag, 
  RotateCw, 
  Search, 
  Filter, 
  UserCheck, 
  X, 
  CheckCircle2, 
  Clock, 
  Truck,
  XCircle,
  IndianRupee
} from 'lucide-react';
import toast from 'react-hot-toast';

const MMOrdersView = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  // Manual Assign Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [targetOrder, setTargetOrder] = useState(null);
  const [eligiblePartners, setEligiblePartners] = useState([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.orderStatus = statusFilter;
      if (paymentFilter) params.paymentStatus = paymentFilter;
      if (search) params.search = search;

      const { data } = await axios.get('/api/minuteman/admin/orders', { params });
      setOrders(data || []);
    } catch (err) {
      toast.error('Failed to load Minute Man orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, paymentFilter]);

  const handleOpenAssignModal = async (order) => {
    setTargetOrder(order);
    setSelectedPartnerId('');
    setAssignModalOpen(true);

    try {
      // Find partners for this hostel
      const { data: pList } = await axios.get('/api/minuteman/admin/partners', {
        params: { hostelId: order.hostelId?._id || order.hostelId, verificationStatus: 'APPROVED' },
      });
      setEligiblePartners(pList || []);
    } catch (err) {
      toast.error('Failed to load eligible partners');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPartnerId || !targetOrder) return;

    setAssigning(true);
    try {
      await axios.post(`/api/minuteman/admin/orders/${targetOrder._id}/assign`, {
        partnerId: selectedPartnerId,
      });
      toast.success('Partner assigned successfully');
      setAssignModalOpen(false);
      setTargetOrder(null);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign partner');
    } finally {
      setAssigning(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order? Reserved stock will be restored.')) return;
    try {
      await axios.post(`/api/minuteman/admin/orders/${orderId}/cancel`, {
        reason: 'Cancelled by Master Admin',
      });
      toast.success('Order cancelled and inventory restored');
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#8FFF00]" /> Minute Man Orders Audit
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Filter live hostel delivery orders, view allocation states, manually assign partners, and cancel orders
          </p>
        </div>

        <button
          onClick={fetchOrders}
          className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <RotateCw className={`w-4 h-4 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} /> Refresh Orders
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#101710] p-4 rounded-2xl border border-[#263323]">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#929B90] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search order #, room number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
            className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl pl-10 pr-4 py-2 text-xs text-[#F5F7F2] outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto bg-[#151F15] border border-[#263323] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
        >
          <option value="">All Order Statuses</option>
          <option value="PLACED">PLACED (Pending Wave 1)</option>
          <option value="ASSIGNMENT_PENDING">ASSIGNMENT PENDING</option>
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="PACKING">PACKING / PREPARING</option>
          <option value="READY_FOR_PICKUP">READY FOR PICKUP</option>
          <option value="PICKED_UP">PICKED UP</option>
          <option value="OUT_FOR_DELIVERY">OUT FOR DELIVERY</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="w-full sm:w-auto bg-[#151F15] border border-[#263323] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
        >
          <option value="">All Payments</option>
          <option value="PAID">PAID</option>
          <option value="PENDING">PENDING</option>
          <option value="OVERDUE">OVERDUE</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Order #</th>
                <th className="py-3.5 px-6">Diner / Student</th>
                <th className="py-3.5 px-6">Hostel Destination</th>
                <th className="py-3.5 px-6">Assigned Partner</th>
                <th className="py-3.5 px-6 text-center">Status</th>
                <th className="py-3.5 px-6 text-center">Payment</th>
                <th className="py-3.5 px-6 text-right">Total</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263323]">
              {orders.map((ord) => (
                <tr key={ord._id} className="hover:bg-[#151F15]/50 transition">
                  <td className="py-3.5 px-6 font-mono font-bold text-[#8FFF00]">
                    {ord.orderNumber}
                    <span className="block text-[10px] text-[#929B90] font-sans font-normal">
                      OTP: <strong className="text-[#F5F7F2] font-mono">{ord.deliveryOtp}</strong>
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    <p className="font-bold text-[#F5F7F2]">{ord.studentId?.name || 'Student'}</p>
                    <p className="text-[10px] text-[#929B90]">{ord.studentId?.email}</p>
                  </td>
                  <td className="py-3.5 px-6">
                    <p className="font-medium text-[#F5F7F2]">{ord.hostelId?.name} • {ord.blockId?.name}</p>
                    <p className="text-[10px] text-[#8FFF00] font-mono">Room {ord.roomNumber}</p>
                  </td>
                  <td className="py-3.5 px-6">
                    {ord.assignedPartnerId ? (
                      <div>
                        <p className="font-bold text-[#F5F7F2]">{ord.assignedPartnerId.userId?.name || 'Partner'}</p>
                        <p className="text-[10px] text-[#929B90]">{ord.assignedPartnerId.phone}</p>
                      </div>
                    ) : (
                      <span className="text-[10px] font-bold text-[#FFB547] bg-[#FFB547]/10 px-2 py-0.5 rounded-full border border-[#FFB547]/30">
                        Unassigned (In Wave)
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-6 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        ord.orderStatus === 'COMPLETED' || ord.orderStatus === 'DELIVERED'
                          ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                          : ord.orderStatus === 'CANCELLED'
                          ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30'
                          : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        ord.paymentStatus === 'PAID'
                          ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/30'
                          : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                      }`}
                    >
                      {ord.paymentMode} ({ord.paymentStatus})
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#8FFF00]">
                    ₹{ord.totalRupees || (ord.total >= 100 ? (ord.total / 100).toFixed(2) : Number(ord.total || 0).toFixed(2))}
                  </td>
                  <td className="py-3.5 px-6 text-right space-x-2">
                    {['PLACED', 'ASSIGNMENT_PENDING'].includes(ord.orderStatus) && (
                      <button
                        onClick={() => handleOpenAssignModal(ord)}
                        className="px-2.5 py-1 rounded-lg bg-[#8FFF00] text-[#050705] font-black text-[10px]"
                      >
                        Assign Partner
                      </button>
                    )}
                    {['PLACED', 'ASSIGNMENT_PENDING', 'ACCEPTED', 'PARTNER_ASSIGNED'].includes(ord.orderStatus) && (
                      <button
                        onClick={() => handleCancelOrder(ord._id)}
                        className="px-2 py-1 rounded-lg bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40 font-bold text-[10px]"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-[#929B90]">
                    No Minute Man orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANUAL ASSIGN MODAL */}
      {assignModalOpen && targetOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <div>
                <h3 className="font-display font-black text-lg text-[#F5F7F2]">Manually Assign Partner</h3>
                <p className="text-xs text-[#8FFF00] font-mono">{targetOrder.orderNumber}</p>
              </div>
              <button onClick={() => setAssignModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#B1B9AF]">
              Order belongs to <strong>{targetOrder.hostelId?.name} ({targetOrder.blockId?.name})</strong>. By campus safety rules, only verified partners living in this hostel can be assigned.
            </p>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Select Approved Partner from {targetOrder.hostelId?.name}
                </label>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="">Choose partner...</option>
                  {eligiblePartners.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.userId?.name} ({p.primaryBlockId?.name}) - {p.isOnline ? 'Online' : 'Offline'} ({p.activeOrdersCount || 0} active)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning || !selectedPartnerId}
                  className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black disabled:opacity-50"
                >
                  {assigning ? 'Assigning...' : 'Confirm Assignment →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMOrdersView;
