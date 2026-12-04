import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../hooks/useAuth';
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCw,
  Building,
  MapPin,
  Phone,
  ArrowRight,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';

const PartnerApplicationStatus = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/partner/application-status');
      setStatusData(data);
    } catch (err) {
      toast.error('Failed to load application status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  if (!statusData || !statusData.hasApplied) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center mx-auto mb-6 text-[#E23744]">
          <Zap className="w-8 h-8" />
        </div>
        <h1 className="font-display font-black text-3xl text-[#222222] mb-3">No Application Found</h1>
        <p className="text-sm text-[#6A6A6A] mb-8 max-w-md mx-auto">
          You have not applied to become a Minute Man delivery partner yet. Join our campus delivery team and earn per drop!
        </p>
        <Link
          to="/minuteman/partner/apply"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#E23744] text-[#FFFFFF] font-black text-sm hover:brightness-110 transition shadow-lg shadow-subtle"
        >
          Apply Now <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const { partner, applicationStatus, verificationStatus, isApproved, isSuspended } = statusData;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] font-black tracking-widest text-[#E23744] uppercase font-mono">Minute Man Onboarding</span>
          <h1 className="font-display font-black text-3xl text-[#222222] mt-1">Application Status</h1>
        </div>
        <button
          onClick={fetchStatus}
          className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB] text-xs font-bold text-[#222222] flex items-center gap-2 hover:border-[#FFE1E4] transition"
        >
          <RotateCw className="w-4 h-4 text-[#E23744]" /> Refresh
        </button>
      </div>

      {/* Main Status Card */}
      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 relative overflow-hidden mb-8">

        {/* Status Header Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EBEBEB]">
          <div className="flex items-center gap-3">
            {verificationStatus === 'APPROVED' && (
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744]">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            )}
            {verificationStatus === 'PENDING' && (
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744]">
                <Clock className="w-6 h-6" />
              </div>
            )}
            {verificationStatus === 'REJECTED' && (
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744]">
                <XCircle className="w-6 h-6" />
              </div>
            )}
            {verificationStatus === 'SUSPENDED' && (
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744]">
                <AlertTriangle className="w-6 h-6" />
              </div>
            )}

            <div>
              <p className="text-xs text-[#6A6A6A] font-mono">
                Partner ID: <span className="text-[#222222] font-bold">{partner?.partnerId || 'Generating...'}</span>
              </p>
              <h2 className="text-xl font-bold text-[#222222]">
                {verificationStatus === 'APPROVED' && 'Application Approved!'}
                {verificationStatus === 'PENDING' && 'Application Under Review'}
                {verificationStatus === 'REJECTED' && 'Application Not Approved'}
                {verificationStatus === 'SUSPENDED' && 'Account Suspended'}
              </h2>
            </div>
          </div>

          <span
            className={`self-start sm:self-center px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${
              verificationStatus === 'APPROVED'
                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                : verificationStatus === 'PENDING'
                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
            }`}
          >
            {verificationStatus}
          </span>
        </div>

        {/* Detailed Status Guidance */}
        <div className="py-6">
          {verificationStatus === 'PENDING' && (
            <p className="text-sm text-[#6A6A6A] leading-relaxed">
              Your application has been received and is being verified by the EatLays Master Admin. Residential block assignments and university credentials are cross-referenced before granting dispatch privileges. Verification typically completes within 24 hours.
            </p>
          )}

          {verificationStatus === 'APPROVED' && (
            <div className="space-y-4">
              <p className="text-sm text-[#6A6A6A] leading-relaxed">
                Congratulations! You are an approved Minute Man delivery partner for your assigned hostel. You can now access your partner profile, toggle online availability, and begin receiving delivery dispatches.
              </p>
              <Link
                to="/minuteman/partner/profile"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E23744] text-[#FFFFFF] font-black text-xs hover:brightness-110 transition shadow-lg shadow-subtle"
              >
                Go to Partner Profile <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {verificationStatus === 'REJECTED' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4]">
                <p className="text-xs font-bold text-[#E23744] uppercase tracking-wider mb-1">Reason for Rejection:</p>
                <p className="text-sm text-[#222222]">{partner?.rejectionReason || 'Application requirements not met'}</p>
              </div>
              <p className="text-xs text-[#6A6A6A]">
                If you believe this was an error or your residential details have changed, please contact campus administration or submit a new inquiry.
              </p>
            </div>
          )}

          {verificationStatus === 'SUSPENDED' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4]">
                <p className="text-xs font-bold text-[#E23744] uppercase tracking-wider mb-1">Suspension Notice:</p>
                <p className="text-sm text-[#222222]">{partner?.suspensionReason || 'Account suspended by Master Admin'}</p>
              </div>
              <p className="text-xs text-[#6A6A6A]">
                While suspended, dispatch privileges and online availability toggles are deactivated. Contact campus admin for resolution.
              </p>
            </div>
          )}
        </div>

        {/* Application Details Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-[#EBEBEB] text-xs">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB]">
            <Building className="w-4 h-4 text-[#E23744]" />
            <div>
              <p className="text-[10px] text-[#6A6A6A]">Assigned Hostel</p>
              <p className="font-bold text-[#222222]">{partner?.hostelId?.name || statusData?.hostelName || '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB]">
            <MapPin className="w-4 h-4 text-[#E23744]" />
            <div>
              <p className="text-[10px] text-[#6A6A6A]">Primary Block</p>
              <p className="font-bold text-[#222222]">{partner?.primaryBlockId?.name || statusData?.blockName || '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB]">
            <Phone className="w-4 h-4 text-[#E23744]" />
            <div>
              <p className="text-[10px] text-[#6A6A6A]">Registered Phone</p>
              <p className="font-mono font-bold text-[#222222]">{partner?.phone || '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB]">
            <User className="w-4 h-4 text-[#E23744]" />
            <div>
              <p className="text-[10px] text-[#6A6A6A]">Student Registration</p>
              <p className="font-mono font-bold text-[#222222]">{partner?.studentId || user?.registrationNumber || '—'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PartnerApplicationStatus;
