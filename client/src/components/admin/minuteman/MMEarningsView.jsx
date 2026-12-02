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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#8FFF00]" /> Partner Earnings & Weekly Settlements
          </h2>
          <p className="text-xs text-[#B1B9AF]">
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
            <RotateCw className={`w-4 h-4 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#929B90]">Total Accrued (Unpaid)</span>
          <p className="font-display font-black text-2xl text-[#FFB547]">
            ₹{data.metrics?.totalAccrued || 0}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">{data.metrics?.pendingPayoutCount || 0} drops awaiting batching</span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#929B90]">Total Disbursed (Paid)</span>
          <p className="font-display font-black text-2xl text-[#8FFF00]">
            ₹{data.metrics?.totalPaid || 0}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">Settled student payouts</span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#929B90]">Weekly Batches</span>
          <p className="font-display font-black text-2xl text-[#78A0FF]">
            {batches.length}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">Generated settlement batches</span>
        </div>

        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#929B90]">Total Platform Deliveries</span>
          <p className="font-display font-black text-2xl text-[#F5F7F2]">
            {data.earnings?.length || 0}
          </p>
          <span className="text-[10px] text-[#B1B9AF]">Verified completed drops</span>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="border-b border-[#263323]">
        <nav className="flex space-x-6 text-sm font-bold">
          <button
            onClick={() => setActiveTab('batches')}
            className={`pb-3 flex items-center gap-2 transition-colors ${
              activeTab === 'batches'
                ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                : 'text-[#929B90] hover:text-[#F5F7F2]'
            }`}
          >
            <Calendar className="w-4 h-4" /> Weekly Settlement Batches ({batches.length})
          </button>
          <button
            onClick={() => setActiveTab('drops')}
            className={`pb-3 flex items-center gap-2 transition-colors ${
              activeTab === 'drops'
                ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                : 'text-[#929B90] hover:text-[#F5F7F2]'
            }`}
          >
            <FileCheck className="w-4 h-4" /> Individual Drops & Ledger ({data.earnings?.length || 0})
          </button>
        </nav>
      </div>

      {/* TAB 1: WEEKLY SETTLEMENT BATCHES */}
      {activeTab === 'batches' && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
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
              <tbody className="divide-y divide-[#263323]">
                {batches.map((batch) => (
                  <tr key={batch._id} className="hover:bg-[#151F15]/50 transition">
                    <td className="py-3.5 px-6">
                      <p className="font-mono font-bold text-[#8FFF00]">{batch.batchId}</p>
                      <p className="text-[10px] text-[#B1B9AF]">
                        {batch.periodIdentifier || `${new Date(batch.periodStart).toLocaleDateString()} - ${new Date(batch.periodEnd).toLocaleDateString()}`}
                      </p>
                    </td>
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#F5F7F2]">
                        {batch.partnerId?.fullName || batch.partnerId?.studentId || 'Partner'}
                      </p>
                      <p className="text-[10px] text-[#929B90]">{batch.partnerId?.phone}</p>
                    </td>
                    <td className="py-3.5 px-6 text-center font-bold text-[#F5F7F2]">
                      {batch.earningCount}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#8FFF00]">
                      ₹{((batch.netPayablePaise || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                    <td className="py-3.5 px-6 font-mono text-[11px] text-[#B1B9AF]">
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
                              className="bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30 hover:bg-[#FF5555]/10 px-2 py-1 rounded-lg text-[11px] font-bold"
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
                          <span className="text-[10px] text-[#8FFF00] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {batches.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-[#929B90]">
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
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Delivery Partner</th>
                  <th className="py-3.5 px-6">Order #</th>
                  <th className="py-3.5 px-6 text-right">Earning Rate</th>
                  <th className="py-3.5 px-6 text-center">Lifecycle Status</th>
                  <th className="py-3.5 px-6">Payout Reference</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263323]">
                {data.earnings?.map((earn) => (
                  <tr key={earn._id} className="hover:bg-[#151F15]/50 transition">
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#F5F7F2]">
                        {earn.partnerId?.fullName || earn.partnerId?.studentId || 'Partner'}
                      </p>
                      <p className="text-[10px] text-[#929B90]">{earn.partnerId?.phone}</p>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-bold text-[#8FFF00]">
                      {earn.orderId?.orderNumber || 'MM-Order'}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#8FFF00]">
                      ₹{((earn.amountPaise || earn.amount || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          earn.earningStatus === 'SETTLED' || earn.payoutStatus === 'PAID'
                            ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                            : earn.earningStatus === 'ON_HOLD'
                            ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30'
                            : earn.earningStatus === 'ALLOCATED'
                            ? 'bg-[#151F15] text-[#78A0FF] border border-[#78A0FF]/30'
                            : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                        }`}
                      >
                        {earn.earningStatus || earn.payoutStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-[#B1B9AF]">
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
                    <td colSpan="6" className="py-8 text-center text-[#929B90]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#8FFF00]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Record Weekly Batch Payout</h3>
              <button onClick={() => setBatchPayoutModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#151F15] p-4 rounded-2xl border border-[#263323] text-xs space-y-1.5">
              <p className="text-[10px] text-[#929B90] uppercase font-bold">Settlement Details</p>
              <p className="font-bold text-[#F5F7F2]">
                Batch: <span className="font-mono text-[#8FFF00]">{targetBatch.batchId}</span>
              </p>
              <p className="text-[#B1B9AF]">
                Partner: <strong className="text-[#F5F7F2]">{targetBatch.partnerId?.fullName || targetBatch.partnerId?.studentId}</strong>
              </p>
              <p className="text-[#8FFF00] font-mono font-black text-lg pt-1">
                Disbursement Amount: ₹{((targetBatch.netPayablePaise || 0) / 100).toFixed(2)} ({targetBatch.earningCount} drops)
              </p>
            </div>

            <form onSubmit={handleProcessBatchPayout} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Payment Execution Method
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="UPI_MANUAL">UPI Manual Transfer</option>
                  <option value="BANK_TRANSFER">Bank IMPS / NEFT Transfer</option>
                  <option value="CASH_MANUAL">Cash Physical Handover</option>
                  <option value="OTHER_MANUAL">Other Authorized Campus Voucher</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  External Transaction / UTR / Cash Voucher Ref #
                </label>
                <input
                  type="text"
                  value={batchPayoutRef}
                  onChange={(e) => setBatchPayoutRef(e.target.value)}
                  placeholder="e.g. UPI-UTR-20261124-778899"
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Audit Notes (Optional)
                </label>
                <input
                  type="text"
                  value={batchPayoutNotes}
                  onChange={(e) => setBatchPayoutNotes(e.target.value)}
                  placeholder="e.g. Verified transfer in presence of warden"
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBatchPayoutModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Record Single Drop Payout</h3>
              <button onClick={() => setPayoutModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] text-xs space-y-1">
              <p className="font-bold text-[#F5F7F2]">
                Partner: {targetEarning.partnerId?.fullName || targetEarning.partnerId?.studentId}
              </p>
              <p className="text-[#8FFF00] font-mono font-bold text-sm">
                Disbursement Amount: ₹{((targetEarning.amountPaise || targetEarning.amount || 0) / 100).toFixed(2)}
              </p>
            </div>

            <form onSubmit={handleProcessSinglePayout} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Campus Settlement / UPI Reference #
                </label>
                <input
                  type="text"
                  value={payoutReference}
                  onChange={(e) => setPayoutReference(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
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
