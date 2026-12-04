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
        style: { border: '1px solid #EBEBEB', background: '#FFFFFF', color: '#222222' },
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
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-[#222222] space-y-8">
      {/* Top Bar with Online/Offline Switch */}
      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-2xl sm:text-3xl text-[#222222]">
              Partner Console
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                partner.isOnline
                  ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                  : 'bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]'
              }`}
            >
              {partner.isOnline ? '● Online & Receiving' : '○ Offline'}
            </span>
          </div>
          <p className="text-xs text-[#6A6A6A]">
            Assigned to: <strong className="text-[#222222]">{partner.hostelId?.name}</strong> • Primary Block:{' '}
            <strong className="text-[#E23744]">{partner.primaryBlockId?.name}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={handleToggleOnline}
            disabled={togglingOnline}
            className={`flex-1 md:flex-none justify-center px-6 py-3 min-h-[48px] rounded-2xl font-black text-sm flex items-center gap-2.5 transition-all shadow-lg ${
              partner.isOnline
                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4] hover:bg-[#FFF1F2]'
                : 'btn-lime'
            }`}
          >
            <Power className="w-4 h-4" />
            {partner.isOnline ? 'Go Offline' : 'Go Online Now'}
          </button>

          <button
            onClick={fetchPartnerData}
            className="w-12 h-12 shrink-0 flex items-center justify-center rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] text-[#6A6A6A] hover:text-[#E23744] transition"
            title="Refresh"
            aria-label="Refresh partner console"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Active Deliveries</span>
          <p className="font-display font-black text-2xl text-[#E23744]">{activeOrders.length}</p>
          <span className="text-[10px] text-[#6A6A6A]">Max limit: {partner.maxActiveOrders || 2} orders</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Total Completed</span>
          <p className="font-display font-black text-2xl text-[#222222]">{partner.totalDeliveries || 0}</p>
          <span className="text-[10px] text-[#6A6A6A]">Lifetime drops</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Total Earnings</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{partner.totalEarnings >= 100 ? (partner.totalEarnings / 100).toFixed(2) : Number(partner.totalEarnings || 0).toFixed(2)}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">
            ₹{partner.deliveryPayoutRupees || (partner.deliveryPayoutPaise ? (partner.deliveryPayoutPaise / 100).toFixed(2) : '15.00')} per drop
          </span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Unpaid Earnings</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{((partner.totalEarnings || 0) - (partner.paidEarnings || 0)) >= 100 
              ? (((partner.totalEarnings || 0) - (partner.paidEarnings || 0)) / 100).toFixed(2) 
              : Number(((partner.totalEarnings || 0) - (partner.paidEarnings || 0))).toFixed(2)}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">Processed by Campus Admin</span>
        </div>
      </div>

      {/* INCOMING ALLOCATION REQUEST MODAL / POPUP */}
      {incomingRequest && (
        <div className="bg-[#F7F7F7] border-2 border-[#E23744] rounded-3xl p-6 sm:p-8 shadow-subtle animate-pulse space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E23744] text-[#FFFFFF] text-xs font-black uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" /> Incoming Order: {incomingRequest.orderNumber}
              </span>
              <h2 className="font-display font-black text-xl text-[#222222]">
                Deliver to {incomingRequest.hostelName} — {incomingRequest.blockName} (Room {incomingRequest.roomNumber})
              </h2>
              <p className="text-xs text-[#6A6A6A]">
                {incomingRequest.wave === 'PRIMARY_BLOCK'
                  ? '🎯 Priority Wave: You are an assigned partner for this block.'
                  : '⚡ Fallback Wave: Hostel-wide pool activated.'}
              </p>
            </div>

            {/* Countdown Ring / Timer */}
            <div className="flex items-center gap-3 bg-[#FFFFFF] px-4 py-2.5 rounded-2xl border border-[#FFE1E4]">
              <Clock className="w-5 h-5 text-[#E23744] animate-spin" />
              <div>
                <span className="text-[10px] text-[#6A6A6A] block uppercase font-bold">Expires In</span>
                <span className="font-mono font-black text-lg text-[#E23744]">{remainingSeconds}s</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2 border-t border-[#EBEBEB]">
            <button
              onClick={() => handleAcceptOrder(incomingRequest.orderId)}
              className="w-full sm:w-auto btn-lime px-8 py-3.5 rounded-xl font-black text-sm flex-1 flex items-center justify-center gap-2"
            >
              Accept Delivery (Earn ₹{partner.earningPerDelivery || 15}) →
            </button>
            <button
              onClick={() => handleRejectOrder(incomingRequest.orderId)}
              className="w-full sm:w-auto bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[#6A6A6A] hover:text-[#E23744] px-6 py-3.5 rounded-xl font-bold text-sm border border-[#EBEBEB] transition"
            >
              Decline Request
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div>
        <nav className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 text-sm font-semibold">
          <button
            onClick={() => setActiveTab('active')}
            className={`shrink-0 h-11 sm:h-10 px-4 rounded-full whitespace-nowrap transition-colors ${
              activeTab === 'active'
                ? 'bg-[#222222] text-white'
                : 'bg-[#F3F3F3] text-[#484848] hover:bg-[#EBEBEB]'
            }`}
          >
            Active Orders ({activeOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`shrink-0 h-11 sm:h-10 px-4 rounded-full whitespace-nowrap transition-colors ${
              activeTab === 'history'
                ? 'bg-[#222222] text-white'
                : 'bg-[#F3F3F3] text-[#484848] hover:bg-[#EBEBEB]'
            }`}
          >
            Delivery History ({historyData.orders.length})
          </button>
          <button
            onClick={() => setActiveTab('settlements')}
            className={`shrink-0 h-11 sm:h-10 px-4 rounded-full whitespace-nowrap transition-colors ${
              activeTab === 'settlements'
                ? 'bg-[#222222] text-white'
                : 'bg-[#F3F3F3] text-[#484848] hover:bg-[#EBEBEB]'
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
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-12 text-center space-y-3">
              <Truck className="w-12 h-12 text-[#6A6A6A] mx-auto opacity-50" />
              <h3 className="font-display font-bold text-lg text-[#222222]">No Active Orders Right Now</h3>
              <p className="text-xs text-[#6A6A6A] max-w-sm mx-auto">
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
                  className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-5 shadow-subtle flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
                      <div>
                        <span className="font-mono font-bold text-sm text-[#E23744]">{order.orderNumber}</span>
                        <p className="text-[10px] text-[#6A6A6A]">Ordered by {order.studentId?.name || 'Student'}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                        {order.orderStatus}
                      </span>
                    </div>

                    {/* Locations */}
                    <div className="space-y-2 text-xs">
                      <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] space-y-1">
                        <span className="text-[10px] text-[#E23744] uppercase font-bold flex items-center gap-1">
                          <PackageCheck className="w-3.5 h-3.5" /> 1. Pickup From Hub
                        </span>
                        <p className="font-bold text-[#222222]">{order.inventoryLocationId?.name || 'Central Hub'}</p>
                        <p className="text-[11px] text-[#6A6A6A]">{order.inventoryLocationId?.address || 'Campus Hub'}</p>
                      </div>

                      <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] space-y-1">
                        <span className="text-[10px] text-[#E23744] uppercase font-bold flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> 2. Deliver To Room
                        </span>
                        <p className="font-bold text-[#222222]">
                          {order.hostelId?.name} — {order.blockId?.name}
                        </p>
                        <p className="text-xs text-[#E23744] font-black">Room Number: {order.roomNumber}</p>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#6A6A6A]">Packaged Items ({order.items?.length})</span>
                      <div className="space-y-1 max-h-24 overflow-y-auto pr-1 text-xs">
                        {order.items?.map((item, idx) => (
                          <div key={idx} className="flex justify-between py-0.5 border-b border-[#EBEBEB]">
                            <span className="text-[#222222] truncate">{item.name} x{item.quantity}</span>
                            <span className="font-mono text-[#E23744]">₹{item.subtotal >= 100 ? (item.subtotal / 100).toFixed(2) : item.subtotal}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions according to lifecycle state */}
                  <div className="pt-4 border-t border-[#EBEBEB]">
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
                        className="w-full bg-[#F7F7F7] hover:bg-[#C81E2E] text-[#E23744] hover:text-[#FFFFFF] border border-[#E23744] py-2.5 rounded-xl text-xs font-bold transition"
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
                        className="w-full bg-[#E23744] hover:bg-[#C81E2E] text-[#FFFFFF] py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg"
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
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
          <div className="p-6 border-b border-[#EBEBEB]">
            <h3 className="font-display font-black text-lg text-[#222222]">Completed Deliveries Ledger</h3>
            <p className="text-xs text-[#6A6A6A]">Verified deliveries completed via student OTP</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F7] text-[#6A6A6A] uppercase font-mono tracking-wider border-b border-[#EBEBEB]">
                <tr>
                  <th className="py-3 px-6">Order ID</th>
                  <th className="py-3 px-6">Destination</th>
                  <th className="py-3 px-6">Delivered At</th>
                  <th className="py-3 px-6">Items Count</th>
                  <th className="py-3 px-6 text-right">Commission</th>
                  <th className="py-3 px-6 text-right">Payout Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB] text-[#6A6A6A]">
                {historyData.orders.map((order) => {
                  const earn = historyData.earnings.find(
                    (e) => (e.orderId?._id || e.orderId)?.toString() === order._id.toString()
                  );

                  return (
                    <tr key={order._id} className="hover:bg-[#F7F7F7] transition-colors">
                      <td className="py-3.5 px-6 font-mono text-[#E23744] font-bold">
                        {order.orderNumber}
                      </td>
                      <td className="py-3.5 px-6">
                        {order.hostelId?.name} — {order.blockId?.name} (Room {order.roomNumber})
                      </td>
                      <td className="py-3.5 px-6 text-[11px]">
                        {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : 'Recently'}
                      </td>
                      <td className="py-3.5 px-6">{order.items?.length || 0} items</td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#E23744]">
                        ₹{earn?.amount || partner.earningPerDelivery || 15}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            earn?.payoutStatus === 'PAID'
                              ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                              : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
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
                    <td colSpan="6" className="py-8 text-center text-[#6A6A6A]">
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
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Unsettled (Eligible)</span>
              <p className="font-display font-black text-2xl text-[#E23744]">
                ₹{((settlementData.stats?.unsettledPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#6A6A6A]">Awaiting weekly cutoff</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">In Review</span>
              <p className="font-display font-black text-2xl text-[#222222]">
                ₹{((settlementData.stats?.awaitingReviewPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#6A6A6A]">Batched for admin review</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Approved Payable</span>
              <p className="font-display font-black text-2xl text-[#E23744]">
                ₹{((settlementData.stats?.approvedPayablePaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#6A6A6A]">Ready for manual payout</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">Total Settled</span>
              <p className="font-display font-black text-2xl text-[#222222]">
                ₹{((settlementData.stats?.settledPaise || 0) / 100).toFixed(2)}
              </p>
              <span className="text-[10px] text-[#6A6A6A]">Disbursed to your account</span>
            </div>
          </div>

          {/* Batches Table */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
            <div className="p-6 border-b border-[#EBEBEB] flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-lg text-[#222222]">Weekly Settlement Batches</h3>
                <p className="text-xs text-[#6A6A6A]">Audited weekly batches approved by Master Admin</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F7F7] text-[#6A6A6A] uppercase font-mono tracking-wider border-b border-[#EBEBEB]">
                  <tr>
                    <th className="py-3 px-6">Batch ID</th>
                    <th className="py-3 px-6">Period</th>
                    <th className="py-3 px-6 text-center">Deliveries</th>
                    <th className="py-3 px-6 text-right">Net Payable</th>
                    <th className="py-3 px-6 text-center">Status</th>
                    <th className="py-3 px-6 text-right">Payout Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEBEB] text-[#6A6A6A]">
                  {settlementData.batches?.map((batch) => (
                    <tr key={batch._id} className="hover:bg-[#F7F7F7] transition-colors">
                      <td className="py-3.5 px-6 font-mono text-[#E23744] font-bold">
                        {batch.batchId}
                      </td>
                      <td className="py-3.5 px-6">
                        {batch.periodIdentifier || `${new Date(batch.periodStart).toLocaleDateString()} - ${new Date(batch.periodEnd).toLocaleDateString()}`}
                      </td>
                      <td className="py-3.5 px-6 text-center font-bold text-[#222222]">
                        {batch.earningCount} drops
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#E23744]">
                        ₹{((batch.netPayablePaise || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-6 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            batch.batchStatus === 'PAID'
                              ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                              : batch.batchStatus === 'APPROVED'
                              ? 'bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB]'
                              : batch.batchStatus === 'REJECTED'
                              ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                              : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                          }`}
                        >
                          {batch.batchStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-[11px] text-[#222222]">
                        {batch.payoutReference ? (
                          <span>
                            {batch.payoutMethod}: {batch.payoutReference}
                          </span>
                        ) : (
                          <span className="text-[#6A6A6A] italic">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!settlementData.batches || settlementData.batches.length === 0) && (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-[#6A6A6A]">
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
        <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#FFE1E4] rounded-t-[28px] sm:rounded-3xl p-5 sm:p-8 safe-pb max-w-md w-full shadow-card space-y-6 animate-sheet-up">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <div className="flex items-center gap-2 text-[#E23744]">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-display font-black text-lg text-[#222222]">Verify Handover OTP</h3>
              </div>
              <button
                type="button"
                onClick={() => setOtpModalOpen(false)}
                aria-label="Close OTP dialog"
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#6A6A6A]">
              Ask the student at <strong>Room {selectedOrderForOtp.roomNumber}</strong> for their 4-digit order confirmation OTP displayed on their EatLays tracking screen.
            </p>

            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  4-Digit Student OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={4}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 5812"
                  autoFocus
                  required
                  className="w-full bg-[#F7F7F7] border-2 border-[#EBEBEB] focus:border-[#E23744] text-center text-3xl font-mono font-black tracking-widest text-[#E23744] rounded-2xl py-3 outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOtpModalOpen(false)}
                  className="w-1/3 bg-[#F7F7F7] text-[#6A6A6A] py-3 rounded-xl font-bold text-xs border border-[#EBEBEB]"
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
