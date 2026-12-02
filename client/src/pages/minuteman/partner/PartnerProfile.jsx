import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../hooks/useAuth';
import {
  User,
  Power,
  RotateCw,
  Building,
  MapPin,
  Phone,
  ShieldCheck,
  AlertTriangle,
  IndianRupee,
  Package,
  Clock,
  ArrowRight,
  Shield,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';

const PartnerProfile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [partner, setPartner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/partner/profile');
      setPartner(data);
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
    fetchProfile();
  }, [navigate]);

  const handleToggleOnline = async () => {
    if (!partner) return;
    setTogglingOnline(true);
    try {
      const targetState = !partner.isOnline;
      const { data } = await axios.post('/api/minuteman/partner/toggle-status', {
        isOnline: targetState,
      });

      setPartner(data.partner);
      toast.success(data.message || (targetState ? 'You are now ONLINE' : 'You are now OFFLINE'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability status');
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleDeactivate = async (e) => {
    e.preventDefault();
    setDeactivating(true);
    try {
      const { data } = await axios.post('/api/minuteman/partner/deactivate', {
        reason: deactivateReason,
      });
      setPartner(data.partner);
      setShowDeactivateModal(false);
      toast.success('Deactivation request recorded. Account set offline.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit deactivation request');
    } finally {
      setDeactivating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#050705]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  if (!partner) return null;

  const isApproved = partner.verificationStatus === 'APPROVED';
  const isSuspended = partner.isSuspended || partner.verificationStatus === 'SUSPENDED';
  const payoutRupees = (partner.deliveryPayoutPaise ? partner.deliveryPayoutPaise / 100 : 15).toFixed(2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-widest text-[#8FFF00] uppercase font-mono">
              Partner Profile
            </span>
            <span className="text-xs text-[#929B90] font-mono">• {partner.partnerId || 'MM-PTR'}</span>
          </div>
          <h1 className="font-display font-black text-3xl text-[#F5F7F2] mt-1">{partner.fullName || user?.name}</h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/minuteman/partner/application-status"
            className="px-3.5 py-2 rounded-xl bg-[#101710] border border-[#263323] text-xs font-bold text-[#F5F7F2] hover:border-[#8FFF00]/40 transition"
          >
            Application Status
          </Link>
          <button
            onClick={fetchProfile}
            className="px-3.5 py-2 rounded-xl bg-[#101710] border border-[#263323] text-xs font-bold text-[#F5F7F2] flex items-center gap-2 hover:border-[#8FFF00]/50 transition"
          >
            <RotateCw className="w-4 h-4 text-[#8FFF00]" />
          </button>
        </div>
      </div>

      {/* Suspension Alert Banner */}
      {isSuspended && (
        <div className="mb-6 p-5 rounded-3xl bg-[#FF5555]/10 border border-[#FF5555]/30 flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-[#FF5555] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#FF5555] uppercase tracking-wider">Partner Account Suspended</h3>
            <p className="text-xs text-[#F5F7F2] mt-1">{partner.suspensionReason || 'Account suspended by Master Admin.'}</p>
            <p className="text-[11px] text-[#929B90] mt-1">
              While suspended, you cannot go online or receive order dispatches. Contact campus admin for resolution.
            </p>
          </div>
        </div>
      )}

      {/* Live Availability Card */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-xl mb-8 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#929B90]">Operational Availability</span>
            <div className="flex items-center gap-3 mt-1">
              <span
                className={`w-3 h-3 rounded-full ${
                  partner.isOnline ? 'bg-[#8FFF00] animate-pulse' : 'bg-[#929B90]'
                }`}
              />
              <h2 className="text-2xl font-bold text-[#F5F7F2]">
                {partner.isOnline ? 'You are ONLINE' : 'You are OFFLINE'}
              </h2>
            </div>
            <p className="text-xs text-[#B1B9AF] mt-1">
              {partner.isOnline
                ? 'Ready for dispatch. Orders in your assigned block will ping your device.'
                : 'Offline. Switch to online when ready to accept hostel deliveries.'}
            </p>
            {partner.lastAvailabilityChangeAt && (
              <p className="text-[10px] font-mono text-[#929B90] mt-2 flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Last changed: {new Date(partner.lastAvailabilityChangeAt).toLocaleTimeString()}
              </p>
            )}
          </div>

          <button
            onClick={handleToggleOnline}
            disabled={togglingOnline || isSuspended || !isApproved || !partner.isActive}
            className={`px-6 py-3.5 rounded-2xl font-black text-sm flex items-center gap-3 transition shadow-lg ${
              isSuspended || !isApproved || !partner.isActive
                ? 'bg-[#151F15] text-[#929B90] border border-[#263323] cursor-not-allowed opacity-60'
                : partner.isOnline
                ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40 hover:bg-[#FF5555]/10'
                : 'bg-[#8FFF00] text-[#050705] hover:brightness-110 shadow-[#8FFF00]/25'
            }`}
          >
            <Power className={`w-5 h-5 ${togglingOnline ? 'animate-spin' : ''}`} />
            {togglingOnline
              ? 'Updating...'
              : partner.isOnline
              ? 'Go Offline'
              : 'Go Online'}
          </button>
        </div>
      </div>

      {/* Grid of Profile Attributes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Residential Assignment */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#263323]">
            <Building className="w-5 h-5 text-[#8FFF00]" />
            <h3 className="font-bold text-sm text-[#F5F7F2]">Residential Assignment</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-[#929B90]">Hostel</span>
              <span className="font-bold text-[#F5F7F2]">{partner.hostelId?.name || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Primary Block</span>
              <span className="font-bold text-[#8FFF00] font-mono">{partner.primaryBlockId?.name || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Fulfilment Hub</span>
              <span className="font-bold text-[#F5F7F2]">{partner.locationId?.name || 'Campus Central Hub'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Hostel Category</span>
              <span className="font-mono text-[#F5F7F2]">{partner.hostelId?.category || 'BOYS'}</span>
            </div>
          </div>
        </div>

        {/* Capacity & Financial Terms */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#263323]">
            <Zap className="w-5 h-5 text-[#8FFF00]" />
            <h3 className="font-bold text-sm text-[#F5F7F2]">Capacity & Payout Terms</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-[#929B90]">Fixed Payout per Drop</span>
              <span className="font-bold text-[#8FFF00] flex items-center font-mono">
                <IndianRupee className="w-3.5 h-3.5" />
                {payoutRupees} ({partner.deliveryPayoutPaise || 1500} paise)
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Max Active Orders Limit</span>
              <span className="font-bold text-[#F5F7F2] font-mono">{partner.maxActiveOrders || 2} simultaneous</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Current Active Orders</span>
              <span className="font-bold text-[#F5F7F2] font-mono">{partner.currentActiveOrders || 0}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#151F15]">
              <span className="text-[#929B90]">Account Status</span>
              <span className="font-bold text-[#8FFF00]">{partner.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Account Deactivation Option */}
      <div className="p-6 rounded-3xl bg-[#101710] border border-[#263323] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-xs font-bold text-[#F5F7F2]">Deactivation or Shift Resignation</h4>
          <p className="text-[11px] text-[#929B90] mt-0.5">
            Temporarily pause your partnership or request account deactivation if moving hostels.
          </p>
        </div>
        <button
          onClick={() => setShowDeactivateModal(true)}
          className="px-4 py-2 rounded-xl bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30 text-xs font-bold hover:bg-[#FF5555]/10 transition"
        >
          Request Deactivation
        </button>
      </div>

      {/* Deactivation Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-2">Request Account Deactivation</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              This will set your partner status offline and notify campus administration.
            </p>
            <form onSubmit={handleDeactivate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#929B90] mb-1">Reason for Deactivation</label>
                <textarea
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder="e.g. Completed semester, relocated hostel, exam preparation"
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] focus:border-[#8FFF00] outline-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeactivateModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deactivating}
                  className="px-4 py-2 rounded-xl bg-[#FF5555] text-white text-xs font-bold"
                >
                  {deactivating ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PartnerProfile;
