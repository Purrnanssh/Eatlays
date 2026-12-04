import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../hooks/useAuth';
import { 
  Zap, 
  MapPin, 
  Building, 
  Phone, 
  CreditCard, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

const PartnerApply = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [hostels, setHostels] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [availableBlocks, setAvailableBlocks] = useState([]);
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [studentId, setStudentId] = useState(user?.registrationNumber || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [existingPartner, setExistingPartner] = useState(null);

  useEffect(() => {
    const checkStatusAndLoadData = async () => {
      try {
        // Check if user already applied
        try {
          const { data: partner } = await axios.get('/api/minuteman/partner/profile');
          if (partner) {
            setExistingPartner(partner);
            if (partner.verificationStatus === 'APPROVED') {
              navigate('/minuteman/partner/dashboard');
              return;
            }
          }
        } catch (err) {
          // No partner profile yet, which is expected for new applicants
        }

        // Fetch hostels
        const { data: hostelList } = await axios.get('/api/minuteman/hostels');
        setHostels(hostelList || []);
      } catch (err) {
        console.error('Error fetching hostels:', err);
      } finally {
        setCheckingExisting(false);
      }
    };

    checkStatusAndLoadData();
  }, [navigate]);

  const handleHostelChange = (hostelId) => {
    setSelectedHostelId(hostelId);
    setSelectedBlockId('');
    const chosen = hostels.find((h) => h._id === hostelId);
    setAvailableBlocks(chosen?.blocks || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentId || !selectedHostelId || !selectedBlockId || !phone) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post('/api/minuteman/partner/apply', {
        studentId,
        hostelId: selectedHostelId,
        primaryBlockId: selectedBlockId,
        phone,
      });

      toast.success(data.message || 'Application submitted successfully!');
      setExistingPartner(data.partner);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (checkingExisting) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 text-[#222222]">
      {/* Header */}
      <div className="text-center space-y-3 mb-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F7F7F7] border border-[#FFE1E4] text-[#E23744] text-xs font-bold uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 fill-[#E23744]" /> Student Delivery Partner Program
        </div>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#222222]">
          Deliver in your Hostel, <span className="text-[#E23744]">Earn on every drop</span>
        </h1>
        <p className="text-[#6A6A6A] text-sm max-w-xl mx-auto">
          Minute Man orders are fulfilled exclusively by campus residential students. Deliver packaged snacks and essentials within your assigned hostel block during your free time.
        </p>
      </div>

      {/* Existing application status */}
      {existingPartner ? (
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-8 text-center space-y-6 shadow-card">
          <div className="w-16 h-16 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center mx-auto text-[#E23744]">
            {existingPartner.verificationStatus === 'APPROVED' ? (
              <CheckCircle2 className="w-8 h-8 text-[#E23744]" />
            ) : existingPartner.verificationStatus === 'PENDING' ? (
              <Clock className="w-8 h-8 text-[#E23744]" />
            ) : (
              <AlertCircle className="w-8 h-8 text-[#E23744]" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-display font-bold text-2xl text-[#222222]">
              Application Status:{' '}
              <span
                className={
                  existingPartner.verificationStatus === 'APPROVED'
                    ? 'text-[#E23744]'
                    : existingPartner.verificationStatus === 'PENDING'
                    ? 'text-[#E23744]'
                    : 'text-[#E23744]'
                }
              >
                {existingPartner.verificationStatus}
              </span>
            </h2>
            <p className="text-xs text-[#6A6A6A] max-w-md mx-auto">
              {existingPartner.verificationStatus === 'PENDING'
                ? 'Your student delivery application is currently under review by the Campus Master Admin. Once verified, you will be able to turn on your availability and receive delivery requests.'
                : existingPartner.verificationStatus === 'APPROVED'
                ? 'Congratulations! You are an approved Minute Man delivery partner.'
                : 'Your partner application was rejected or suspended. Please contact campus authority.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto text-left text-xs bg-[#F7F7F7] p-4 rounded-2xl border border-[#EBEBEB]">
            <div>
              <span className="text-[#6A6A6A] text-[10px] uppercase font-bold block">Hostel</span>
              <span className="font-bold text-[#222222]">{existingPartner.hostelId?.name || 'Assigned'}</span>
            </div>
            <div>
              <span className="text-[#6A6A6A] text-[10px] uppercase font-bold block">Primary Block</span>
              <span className="font-bold text-[#222222]">{existingPartner.primaryBlockId?.name || 'Assigned'}</span>
            </div>
            <div>
              <span className="text-[#6A6A6A] text-[10px] uppercase font-bold block">Payout per drop</span>
              <span className="font-bold text-[#E23744]">₹{existingPartner.earningPerDelivery || 15}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/minuteman/partner/application-status"
              className="btn-secondary px-5 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2"
            >
              View Application Details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            {existingPartner.verificationStatus === 'APPROVED' && (
              <Link
                to="/minuteman/partner/profile"
                className="btn-lime px-5 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2"
              >
                Go to Partner Profile <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      ) : (
        /* Application Form */
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-10 shadow-card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Student Registration / ID */}
              <div>
                <label className="block text-xs font-bold text-[#6A6A6A] mb-2 uppercase tracking-wider">
                  Student Registration #
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. 12325606"
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-3 text-sm text-[#222222] outline-none transition"
                />
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-xs font-bold text-[#6A6A6A] mb-2 uppercase tracking-wider">
                  WhatsApp / Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6A6A6A] absolute left-4 top-3.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                    className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl pl-11 pr-4 py-3 text-sm text-[#222222] outline-none transition"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Hostel Selector */}
              <div>
                <label className="block text-xs font-bold text-[#6A6A6A] mb-2 uppercase tracking-wider">
                  Your Residential Hostel
                </label>
                <select
                  value={selectedHostelId}
                  onChange={(e) => handleHostelChange(e.target.value)}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-3 text-sm text-[#222222] outline-none transition"
                >
                  <option value="">Select your hostel...</option>
                  {hostels.map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.name} ({h.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Block Selector */}
              <div>
                <label className="block text-xs font-bold text-[#6A6A6A] mb-2 uppercase tracking-wider">
                  Your Primary Block
                </label>
                <select
                  value={selectedBlockId}
                  onChange={(e) => setSelectedBlockId(e.target.value)}
                  required
                  disabled={!selectedHostelId}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-3 text-sm text-[#222222] outline-none transition disabled:opacity-50"
                >
                  <option value="">
                    {selectedHostelId ? 'Select your block...' : 'Select hostel first...'}
                  </option>
                  {availableBlocks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Terms Notice */}
            <div className="bg-[#F7F7F7] p-4 rounded-2xl border border-[#EBEBEB] text-xs text-[#6A6A6A] space-y-2">
              <div className="flex items-center gap-2 text-[#E23744] font-bold">
                <ShieldCheck className="w-4 h-4" /> Partner Code & Guidelines
              </div>
              <p>
                • You will receive notifications for pre-packaged snacks and essentials orders in your primary block first.
              </p>
              <p>
                • Orders are handed over after entering the student's 4-digit confirmation OTP.
              </p>
              <p>
                • Payouts are credited per successful delivery (fixed rate configured by campus administration).
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-lime py-3.5 rounded-xl font-black text-sm flex items-center justify-center gap-2"
            >
              {loading ? 'Submitting Application...' : 'Submit Partner Application →'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default PartnerApply;
