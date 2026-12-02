import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../hooks/useAuth';
import { getMinuteManSocket } from '../../../services/minutemanSocket';
import { 
  Zap, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ShoppingBag, 
  IndianRupee, 
  Power, 
  ChevronRight, 
  ArrowRight,
  PackageCheck,
  Truck,
  RotateCw,
  KeyRound,
  Shield,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

const PartnerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [partner, setPartner] = useState(null);
  const [activeOrders, setActiveOrders] = useState([]);
  const [historyData, setHistoryData] = useState({ orders: [], earnings: [], stats: {} });
  const [settlementData, setSettlementData] = useState({ stats: {}, earnings: [], batches: [] });
  const [incomingRequest, setIncomingRequest] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('active'); // 'active', 'history', 'settlements'

  // OTP Modal State
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [selectedOrderForOtp, setSelectedOrderForOtp] = useState(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const countdownIntervalRef = useRef(null);

  const fetchPartnerData = async () => {
    try {
      const { data: profile } = await axios.get('/api/minuteman/partner/profile');
      setPartner(profile);

      if (profile.verificationStatus !== 'APPROVED') {
        navigate('/minuteman/partner/apply');
        return;
      }

      // Fetch active orders
      const { data: active } = await axios.get('/api/minuteman/partner/orders/active');
      setActiveOrders(active || []);

      // Fetch any currently pending available assignments for this partner
      try {
        const { data: available } = await axios.get('/api/minuteman/partner/orders/available');
        if (available && available.length > 0 && !incomingRequest) {
          const first = available[0];
          setIncomingRequest({
            assignmentId: first.assignmentId,
            orderId: first.order?._id,
            orderNumber: first.order?.orderNumber,
            hostelName: first.order?.hostelId?.name,
            blockName: first.order?.blockId?.name,
            roomNumber: first.order?.roomNumber,
            wave: first.attemptWave,
            expiresAt: first.waveExpiresAt,
          });
          setRemainingSeconds(first.secondsRemaining || 15);
        }
      } catch (err) {
        // Available orders check is non-fatal
      }

      // Fetch delivery history & stats
      const { data: hist } = await axios.get('/api/minuteman/partner/orders/history');
      setHistoryData(hist || { orders: [], earnings: [], stats: {} });

      // Fetch weekly earnings ledger & settlements
      try {
        const [{ data: earnRes }, { data: settleRes }] = await Promise.all([
          axios.get('/api/minuteman/partner/earnings'),
          axios.get('/api/minuteman/partner/settlements'),
        ]);
        setSettlementData({
          stats: earnRes?.stats || {},
          earnings: earnRes?.earnings || [],
          batches: settleRes?.batches || [],
        });
      } catch (err) {
        // Non-fatal settlement data fetch
      }
    } catch (err) {
      if (err.response?.status === 404) {
        navigate('/minuteman/partner/apply');
      } else {
        toast.error('Failed to load partner profile');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartnerData();
  }, [navigate]);

  // Socket setup for incoming allocation pings
  useEffect(() => {
    if (!partner || !partner.isOnline) return;

    const socket = getMinuteManSocket();
    if (!socket) return;

    socket.emit('partner:register_rooms', {
      partnerId: partner._id,
      hostelId: partner.hostelId?._id || partner.hostelId,
      blockId: partner.primaryBlockId?._id || partner.primaryBlockId,
    });

    const handleIncomingRequest = (payload) => {
      setIncomingRequest(payload);
      const expiresAt = new Date(payload.expiresAt).getTime();
      const now = Date.now();
      const secondsLeft = Math.max(1, Math.round((expiresAt - now) / 1000));
      setRemainingSeconds(secondsLeft);

      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);
            setIncomingRequest(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      toast('⚡ New Delivery Assignment Request!', {
        icon: '🛵',
        style: { border: '1px solid #8FFF00', background: '#101710', color: '#F5F7F2' },
      });
    };

    const handleAssignmentClaimed = (payload) => {
      if (incomingRequest && incomingRequest.orderId === payload.orderId) {
        setIncomingRequest(null);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        toast('Order was accepted by another partner.', { icon: 'ℹ️' });
      }
    };

    socket.on('order:assignment_request', handleIncomingRequest);
    socket.on('order:assignment_claimed', handleAssignmentClaimed);

    return () => {
      socket.off('order:assignment_request', handleIncomingRequest);
      socket.off('order:assignment_claimed', handleAssignmentClaimed);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [partner, incomingRequest]);

  const handleToggleOnline = async () => {
    setTogglingOnline(true);
    try {
      const { data } = await axios.post('/api/minuteman/partner/toggle-status', {});
      setPartner(data.partner);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle availability');
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      await axios.post(`/api/minuteman/partner/orders/${orderId}/accept`);
      toast.success('Order accepted! Check active deliveries.');
      setIncomingRequest(null);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      fetchPartnerData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept order');
      setIncomingRequest(null);
    }
  };

  const handleRejectOrder = async (orderId) => {
    try {
      await axios.post(`/api/minuteman/partner/orders/${orderId}/reject`, { reason: 'Partner declined' });
      toast('Order declined', { icon: '❌' });
      setIncomingRequest(null);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    } catch (err) {
      console.error(err);
      setIncomingRequest(null);
    }
  };

  const handleProgressStatus = async (orderId, nextStatus) => {
    try {
      await axios.put(`/api/minuteman/partner/orders/${orderId}/status`, { nextStatus });
      toast.success(`Order marked as ${nextStatus}`);
      fetchPartnerData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update order progression');
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    if (!enteredOtp || !selectedOrderForOtp) return;

    setVerifyingOtp(true);
    try {
      const { data } = await axios.post(`/api/minuteman/partner/orders/${selectedOrderForOtp._id}/verify-otp`, {
        otp: enteredOtp.trim(),
      });

      toast.success(data.message || 'Delivery verified successfully!');
      setOtpModalOpen(false);
      setSelectedOrderForOtp(null);
      setEnteredOtp('');
      fetchPartnerData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Incorrect OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#050705]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-[#F5F7F2] space-y-8">
      {/* Top Bar with Online/Offline Switch */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-2xl sm:text-3xl text-[#F5F7F2]">
              Partner Console
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                partner.isOnline
                  ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                  : 'bg-[#151F15] text-[#929B90] border border-[#263323]'
              }`}
            >
              {partner.isOnline ? '● Online & Receiving' : '○ Offline'}
            </span>
          </div>
          <p className="text-xs text-[#B1B9AF]">
            Assigned to: <strong className="text-[#F5F7F2]">{partner.hostelId?.name}</strong> • Primary Block:{' '}
            <strong className="text-[#8FFF00]">{partner.primaryBlockId?.name}</strong>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleToggleOnline}
            disabled={togglingOnline}
            className={`px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2.5 transition-all shadow-lg ${
              partner.isOnline
                ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40 hover:bg-[#FF5555]/10'
                : 'btn-lime'
            }`}
          >
            <Power className="w-4 h-4" />
            {partner.isOnline ? 'Go Offline' : 'Go Online Now'}
          </button>

          <button
            onClick={fetchPartnerData}
            className="p-3 rounded-2xl bg-[#151F15] border border-[#263323] text-[#B1B9AF] hover:text-[#8FFF00] transition"
            title="Refresh"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Active Deliveries</span>
          <p className="font-display font-black text-2xl text-[#8FFF00]">{activeOrders.length}</p>
          <span className="text-[10px] text-[#B1B9AF]">Max limit: {partner.maxActiveOrders || 2} orders</span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Total Completed</span>
          <p className="font-display font-black text-2xl text-[#F5F7F2]">{partner.totalDeliveries || 0}</p>
          <span className="text-[10px] text-[#B1B9AF]">Lifetime drops</span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Total Earnings</span>
          <p className="font-display font-black text-2xl text-[#8FFF00]">
            ₹{partner.totalEarnings >= 100 ? (partner.totalEarnings / 100).toFixed(2) : Number(partner.totalEarnings || 0).toFixed(2)}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">
            ₹{partner.deliveryPayoutRupees || (partner.deliveryPayoutPaise ? (partner.deliveryPayoutPaise / 100).toFixed(2) : '15.00')} per drop
          </span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Unpaid Earnings</span>
          <p className="font-display font-black text-2xl text-[#FFB547]">
            ₹{((partner.totalEarnings || 0) - (partner.paidEarnings || 0)) >= 100 
              ? (((partner.totalEarnings || 0) - (partner.paidEarnings || 0)) / 100).toFixed(2) 
              : Number(((partner.totalEarnings || 0) - (partner.paidEarnings || 0))).toFixed(2)}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">Processed by Campus Admin</span>
        </div>
      </div>

      {/* INCOMING ALLOCATION REQUEST MODAL / POPUP */}
      {incomingRequest && (
        <div className="bg-gradient-to-r from-[#101710] via-[#151F15] to-[#101710] border-2 border-[#8FFF00] rounded-3xl p-6 sm:p-8 shadow-[0_0_35px_rgba(143,255,0,0.3)] animate-pulse space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8FFF00] text-[#050705] text-xs font-black uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" /> Incoming Order: {incomingRequest.orderNumber}
              </span>
              <h2 className="font-display font-black text-xl text-[#F5F7F2]">
                Deliver to {incomingRequest.hostelName} — {incomingRequest.blockName} (Room {incomingRequest.roomNumber})
              </h2>
              <p className="text-xs text-[#B1B9AF]">
                {incomingRequest.wave === 'PRIMARY_BLOCK'
                  ? '🎯 Priority Wave: You are an assigned partner for this block.'
                  : '⚡ Fallback Wave: Hostel-wide pool activated.'}
              </p>
            </div>

            {/* Countdown Ring / Timer */}
            <div className="flex items-center gap-3 bg-[#050705] px-4 py-2.5 rounded-2xl border border-[#8FFF00]/40">
              <Clock className="w-5 h-5 text-[#8FFF00] animate-spin" />
              <div>
                <span className="text-[10px] text-[#929B90] block uppercase font-bold">Expires In</span>
                <span className="font-mono font-black text-lg text-[#8FFF00]">{remainingSeconds}s</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2 border-t border-[#263323]">
            <button
              onClick={() => handleAcceptOrder(incomingRequest.orderId)}
              className="w-full sm:w-auto btn-lime px-8 py-3.5 rounded-xl font-black text-sm flex-1 flex items-center justify-center gap-2"
            >
              Accept Delivery (Earn ₹{partner.earningPerDelivery || 15}) →
            </button>
            <button
              onClick={() => handleRejectOrder(incomingRequest.orderId)}
              className="w-full sm:w-auto bg-[#151F15] hover:bg-[#263323] text-[#B1B9AF] hover:text-[#FF5555] px-6 py-3.5 rounded-xl font-bold text-sm border border-[#263323] transition"
            >
              Decline Request
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-[#263323]">
        <nav className="flex space-x-8 text-sm font-bold">
          <button
            onClick={() => setActiveTab('active')}
            className={`pb-3 transition-colors ${
              activeTab === 'active'
                ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                : 'text-[#929B90] hover:text-[#F5F7F2]'
            }`}
          >
            Active Orders ({activeOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 transition-colors ${
              activeTab === 'history'
                ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                : 'text-[#929B90] hover:text-[#F5F7F2]'
            }`}
          >
            Delivery History ({historyData.orders.length})
          </button>
          <button
            onClick={() => setActiveTab('settlements')}
            className={`pb-3 transition-colors ${
              activeTab === 'settlements'
                ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                : 'text-[#929B90] hover:text-[#F5F7F2]'
            }`}
          >
            Weekly Settlements & Payouts ({settlementData.batches?.length || 0})
          </button>
        </nav>
      </div>

      {/* TAB 1: ACTIVE ORDERS */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {activeOrders.length === 0 ? (
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-12 text-center space-y-3">
              <Truck className="w-12 h-12 text-[#929B90] mx-auto opacity-50" />
              <h3 className="font-display font-bold text-lg text-[#F5F7F2]">No Active Orders Right Now</h3>
              <p className="text-xs text-[#B1B9AF] max-w-sm mx-auto">
                {partner.isOnline
                  ? 'Your status is Online. Keep this tab open; when students in your hostel place an order, you will receive an instant allocation ping.'
                  : 'You are currently offline. Turn your availability Online above to start receiving delivery requests.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeOrders.map((order) => (
                <div
                  key={order._id}
                  className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-5 shadow-xl flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                      <div>
                        <span className="font-mono font-bold text-sm text-[#8FFF00]">{order.orderNumber}</span>
                        <p className="text-[10px] text-[#929B90]">Ordered by {order.studentId?.name || 'Student'}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/30">
                        {order.orderStatus}
                      </span>
                    </div>

                    {/* Locations */}
                    <div className="space-y-2 text-xs">
                      <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] space-y-1">
                        <span className="text-[10px] text-[#8FFF00] uppercase font-bold flex items-center gap-1">
                          <PackageCheck className="w-3.5 h-3.5" /> 1. Pickup From Hub
                        </span>
                        <p className="font-bold text-[#F5F7F2]">{order.inventoryLocationId?.name || 'Central Hub'}</p>
                        <p className="text-[11px] text-[#B1B9AF]">{order.inventoryLocationId?.address || 'Campus Hub'}</p>
                      </div>

                      <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] space-y-1">
                        <span className="text-[10px] text-[#FFB547] uppercase font-bold flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> 2. Deliver To Room
                        </span>
                        <p className="font-bold text-[#F5F7F2]">
                          {order.hostelId?.name} — {order.blockId?.name}
                        </p>
                        <p className="text-xs text-[#8FFF00] font-black">Room Number: {order.roomNumber}</p>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#929B90]">Packaged Items ({order.items?.length})</span>
                      <div className="space-y-1 max-h-24 overflow-y-auto pr-1 text-xs">
                        {order.items?.map((item, idx) => (
                          <div key={idx} className="flex justify-between py-0.5 border-b border-[#263323]/40">
                            <span className="text-[#F5F7F2] truncate">{item.name} x{item.quantity}</span>
                            <span className="font-mono text-[#8FFF00]">₹{item.subtotal >= 100 ? (item.subtotal / 100).toFixed(2) : item.subtotal}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions according to lifecycle state */}
                  <div className="pt-4 border-t border-[#263323]">
                    {['ACCEPTED', 'PARTNER_ASSIGNED'].includes(order.orderStatus) && (
                      <button
                        onClick={() => handleProgressStatus(order._id, 'PACKING')}
                        className="w-full btn-lime py-2.5 rounded-xl text-xs font-bold"
                      >
                        Start Packing Items at Hub →
                      </button>
                    )}

                    {order.orderStatus === 'PACKING' && (
                      <button
                        onClick={() => handleProgressStatus(order._id, 'PICKED_UP')}
                        className="w-full bg-[#151F15] hover:bg-[#8FFF00] text-[#8FFF00] hover:text-[#050705] border border-[#8FFF00] py-2.5 rounded-xl text-xs font-bold transition"
                      >
                        Confirm Items Picked Up →
                      </button>
                    )}

                    {order.orderStatus === 'PICKED_UP' && (
                      <button
                        onClick={() => handleProgressStatus(order._id, 'OUT_FOR_DELIVERY')}
                        className="w-full btn-lime py-2.5 rounded-xl text-xs font-bold"
                      >
                        Depart for Hostel Delivery →
                      </button>
                    )}

                    {order.orderStatus === 'OUT_FOR_DELIVERY' && (
                      <button
                        onClick={() => {
                          setSelectedOrderForOtp(order);
                          setOtpModalOpen(true);
                        }}
                        className="w-full bg-gradient-to-r from-[#8FFF00] to-[#70CC00] text-[#050705] py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg"
                      >
                        <KeyRound className="w-4 h-4" /> Enter Student OTP to Complete Delivery
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DELIVERY HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-[#263323]">
            <h3 className="font-display font-black text-lg text-[#F5F7F2]">Completed Deliveries Ledger</h3>
            <p className="text-xs text-[#B1B9AF]">Verified deliveries completed via student OTP</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] text-[#929B90] uppercase font-mono tracking-wider border-b border-[#263323]">
                <tr>
                  <th className="py-3 px-6">Order ID</th>
                  <th className="py-3 px-6">Destination</th>
                  <th className="py-3 px-6">Delivered At</th>
                  <th className="py-3 px-6">Items Count</th>
                  <th className="py-3 px-6 text-right">Commission</th>
                  <th className="py-3 px-6 text-right">Payout Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263323] text-[#B1B9AF]">
                {historyData.orders.map((order) => {
                  const earn = historyData.earnings.find(
                    (e) => (e.orderId?._id || e.orderId)?.toString() === order._id.toString()
                  );

                  return (
                    <tr key={order._id} className="hover:bg-[#151F15]/50 transition-colors">
                      <td className="py-3.5 px-6 font-mono text-[#8FFF00] font-bold">
                        {order.orderNumber}
                      </td>
                      <td className="py-3.5 px-6">
                        {order.hostelId?.name} — {order.blockId?.name} (Room {order.roomNumber})
                      </td>
                      <td className="py-3.5 px-6 text-[11px]">
                        {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : 'Recently'}
                      </td>
                      <td className="py-3.5 px-6">{order.items?.length || 0} items</td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#8FFF00]">
                        ₹{earn?.amount || partner.earningPerDelivery || 15}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            earn?.payoutStatus === 'PAID'
                              ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                              : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                          }`}
                        >
                          {earn?.payoutStatus || 'UNPAID'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {historyData.orders.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#929B90]">
                      No deliveries completed yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: WEEKLY SETTLEMENTS & PAYOUTS */}
      {activeTab === 'settlements' && (
        <div className="space-y-6">
          {/* Financial Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Unsettled (Eligible)</span>
              <p className="font-display font-black text-2xl text-[#FFB547]">
                ₹{((settlementData.stats?.unsettledPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#B1B9AF]">Awaiting weekly cutoff</span>
            </div>

            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">In Review</span>
              <p className="font-display font-black text-2xl text-[#78A0FF]">
                ₹{((settlementData.stats?.awaitingReviewPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#B1B9AF]">Batched for admin review</span>
            </div>

            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Approved Payable</span>
              <p className="font-display font-black text-2xl text-[#8FFF00]">
                ₹{((settlementData.stats?.approvedPayablePaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#B1B9AF]">Ready for manual payout</span>
            </div>

            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Total Settled</span>
              <p className="font-display font-black text-2xl text-[#F5F7F2]">
                ₹{((settlementData.stats?.settledPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#B1B9AF]">Disbursed to your account</span>
            </div>
          </div>

          {/* Batches Table */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
            <div className="p-6 border-b border-[#263323] flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-lg text-[#F5F7F2]">Weekly Settlement Batches</h3>
                <p className="text-xs text-[#B1B9AF]">Audited weekly batches approved by Master Admin</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151F15] text-[#929B90] uppercase font-mono tracking-wider border-b border-[#263323]">
                  <tr>
                    <th className="py-3 px-6">Batch ID</th>
                    <th className="py-3 px-6">Period</th>
                    <th className="py-3 px-6 text-center">Deliveries</th>
                    <th className="py-3 px-6 text-right">Net Payable</th>
                    <th className="py-3 px-6 text-center">Status</th>
                    <th className="py-3 px-6 text-right">Payout Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263323] text-[#B1B9AF]">
                  {settlementData.batches?.map((batch) => (
                    <tr key={batch._id} className="hover:bg-[#151F15]/50 transition-colors">
                      <td className="py-3.5 px-6 font-mono text-[#8FFF00] font-bold">
                        {batch.batchId}
                      </td>
                      <td className="py-3.5 px-6">
                        {batch.periodIdentifier || `${new Date(batch.periodStart).toLocaleDateString()} - ${new Date(batch.periodEnd).toLocaleDateString()}`}
                      </td>
                      <td className="py-3.5 px-6 text-center font-bold text-[#F5F7F2]">
                        {batch.earningCount} drops
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#8FFF00]">
                        ₹{((batch.netPayablePaise || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-6 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            batch.batchStatus === 'PAID'
                              ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                              : batch.batchStatus === 'APPROVED'
                              ? 'bg-[#151F15] text-[#78A0FF] border border-[#78A0FF]/40'
                              : batch.batchStatus === 'REJECTED'
                              ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40'
                              : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                          }`}
                        >
                          {batch.batchStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-[11px] text-[#F5F7F2]">
                        {batch.payoutReference ? (
                          <span>
                            {batch.payoutMethod}: {batch.payoutReference}
                          </span>
                        ) : (
                          <span className="text-[#929B90] italic">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!settlementData.batches || settlementData.batches.length === 0) && (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-[#929B90]">
                        No weekly settlement batches generated yet. Unsettled earnings will be batched during the next scheduled cutoff.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DELIVERY OTP VERIFICATION MODAL */}
      {otpModalOpen && selectedOrderForOtp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#8FFF00]/50 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <div className="flex items-center gap-2 text-[#8FFF00]">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-display font-black text-lg text-[#F5F7F2]">Verify Handover OTP</h3>
              </div>
              <button
                onClick={() => setOtpModalOpen(false)}
                className="p-1 text-[#929B90] hover:text-[#F5F7F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#B1B9AF]">
              Ask the student at <strong>Room {selectedOrderForOtp.roomNumber}</strong> for their 4-digit order confirmation OTP displayed on their EatLays tracking screen.
            </p>

            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  4-Digit Student OTP
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 5812"
                  autoFocus
                  required
                  className="w-full bg-[#151F15] border-2 border-[#263323] focus:border-[#8FFF00] text-center text-3xl font-mono font-black tracking-widest text-[#8FFF00] rounded-2xl py-3 outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOtpModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-3 rounded-xl font-bold text-xs border border-[#263323]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifyingOtp || enteredOtp.length !== 4}
                  className="w-2/3 btn-lime py-3 rounded-xl font-black text-xs disabled:opacity-50"
                >
                  {verifyingOtp ? 'Verifying OTP...' : 'Confirm & Complete Handover →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PartnerDashboard;
