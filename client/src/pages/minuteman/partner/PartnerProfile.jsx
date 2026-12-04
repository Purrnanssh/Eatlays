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
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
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
            <span className="text-[10px] font-black tracking-widest text-[#E23744] uppercase font-mono">
              Partner Profile
            </span>
            <span className="text-xs text-[#6A6A6A] font-mono">• {partner.partnerId || 'MM-PTR'}</span>
          </div>
          <h1 className="font-display font-black text-3xl text-[#222222] mt-1">{partner.fullName || user?.name}</h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/minuteman/partner/application-status"
            className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB] text-xs font-bold text-[#222222] hover:border-[#FFE1E4] transition"
          >
            Application Status
          </Link>
          <button
            onClick={fetchProfile}
            className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB] text-xs font-bold text-[#222222] flex items-center gap-2 hover:border-[#FFE1E4] transition"
          >
            <RotateCw className="w-4 h-4 text-[#E23744]" />
          </button>
        </div>
      </div>

      {/* Suspension Alert Banner */}
      {isSuspended && (
        <div className="mb-6 p-5 rounded-3xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-[#E23744] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#E23744] uppercase tracking-wider">Partner Account Suspended</h3>
            <p className="text-xs text-[#222222] mt-1">{partner.suspensionReason || 'Account suspended by Master Admin.'}</p>
            <p className="text-[11px] text-[#6A6A6A] mt-1">
              While suspended, you cannot go online or receive order dispatches. Contact campus admin for resolution.
            </p>
          </div>
        </div>
      )}

      {/* Live Availability Card */}
      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 shadow-subtle mb-8 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#6A6A6A]">Operational Availability</span>
            <div className="flex items-center gap-3 mt-1">
              <span
                className={`w-3 h-3 rounded-full ${
                  partner.isOnline ? 'bg-[#E23744] animate-pulse' : 'bg-[#DDDDDD]'
                }`}
              />
              <h2 className="text-2xl font-bold text-[#222222]">
                {partner.isOnline ? 'You are ONLINE' : 'You are OFFLINE'}
              </h2>
            </div>
            <p className="text-xs text-[#6A6A6A] mt-1">
              {partner.isOnline
                ? 'Ready for dispatch. Orders in your assigned block will ping your device.'
                : 'Offline. Switch to online when ready to accept hostel deliveries.'}
            </p>
            {partner.lastAvailabilityChangeAt && (
              <p className="text-[10px] font-mono text-[#6A6A6A] mt-2 flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Last changed: {new Date(partner.lastAvailabilityChangeAt).toLocaleTimeString()}
              </p>
            )}
          </div>

          <button
            onClick={handleToggleOnline}
            disabled={togglingOnline || isSuspended || !isApproved || !partner.isActive}
            className={`w-full sm:w-auto justify-center px-6 py-3.5 min-h-[48px] rounded-2xl font-black text-sm flex items-center gap-3 transition shadow-lg ${
              isSuspended || !isApproved || !partner.isActive
                ? 'bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB] cursor-not-allowed opacity-60'
                : partner.isOnline
                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4] hover:bg-[#FFF1F2]'
                : 'bg-[#E23744] text-[#FFFFFF] hover:brightness-110 shadow-subtle'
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
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#EBEBEB]">
            <Building className="w-5 h-5 text-[#E23744]" />
            <h3 className="font-bold text-sm text-[#222222]">Residential Assignment</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6A6A6A]">Hostel</span>
              <span className="font-bold text-[#222222]">{partner.hostelId?.name || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Primary Block</span>
              <span className="font-bold text-[#E23744] font-mono">{partner.primaryBlockId?.name || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Fulfilment Hub</span>
              <span className="font-bold text-[#222222]">{partner.locationId?.name || 'Campus Central Hub'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Hostel Category</span>
              <span className="font-mono text-[#222222]">{partner.hostelId?.category || 'BOYS'}</span>
            </div>
          </div>
        </div>

        {/* Capacity & Financial Terms */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#EBEBEB]">
            <Zap className="w-5 h-5 text-[#E23744]" />
            <h3 className="font-bold text-sm text-[#222222]">Capacity & Payout Terms</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6A6A6A]">Fixed Payout per Drop</span>
              <span className="font-bold text-[#E23744] flex items-center font-mono">
                <IndianRupee className="w-3.5 h-3.5" />
                {payoutRupees} ({partner.deliveryPayoutPaise || 1500} paise)
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Max Active Orders Limit</span>
              <span className="font-bold text-[#222222] font-mono">{partner.maxActiveOrders || 2} simultaneous</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Current Active Orders</span>
              <span className="font-bold text-[#222222] font-mono">{partner.currentActiveOrders || 0}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-[#EBEBEB]">
              <span className="text-[#6A6A6A]">Account Status</span>
              <span className="font-bold text-[#E23744]">{partner.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Account Deactivation Option */}
      <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#EBEBEB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-xs font-bold text-[#222222]">Deactivation or Shift Resignation</h4>
          <p className="text-[11px] text-[#6A6A6A] mt-0.5">
            Temporarily pause your partnership or request account deactivation if moving hostels.
          </p>
        </div>
        <button
          onClick={() => setShowDeactivateModal(true)}
          className="px-4 py-2 rounded-xl bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4] text-xs font-bold hover:bg-[#C81E2E] transition"
        >
          Request Deactivation
        </button>
      </div>

      {/* Deactivation Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 safe-pb max-w-md w-full shadow-card animate-sheet-up">
            <h3 className="font-bold text-lg text-[#222222] mb-2">Request Account Deactivation</h3>
            <p className="text-xs text-[#6A6A6A] mb-4">
              This will set your partner status offline and notify campus administration.
            </p>
            <form onSubmit={handleDeactivate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6A6A6A] mb-1">Reason for Deactivation</label>
                <textarea
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder="e.g. Completed semester, relocated hostel, exam preparation"
                  rows={3}
                  className="input-field bg-[#F7F7F7]"
                  required
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeactivateModal(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#F7F7F7] text-sm sm:text-xs font-bold text-[#6A6A6A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deactivating}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#E23744] text-white text-sm sm:text-xs font-bold"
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
