import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Users,
  RotateCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Phone,
  IndianRupee,
  ShieldCheck,
  Building,
  MapPin,
  Search,
  Filter,
  Eye,
  Edit2,
  Sliders,
  AlertTriangle,
  Clock,
  UserCheck,
  UserX,
  X,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';

const MMPartnersView = () => {
  const [partners, setPartners] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedHostel, setSelectedHostel] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [detailPartner, setDetailPartner] = useState(null);
  const [approveModal, setApproveModal] = useState({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2 });
  const [rejectModal, setRejectModal] = useState({ open: false, partner: null, reason: '' });
  const [suspendModal, setSuspendModal] = useState({ open: false, partner: null, reason: '' });
  const [assignModal, setAssignModal] = useState({ open: false, partner: null, hostelId: '', blockId: '' });
  const [configModal, setConfigModal] = useState({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2, isActive: true });
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchHostels = async () => {
    try {
      const { data } = await axios.get('/api/minuteman/hostels');
      setHostels(data || []);
    } catch (err) {
      console.error('Failed to load hostels for filter:', err);
    }
  };

  const fetchPartners = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus) params.verificationStatus = filterStatus;
      if (selectedHostel) params.hostelId = selectedHostel;
      if (selectedBlock) params.primaryBlockId = selectedBlock;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const { data } = await axios.get('/api/minuteman/admin/partners', { params });
      setPartners(data || []);
    } catch (err) {
      toast.error('Failed to load delivery partners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  useEffect(() => {
    fetchPartners();
  }, [filterStatus, selectedHostel, selectedBlock]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPartners();
  };

  // Quick stats
  const stats = {
    total: partners.length,
    pending: partners.filter((p) => p.verificationStatus === 'PENDING').length,
    approved: partners.filter((p) => p.verificationStatus === 'APPROVED').length,
    online: partners.filter((p) => p.isOnline).length,
    suspended: partners.filter((p) => p.isSuspended || p.verificationStatus === 'SUSPENDED').length,
  };

  // Selected hostel blocks for filtering
  const currentHostelBlocks = hostels.find((h) => h._id === selectedHostel)?.blocks || [];
  // Selected hostel blocks for assignment modal
  const assignHostelBlocks = hostels.find((h) => h._id === assignModal.hostelId)?.blocks || [];

  // Actions
  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approveModal.partner) return;
    setSubmittingAction(true);
    try {
      await axios.post(`/api/minuteman/admin/partners/${approveModal.partner._id}/approve`, {
        deliveryPayoutPaise: Number(approveModal.payoutPaise),
        maxActiveOrders: Number(approveModal.maxOrders),
      });
      toast.success(`Partner ${approveModal.partner.fullName || approveModal.partner.studentId} approved!`);
      setApproveModal({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2 });
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve partner');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModal.partner || !rejectModal.reason.trim()) {
      toast.error('Please specify a rejection reason');
      return;
    }
    setSubmittingAction(true);
    try {
      await axios.post(`/api/minuteman/admin/partners/${rejectModal.partner._id}/reject`, {
        rejectionReason: rejectModal.reason.trim(),
      });
      toast.success('Partner application rejected');
      setRejectModal({ open: false, partner: null, reason: '' });
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject partner');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSuspendSubmit = async (e) => {
    e.preventDefault();
    if (!suspendModal.partner || !suspendModal.reason.trim()) {
      toast.error('Please specify a suspension reason');
      return;
    }
    setSubmittingAction(true);
    try {
      await axios.post(`/api/minuteman/admin/partners/${suspendModal.partner._id}/suspend`, {
        suspensionReason: suspendModal.reason.trim(),
      });
      toast.success('Partner suspended and set offline');
      setSuspendModal({ open: false, partner: null, reason: '' });
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to suspend partner');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleReactivate = async (partner) => {
    try {
      await axios.post(`/api/minuteman/admin/partners/${partner._id}/reactivate`);
      toast.success('Partner reactivated successfully');
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reactivate partner');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal.partner || !assignModal.hostelId || !assignModal.blockId) {
      toast.error('Please select both hostel and block');
      return;
    }
    setSubmittingAction(true);
    try {
      await axios.put(`/api/minuteman/admin/partners/${assignModal.partner._id}/assignment`, {
        hostelId: assignModal.hostelId,
        blockId: assignModal.blockId,
      });
      toast.success('Residential assignment updated');
      setAssignModal({ open: false, partner: null, hostelId: '', blockId: '' });
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update assignment');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfigSubmit = async (e) => {
    e.preventDefault();
    if (!configModal.partner) return;
    setSubmittingAction(true);
    try {
      await axios.put(`/api/minuteman/admin/partners/${configModal.partner._id}/config`, {
        deliveryPayoutPaise: Number(configModal.payoutPaise),
        maxActiveOrders: Number(configModal.maxOrders),
        isActive: Boolean(configModal.isActive),
      });
      toast.success('Operational configuration updated');
      setConfigModal({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2, isActive: true });
      fetchPartners();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update configuration');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#8FFF00]" /> Student Delivery Partner Management
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Review applications, verify residential eligibility, manage online availability, and set fixed payouts in integer paise
          </p>
        </div>

        <button
          onClick={fetchPartners}
          className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <RotateCw className={`w-4 h-4 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} /> Refresh Roster
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl">
          <p className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">Total Roster</p>
          <p className="text-xl font-display font-black text-[#F5F7F2] mt-1">{stats.total}</p>
        </div>
        <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl">
          <p className="text-[10px] uppercase font-bold text-[#FFB547] tracking-wider">Pending Review</p>
          <p className="text-xl font-display font-black text-[#FFB547] mt-1">{stats.pending}</p>
        </div>
        <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl">
          <p className="text-[10px] uppercase font-bold text-[#8FFF00] tracking-wider">Approved</p>
          <p className="text-xl font-display font-black text-[#8FFF00] mt-1">{stats.approved}</p>
        </div>
        <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl">
          <p className="text-[10px] uppercase font-bold text-[#8FFF00] tracking-wider flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#8FFF00] animate-pulse" /> Online Now
          </p>
          <p className="text-xl font-display font-black text-[#8FFF00] mt-1">{stats.online}</p>
        </div>
        <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl col-span-2 sm:col-span-1">
          <p className="text-[10px] uppercase font-bold text-[#FF5555] tracking-wider">Suspended</p>
          <p className="text-xl font-display font-black text-[#FF5555] mt-1">{stats.suspended}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#101710] border border-[#263323] p-4 rounded-2xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {['', 'PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  filterStatus === st
                    ? 'bg-[#151F15] text-[#8FFF00] border-[#8FFF00]/40'
                    : 'bg-[#050705] text-[#929B90] border-[#263323] hover:text-[#F5F7F2]'
                }`}
              >
                {st ? st : 'All Statuses'}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#929B90] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, student ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#050705] border border-[#263323] text-xs text-[#F5F7F2] focus:border-[#8FFF00] outline-none w-48 sm:w-60"
              />
            </div>
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#151F15] text-xs font-bold text-[#8FFF00] border border-[#263323]">
              Search
            </button>
          </form>
        </div>

        {/* Hostel and Block Dropdowns */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#151F15] text-xs">
          <div className="flex items-center gap-2">
            <Building className="w-3.5 h-3.5 text-[#8FFF00]" />
            <span className="text-[#929B90]">Hostel:</span>
            <select
              value={selectedHostel}
              onChange={(e) => {
                setSelectedHostel(e.target.value);
                setSelectedBlock('');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#050705] border border-[#263323] text-xs text-[#F5F7F2] outline-none"
            >
              <option value="">All Hostels</option>
              {hostels.map((h) => (
                <option key={h._id} value={h._id}>
                  {h.name} ({h.category})
                </option>
              ))}
            </select>
          </div>

          {selectedHostel && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#8FFF00]" />
              <span className="text-[#929B90]">Block:</span>
              <select
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[#050705] border border-[#263323] text-xs text-[#F5F7F2] outline-none"
              >
                <option value="">All Blocks</option>
                {currentHostelBlocks.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(selectedHostel || selectedBlock || searchQuery) && (
            <button
              onClick={() => {
                setSelectedHostel('');
                setSelectedBlock('');
                setSearchQuery('');
                setFilterStatus('');
              }}
              className="text-[11px] text-[#FF5555] hover:underline ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Partner Directory Table */}
      <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Student Partner</th>
                <th className="py-3.5 px-6">Hostel & Block</th>
                <th className="py-3.5 px-6">Contact</th>
                <th className="py-3.5 px-6 text-center">Status</th>
                <th className="py-3.5 px-6 text-center">Availability</th>
                <th className="py-3.5 px-6 text-center">Active Orders</th>
                <th className="py-3.5 px-6 text-center">Payout</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263323]">
              {partners.map((p) => {
                const payoutRupees = (p.deliveryPayoutPaise ? p.deliveryPayoutPaise / 100 : 15).toFixed(2);
                return (
                  <tr key={p._id} className="hover:bg-[#151F15]/50 transition">
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#F5F7F2]">{p.fullName || p.userId?.name || 'Student'}</p>
                      <p className="text-[10px] text-[#929B90]">
                        <span className="font-mono text-[#8FFF00]">{p.partnerId || 'MM-PTR'}</span> • Reg: {p.studentId}
                      </p>
                    </td>

                    <td className="py-3.5 px-6">
                      <p className="font-medium text-[#F5F7F2]">{p.hostelId?.name || '—'}</p>
                      <p className="text-[10px] text-[#8FFF00] font-mono">Block: {p.primaryBlockId?.name || '—'}</p>
                    </td>

                    <td className="py-3.5 px-6 font-mono text-[#B1B9AF]">{p.phone}</td>

                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          p.verificationStatus === 'APPROVED'
                            ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                            : p.verificationStatus === 'PENDING'
                            ? 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/40'
                            : 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40'
                        }`}
                      >
                        {p.verificationStatus}
                      </span>
                    </td>

                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.isOnline
                            ? 'text-[#8FFF00] bg-[#8FFF00]/10 border border-[#8FFF00]/30'
                            : 'text-[#929B90] bg-[#151F15] border border-[#263323]'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${p.isOnline ? 'bg-[#8FFF00]' : 'bg-[#929B90]'}`} />
                        {p.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>

                    <td className="py-3.5 px-6 text-center font-mono font-bold text-[#F5F7F2]">
                      {p.currentActiveOrders || p.activeOrdersCount || 0} / {p.maxActiveOrders || 2}
                    </td>

                    <td className="py-3.5 px-6 text-center font-mono font-bold text-[#8FFF00]">
                      ₹{payoutRupees}
                    </td>

                    <td className="py-3.5 px-6 text-right space-x-1.5 whitespace-nowrap">
                      {/* View Details */}
                      <button
                        onClick={() => setDetailPartner(p)}
                        className="p-1.5 rounded-lg bg-[#151F15] text-[#B1B9AF] hover:text-[#F5F7F2] border border-[#263323]"
                        title="View Full Profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {/* Approval buttons for PENDING */}
                      {p.verificationStatus === 'PENDING' && (
                        <>
                          <button
                            onClick={() =>
                              setApproveModal({
                                open: true,
                                partner: p,
                                payoutPaise: p.deliveryPayoutPaise || 1500,
                                maxOrders: p.maxActiveOrders || 2,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#8FFF00] text-[#050705] font-black text-[10px]"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => setRejectModal({ open: true, partner: p, reason: '' })}
                            className="px-2.5 py-1 rounded-lg bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40 font-bold text-[10px]"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {/* Suspension / Reactivation buttons */}
                      {p.verificationStatus === 'APPROVED' && (
                        <button
                          onClick={() => setSuspendModal({ open: true, partner: p, reason: '' })}
                          className="px-2.5 py-1 rounded-lg bg-[#151F15] text-[#FFB547] border border-[#FFB547]/40 font-bold text-[10px]"
                        >
                          Suspend
                        </button>
                      )}
                      {(p.verificationStatus === 'SUSPENDED' || p.isSuspended) && (
                        <button
                          onClick={() => handleReactivate(p)}
                          className="px-2.5 py-1 rounded-lg bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 font-bold text-[10px]"
                        >
                          Reactivate
                        </button>
                      )}

                      {/* Edit Assignment & Settings */}
                      <button
                        onClick={() =>
                          setAssignModal({
                            open: true,
                            partner: p,
                            hostelId: p.hostelId?._id || p.hostelId,
                            blockId: p.primaryBlockId?._id || p.primaryBlockId,
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#151F15] text-[#929B90] hover:text-[#8FFF00] border border-[#263323]"
                        title="Change Hostel/Block Assignment"
                      >
                        <Building className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() =>
                          setConfigModal({
                            open: true,
                            partner: p,
                            payoutPaise: p.deliveryPayoutPaise || 1500,
                            maxOrders: p.maxActiveOrders || 2,
                            isActive: p.isActive !== false,
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#151F15] text-[#929B90] hover:text-[#8FFF00] border border-[#263323]"
                        title="Configure Payout & Limits"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {partners.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-[#929B90]">
                    No delivery partners found matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {detailPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#8FFF00]" /> Partner Profile Details
              </h3>
              <button onClick={() => setDetailPartner(null)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Partner ID</span>
                <span className="font-mono font-bold text-[#8FFF00]">{detailPartner.partnerId || 'MM-PTR'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Student Name</span>
                <span className="font-bold text-[#F5F7F2]">{detailPartner.fullName || detailPartner.userId?.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Registration / Student ID</span>
                <span className="font-mono text-[#F5F7F2]">{detailPartner.studentId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Contact Phone</span>
                <span className="font-mono text-[#F5F7F2]">{detailPartner.phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Hostel & Block</span>
                <span className="font-bold text-[#F5F7F2]">
                  {detailPartner.hostelId?.name} • {detailPartner.primaryBlockId?.name}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Fulfilment Depot</span>
                <span className="text-[#F5F7F2]">{detailPartner.locationId?.name || 'Campus Central Hub'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Verification Status</span>
                <span className="font-bold text-[#8FFF00]">{detailPartner.verificationStatus}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Live Availability</span>
                <span className={detailPartner.isOnline ? 'text-[#8FFF00] font-bold' : 'text-[#929B90]'}>
                  {detailPartner.isOnline ? 'Online (Accepting Drops)' : 'Offline'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Delivery Payout</span>
                <span className="font-bold text-[#8FFF00]">
                  ₹{(detailPartner.deliveryPayoutPaise / 100).toFixed(2)} ({detailPartner.deliveryPayoutPaise} paise)
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#151F15]">
                <span className="text-[#929B90]">Max Simultaneous Orders</span>
                <span className="font-mono text-[#F5F7F2]">{detailPartner.maxActiveOrders || 2}</span>
              </div>
              {detailPartner.rejectionReason && (
                <div className="p-3 rounded-xl bg-[#FF5555]/10 border border-[#FF5555]/30">
                  <p className="text-[10px] font-bold text-[#FF5555] uppercase">Rejection Reason</p>
                  <p className="text-xs text-[#F5F7F2] mt-0.5">{detailPartner.rejectionReason}</p>
                </div>
              )}
              {detailPartner.suspensionReason && (
                <div className="p-3 rounded-xl bg-[#FF5555]/10 border border-[#FF5555]/30">
                  <p className="text-[10px] font-bold text-[#FF5555] uppercase">Suspension Reason</p>
                  <p className="text-xs text-[#F5F7F2] mt-0.5">{detailPartner.suspensionReason}</p>
                </div>
              )}
            </div>

            <div className="pt-2 text-right">
              <button onClick={() => setDetailPartner(null)} className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVE MODAL */}
      {approveModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-1">Approve Delivery Partner</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              Grant delivery dispatch privileges to {approveModal.partner?.fullName || approveModal.partner?.studentId}.
            </p>

            <form onSubmit={handleApproveSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#929B90] mb-1">Per-Delivery Payout (in integer paise)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={approveModal.payoutPaise}
                    onChange={(e) => setApproveModal({ ...approveModal, payoutPaise: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] font-mono outline-none focus:border-[#8FFF00]"
                    required
                  />
                  <span className="text-[#8FFF00] font-mono shrink-0 font-bold">
                    = ₹{(approveModal.payoutPaise / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#929B90] mb-1">Max Active Orders Limit</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={approveModal.maxOrders}
                  onChange={(e) => setApproveModal({ ...approveModal, maxOrders: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] font-mono outline-none focus:border-[#8FFF00]"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setApproveModal({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2 })}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-5 py-2 rounded-xl bg-[#8FFF00] text-[#050705] font-black text-xs"
                >
                  {submittingAction ? 'Approving...' : 'Confirm Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-1">Reject Partner Application</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              State the reason for rejecting {rejectModal.partner?.fullName || rejectModal.partner?.studentId}.
            </p>

            <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#929B90] mb-1">Mandatory Rejection Reason</label>
                <textarea
                  rows={3}
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                  placeholder="e.g. Ineligible residential wing, invalid hostel registration, quota full"
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] outline-none focus:border-[#FF5555]"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModal({ open: false, partner: null, reason: '' })}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-5 py-2 rounded-xl bg-[#FF5555] text-white font-bold text-xs"
                >
                  {submittingAction ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUSPEND MODAL */}
      {suspendModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-1">Suspend Delivery Partner</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              Suspending immediately takes the partner offline and blocks order allocation.
            </p>

            <form onSubmit={handleSuspendSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#929B90] mb-1">Suspension Reason</label>
                <textarea
                  rows={3}
                  value={suspendModal.reason}
                  onChange={(e) => setSuspendModal({ ...suspendModal, reason: e.target.value })}
                  placeholder="e.g. Multiple delivery complaints, disciplinary infraction, unavailable"
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] outline-none focus:border-[#FFB547]"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSuspendModal({ open: false, partner: null, reason: '' })}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-5 py-2 rounded-xl bg-[#FFB547] text-[#050705] font-black text-xs"
                >
                  {submittingAction ? 'Suspending...' : 'Confirm Suspension'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGNMENT MODAL */}
      {assignModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-1">Update Residential Assignment</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              Reassign partner to another verified campus hostel or block.
            </p>

            <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#929B90] mb-1">Target Hostel</label>
                <select
                  value={assignModal.hostelId}
                  onChange={(e) => setAssignModal({ ...assignModal, hostelId: e.target.value, blockId: '' })}
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] outline-none focus:border-[#8FFF00]"
                  required
                >
                  <option value="">Select Hostel</option>
                  {hostels.map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.name} ({h.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#929B90] mb-1">Target Block</label>
                <select
                  value={assignModal.blockId}
                  onChange={(e) => setAssignModal({ ...assignModal, blockId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] outline-none focus:border-[#8FFF00]"
                  required
                >
                  <option value="">Select Block</option>
                  {assignHostelBlocks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModal({ open: false, partner: null, hostelId: '', blockId: '' })}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-5 py-2 rounded-xl bg-[#8FFF00] text-[#050705] font-black text-xs"
                >
                  {submittingAction ? 'Updating...' : 'Save Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIG MODAL */}
      {configModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050705]/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-lg text-[#F5F7F2] mb-1">Configure Operational Settings</h3>
            <p className="text-xs text-[#B1B9AF] mb-4">
              Set fixed delivery payout and simultaneous active order capacity for this partner.
            </p>

            <form onSubmit={handleConfigSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#929B90] mb-1">Delivery Payout (Integer Paise)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={configModal.payoutPaise}
                    onChange={(e) => setConfigModal({ ...configModal, payoutPaise: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] font-mono outline-none focus:border-[#8FFF00]"
                    required
                  />
                  <span className="text-[#8FFF00] font-mono shrink-0 font-bold">
                    = ₹{(configModal.payoutPaise / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#929B90] mb-1">Max Active Orders Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={configModal.maxOrders}
                  onChange={(e) => setConfigModal({ ...configModal, maxOrders: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#151F15] border border-[#263323] text-xs text-[#F5F7F2] font-mono outline-none focus:border-[#8FFF00]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="partnerIsActive"
                  checked={configModal.isActive}
                  onChange={(e) => setConfigModal({ ...configModal, isActive: e.target.checked })}
                  className="rounded border-[#263323] text-[#8FFF00] focus:ring-0"
                />
                <label htmlFor="partnerIsActive" className="font-bold text-[#F5F7F2]">
                  Account Active Status (uncheck to deactivate)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setConfigModal({ open: false, partner: null, payoutPaise: 1500, maxOrders: 2, isActive: true })}
                  className="px-4 py-2 rounded-xl bg-[#151F15] text-xs font-bold text-[#929B90]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-5 py-2 rounded-xl bg-[#8FFF00] text-[#050705] font-black text-xs"
                >
                  {submittingAction ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMPartnersView;
