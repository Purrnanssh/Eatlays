import { useState, useEffect } from 'react';
import axios from 'axios';
import { Wallet, IndianRupee, RotateCw, CheckCircle2, Clock, X, Calendar, Play, AlertCircle, FileCheck } from 'lucide-react';
import toast from 'react-hot-toast';

const MMEarningsView = () => {
  const [activeTab, setActiveTab] = useState('batches'); // 'batches' or 'drops'
  const [data, setData] = useState({ earnings: [], metrics: {} });
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Batch Payout Modal
  const [batchPayoutModalOpen, setBatchPayoutModalOpen] = useState(false);
  const [targetBatch, setTargetBatch] = useState(null);
  const [payoutMethod, setPayoutMethod] = useState('UPI_MANUAL');
  const [batchPayoutRef, setBatchPayoutRef] = useState('');
  const [batchPayoutNotes, setBatchPayoutNotes] = useState('');
  const [processingBatchPayout, setProcessingBatchPayout] = useState(false);

  // Single Drop Payout Modal (Legacy)
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [targetEarning, setTargetEarning] = useState(null);
  const [payoutReference, setPayoutReference] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchEarningsAndBatches = async () => {
    setLoading(true);
    try {
      const [{ data: earnRes }, { data: batchRes }] = await Promise.all([
        axios.get('/api/minuteman/admin/earnings'),
        axios.get('/api/minuteman/admin/settlements'),
      ]);
      setData(earnRes || { earnings: [], metrics: {} });
      setBatches(batchRes?.batches || []);
    } catch (err) {
      toast.error('Failed to load earnings ledger and settlement batches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsAndBatches();
  }, []);

  const handleGenerateBatches = async () => {
    setGenerating(true);
    try {
      const { data: res } = await axios.post('/api/minuteman/admin/settlements/generate', {});
      toast.success(res.message || 'Weekly settlement batches generated successfully');
      fetchEarningsAndBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate weekly settlement batches');
    } finally {
      setGenerating(false);
    }
  };

  const handleApproveBatch = async (batchId) => {
    try {
      const { data: res } = await axios.post(`/api/minuteman/admin/settlements/${batchId}/approve`, {
        notes: 'Approved by Master Admin via Console',
      });
      toast.success(res.message || 'Batch approved');
      fetchEarningsAndBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve batch');
    }
  };

  const handleRejectBatch = async (batchId) => {
    const reason = window.prompt('Please enter mandatory reason for rejecting this settlement batch:');
    if (!reason || !reason.trim()) return;

    try {
      const { data: res } = await axios.post(`/api/minuteman/admin/settlements/${batchId}/reject`, {
        reason: reason.trim(),
      });
      toast.success(res.message || 'Batch rejected');
      fetchEarningsAndBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject batch');
    }
  };

  const handleProcessBatchPayout = async (e) => {
    e.preventDefault();
    if (!targetBatch) return;

    setProcessingBatchPayout(true);
    try {
      await axios.post(`/api/minuteman/admin/settlements/${targetBatch.batchId}/record-payout`, {
        payoutMethod,
        payoutReference: batchPayoutRef.trim(),
        adminNotes: batchPayoutNotes.trim(),
      });
      toast.success(`Manual payout for batch ${targetBatch.batchId} recorded successfully!`);
      setBatchPayoutModalOpen(false);
      setTargetBatch(null);
      setBatchPayoutRef('');
      setBatchPayoutNotes('');
      fetchEarningsAndBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record batch payout');
    } finally {
      setProcessingBatchPayout(false);
    }
  };

  const handleProcessSinglePayout = async (e) => {
    e.preventDefault();
    if (!targetEarning) return;

    setProcessing(true);
    try {
      await axios.post(`/api/minuteman/admin/earnings/${targetEarning._id}/payout`, {
        payoutReference: payoutReference.trim(),
      });
      toast.success('Payout successfully recorded');
      setPayoutModalOpen(false);
      setTargetEarning(null);
      setPayoutReference('');
      fetchEarningsAndBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payout');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#222222] flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#E23744]" /> Partner Earnings & Weekly Settlements
          </h2>
          <p className="text-xs text-[#6A6A6A]">
            Audited weekly settlement batches, partner commission accruals, and manual payout recording
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerateBatches}
            disabled={generating}
            className="btn-lime px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 shadow-lg"
          >
            <Play className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Generating Batches...' : 'Generate Weekly Batches'}
          </button>
          <button
            onClick={fetchEarningsAndBatches}
            className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
          >
            <RotateCw className={`w-4 h-4 text-[#E23744] ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Total Accrued (Unpaid)</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{data.metrics?.totalAccrued || 0}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">{data.metrics?.pendingPayoutCount || 0} drops awaiting batching</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Total Disbursed (Paid)</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{data.metrics?.totalPaid || 0}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">Settled student payouts</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Weekly Batches</span>
          <p className="font-display font-black text-2xl text-[#222222]">
            {batches.length}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">Generated settlement batches</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Total Platform Deliveries</span>
          <p className="font-display font-black text-2xl text-[#222222]">
            {data.earnings?.length || 0}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">Verified completed drops</span>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="border-b border-[#EBEBEB]">
        <nav className="flex space-x-6 text-sm font-bold">
          <button
            onClick={() => setActiveTab('batches')}
            className={`pb-3 flex items-center gap-2 transition-colors ${
              activeTab === 'batches'
                ? 'border-b-2 border-[#E23744] text-[#E23744]'
                : 'text-[#6A6A6A] hover:text-[#222222]'
            }`}
          >
            <Calendar className="w-4 h-4" /> Weekly Settlement Batches ({batches.length})
          </button>
          <button
            onClick={() => setActiveTab('drops')}
            className={`pb-3 flex items-center gap-2 transition-colors ${
              activeTab === 'drops'
                ? 'border-b-2 border-[#E23744] text-[#E23744]'
                : 'text-[#6A6A6A] hover:text-[#222222]'
            }`}
          >
            <FileCheck className="w-4 h-4" /> Individual Drops & Ledger ({data.earnings?.length || 0})
          </button>
        </nav>
      </div>

      {/* TAB 1: WEEKLY SETTLEMENT BATCHES */}
      {activeTab === 'batches' && (
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Batch ID & Period</th>
                  <th className="py-3.5 px-6">Delivery Partner</th>
                  <th className="py-3.5 px-6 text-center">Drops</th>
                  <th className="py-3.5 px-6 text-right">Net Payable</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                  <th className="py-3.5 px-6">Payout Reference</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {batches.map((batch) => (
                  <tr key={batch._id} className="hover:bg-[#F7F7F7] transition">
                    <td className="py-3.5 px-6">
                      <p className="font-mono font-bold text-[#E23744]">{batch.batchId}</p>
                      <p className="text-[10px] text-[#6A6A6A]">
                        {batch.periodIdentifier || `${new Date(batch.periodStart).toLocaleDateString()} - ${new Date(batch.periodEnd).toLocaleDateString()}`}
                      </p>
                    </td>
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#222222]">
                        {batch.partnerId?.fullName || batch.partnerId?.studentId || 'Partner'}
                      </p>
                      <p className="text-[10px] text-[#6A6A6A]">{batch.partnerId?.phone}</p>
                    </td>
                    <td className="py-3.5 px-6 text-center font-bold text-[#222222]">
                      {batch.earningCount}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#E23744]">
                      ₹{((batch.netPayablePaise || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                    <td className="py-3.5 px-6 font-mono text-[11px] text-[#6A6A6A]">
                      {batch.payoutReference ? `${batch.payoutMethod}: ${batch.payoutReference}` : '—'}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {batch.batchStatus === 'PENDING_REVIEW' && (
                          <>
                            <button
                              onClick={() => handleApproveBatch(batch.batchId)}
                              className="btn-lime px-2.5 py-1 rounded-lg text-[11px] font-bold"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectBatch(batch.batchId)}
                              className="bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4] hover:bg-[#C81E2E] px-2 py-1 rounded-lg text-[11px] font-bold"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {batch.batchStatus === 'APPROVED' && (
                          <button
                            onClick={() => {
                              setTargetBatch(batch);
                              setBatchPayoutRef(`CAMPUS-TXN-${Date.now().toString().slice(-6)}`);
                              setBatchPayoutModalOpen(true);
                            }}
                            className="btn-lime px-3 py-1.5 rounded-xl text-xs font-black shadow-md"
                          >
                            Record Payout
                          </button>
                        )}
                        {batch.batchStatus === 'PAID' && (
                          <span className="text-[10px] text-[#E23744] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {batches.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-[#6A6A6A]">
                      No weekly settlement batches generated yet. Click "Generate Weekly Batches" to batch unallocated earnings.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INDIVIDUAL DROPS LEDGER */}
      {activeTab === 'drops' && (
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Delivery Partner</th>
                  <th className="py-3.5 px-6">Order #</th>
                  <th className="py-3.5 px-6 text-right">Earning Rate</th>
                  <th className="py-3.5 px-6 text-center">Lifecycle Status</th>
                  <th className="py-3.5 px-6">Payout Reference</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {data.earnings?.map((earn) => (
                  <tr key={earn._id} className="hover:bg-[#F7F7F7] transition">
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#222222]">
                        {earn.partnerId?.fullName || earn.partnerId?.studentId || 'Partner'}
                      </p>
                      <p className="text-[10px] text-[#6A6A6A]">{earn.partnerId?.phone}</p>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-bold text-[#E23744]">
                      {earn.orderId?.orderNumber || 'MM-Order'}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#E23744]">
                      ₹{((earn.amountPaise || earn.amount || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          earn.earningStatus === 'SETTLED' || earn.payoutStatus === 'PAID'
                            ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                            : earn.earningStatus === 'ON_HOLD'
                            ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                            : earn.earningStatus === 'ALLOCATED'
                            ? 'bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB]'
                            : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                        }`}
                      >
                        {earn.earningStatus || earn.payoutStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-[#6A6A6A]">
                      {earn.payoutReference || '—'}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {earn.payoutStatus !== 'PAID' && earn.earningStatus !== 'SETTLED' && (
                        <button
                          onClick={() => {
                            setTargetEarning(earn);
                            setPayoutReference(`CAMPUS-PAYOUT-${Date.now().toString().slice(-6)}`);
                            setPayoutModalOpen(true);
                          }}
                          className="btn-lime px-3 py-1.5 rounded-xl text-xs font-bold"
                        >
                          Record Payout
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {(!data.earnings || data.earnings.length === 0) && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#6A6A6A]">
                      No partner earnings records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BATCH PAYOUT RECORDING MODAL */}
      {batchPayoutModalOpen && targetBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#FFE1E4] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-card space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <h3 className="font-display font-black text-lg text-[#222222]">Record Weekly Batch Payout</h3>
              <button onClick={() => setBatchPayoutModalOpen(false)} className="text-[#6A6A6A] hover:text-[#222222]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F7F7F7] p-4 rounded-2xl border border-[#EBEBEB] text-xs space-y-1.5">
              <p className="text-[10px] text-[#6A6A6A] uppercase font-bold">Settlement Details</p>
              <p className="font-bold text-[#222222]">
                Batch: <span className="font-mono text-[#E23744]">{targetBatch.batchId}</span>
              </p>
              <p className="text-[#6A6A6A]">
                Partner: <strong className="text-[#222222]">{targetBatch.partnerId?.fullName || targetBatch.partnerId?.studentId}</strong>
              </p>
              <p className="text-[#E23744] font-mono font-black text-lg pt-1">
                Disbursement Amount: ₹{((targetBatch.netPayablePaise || 0) / 100).toFixed(2)} ({targetBatch.earningCount} drops)
              </p>
            </div>

            <form onSubmit={handleProcessBatchPayout} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-1.5 tracking-wider">
                  Payment Execution Method
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                >
                  <option value="UPI_MANUAL">UPI Manual Transfer</option>
                  <option value="BANK_TRANSFER">Bank IMPS / NEFT Transfer</option>
                  <option value="CASH_MANUAL">Cash Physical Handover</option>
                  <option value="OTHER_MANUAL">Other Authorized Campus Voucher</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-1.5 tracking-wider">
                  External Transaction / UTR / Cash Voucher Ref #
                </label>
                <input
                  type="text"
                  value={batchPayoutRef}
                  onChange={(e) => setBatchPayoutRef(e.target.value)}
                  placeholder="e.g. UPI-UTR-20261124-778899"
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-1.5 tracking-wider">
                  Audit Notes (Optional)
                </label>
                <input
                  type="text"
                  value={batchPayoutNotes}
                  onChange={(e) => setBatchPayoutNotes(e.target.value)}
                  placeholder="e.g. Verified transfer in presence of warden"
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBatchPayoutModalOpen(false)}
                  className="w-1/3 bg-[#F7F7F7] text-[#6A6A6A] py-2.5 rounded-xl text-xs font-bold border border-[#EBEBEB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingBatchPayout}
                  className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black"
                >
                  {processingBatchPayout ? 'Recording...' : 'Mark Batch Disbursed →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SINGLE EARNING PAYOUT MODAL */}
      {payoutModalOpen && targetEarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-card space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <h3 className="font-display font-black text-lg text-[#222222]">Record Single Drop Payout</h3>
              <button onClick={() => setPayoutModalOpen(false)} className="text-[#6A6A6A] hover:text-[#222222]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] text-xs space-y-1">
              <p className="font-bold text-[#222222]">
                Partner: {targetEarning.partnerId?.fullName || targetEarning.partnerId?.studentId}
              </p>
              <p className="text-[#E23744] font-mono font-bold text-sm">
                Disbursement Amount: ₹{((targetEarning.amountPaise || targetEarning.amount || 0) / 100).toFixed(2)}
              </p>
            </div>

            <form onSubmit={handleProcessSinglePayout} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Campus Settlement / UPI Reference #
                </label>
                <input
                  type="text"
                  value={payoutReference}
                  onChange={(e) => setPayoutReference(e.target.value)}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalOpen(false)}
                  className="w-1/3 bg-[#F7F7F7] text-[#6A6A6A] py-2.5 rounded-xl text-xs font-bold border border-[#EBEBEB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black"
                >
                  {processing ? 'Recording...' : 'Mark Disbursed →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMEarningsView;
