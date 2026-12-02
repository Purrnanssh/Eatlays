import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  X,
  FileCheck,
  Calendar,
  Settings,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import {
  fetchSettlements,
  fetchSettlementDetail,
  fetchSettlementConfig,
} from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function SettlementsView() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Config Drawer
  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(false);

  // Inspection Drawer
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSettlements({
        status: statusFilter,
        page,
        limit: 20,
      });
      setBatches(data.batches || []);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.batches || []).length);
    } catch (err) {
      setError(err.message || 'Failed to load settlements data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleOpenConfig = async () => {
    setShowConfig(true);
    setConfigLoading(true);
    try {
      const data = await fetchSettlementConfig();
      setConfig(data.config || null);
    } catch (err) {
      // Keep null
    } finally {
      setConfigLoading(false);
    }
  };

  const handleInspect = async (id) => {
    setDetailLoading(true);
    try {
      const data = await fetchSettlementDetail(id);
      setSelectedBatch(data.batch || data);
    } catch (err) {
      const fallback = batches.find((b) => b._id === id || b.batchId === id);
      setSelectedBatch(fallback || null);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredBatches = batches.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const bid = (b.batchId || b._id || '').toLowerCase();
    const partnerName = (b.partnerId?.fullName || '').toLowerCase();
    const studentId = (b.partnerId?.studentId || '').toLowerCase();
    return bid.includes(q) || partnerName.includes(q) || studentId.includes(q);
  });

  // Calculate local metrics across loaded batches
  const totalNetPayablePaise = batches.reduce(
    (sum, b) => sum + (Number(b.netPayablePaise) || 0),
    0
  );
  const approvedBatchesCount = batches.filter(
    (b) => b.batchStatus === 'APPROVED' || b.batchStatus === 'PAID'
  ).length;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Paid & Settled
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#152815] text-[#4ADE80] border border-[#4ADE80]/30">
            <FileCheck className="w-3 h-3" /> Approved
          </span>
        );
      case 'PENDING_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Clock className="w-3 h-3" /> Under Review
          </span>
        );
      case 'REQUIRES_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF7A7A] border border-[#FF5555]/30">
            <AlertTriangle className="w-3 h-3" /> Requires Review
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#121A12] text-[#929B90] border border-[#263323]">
            Draft
          </span>
        );
      case 'REJECTED':
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1A221A] text-[#929B90] border border-[#263323]">
            {status || 'UNKNOWN'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Weekly Settlements (Partner Batches)
              </h2>
              <p className="text-xs text-[#929B90]">
                Weekly partner disbursement batches, audited adjustments, and approval lifecycles.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenConfig}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#121612] border border-[#263323] hover:border-[#A7D129]/40 text-xs text-[#B1B9AF] hover:text-[#F5F7F2] font-semibold transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#A7D129]" />
              Configuration
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#121612] border border-[#263323] hover:border-[#A7D129]/40 text-xs text-[#F5F7F2] font-semibold transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#A7D129]' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Audit Notice */}
        <div className="bg-[#121812] border border-[#1E281E] rounded-xl p-3.5 flex items-start gap-3">
          <FileCheck className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Multi-Way Settlement Governance</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              Batches aggregate eligible partner delivery earnings over a weekly period. Adjustments must be signed and approved prior to payout execution. Payout records update partner lifetime counters automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Batches
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || batches.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database total</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Approved / Paid Batches
          </span>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatCount(approvedBatchesCount)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Ready or completed disbursements</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Batch Net Payable
          </span>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatPaiseToINR(totalNetPayablePaise)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Sum of net payable in snapshot</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#B1B9AF]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#7A8578]">{formatCount(batches.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by batch ID, partner name, student ID..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-[#121612] border border-[#2A332A] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F7F2] placeholder-[#5A6359] focus:outline-none focus:border-[#A7D129]/50"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Batch Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="APPROVED">Approved</option>
              <option value="PAID">Paid</option>
              <option value="REQUIRES_REVIEW">Requires Review</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-[#2E1414] border border-[#FF5555]/30 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#FF5555]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Settlements Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Batch ID</th>
                <th className="py-3 px-4 font-bold">Partner</th>
                <th className="py-3 px-4 font-bold">Period</th>
                <th className="py-3 px-4 font-bold text-right">Eligible</th>
                <th className="py-3 px-4 font-bold text-right">Adjustments</th>
                <th className="py-3 px-4 font-bold text-right">Net Payable</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Generated At</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading settlement batches...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No settlement batches found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((b) => {
                  const partnerName = b.partnerId?.fullName || b.partnerId?.studentId || '—';
                  const adjustments = Number(b.adjustmentsPaise) || 0;

                  return (
                    <tr
                      key={b._id || b.batchId}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {b.batchId || b._id}
                      </td>
                      <td className="py-3 px-4 text-[#F5F7F2] font-semibold">
                        {partnerName}
                      </td>
                      <td className="py-3 px-4 text-[#929B90] whitespace-nowrap">
                        {formatAccountingDate(b.periodStart)} – {formatAccountingDate(b.periodEnd)}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-medium text-[#B1B9AF]">
                        {formatPaiseToINR(b.totalEligibleEarningsPaise)}
                      </td>
                      <td className={`py-3 px-4 text-right font-display font-medium ${adjustments < 0 ? 'text-[#FF5555]' : adjustments > 0 ? 'text-[#A7D129]' : 'text-[#7A8578]'}`}>
                        {adjustments > 0 ? `+${formatPaiseToINR(adjustments)}` : formatPaiseToINR(adjustments)}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#A7D129]">
                        {formatPaiseToINR(b.netPayablePaise)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(b.batchStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#7A8578] whitespace-nowrap">
                        {formatAccountingDate(b.generatedAt || b.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(b._id || b.batchId)}
                          className="px-2 py-1 rounded-lg bg-[#141F14] hover:bg-[#1A2B1A] text-[#A7D129] border border-[#263323] transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
                        >
                          Inspect <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#0A0F0A] border-t border-[#1E281E] text-xs text-[#929B90]">
          <div>
            <span>
              Page <span className="font-bold text-[#F5F7F2]">{page}</span> of{' '}
              <span className="font-bold text-[#F5F7F2]">{totalPages || 1}</span>
              {totalRecords > 0 && ` (${formatCount(totalRecords)} total records)`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="px-3 py-1.5 rounded-lg bg-[#121612] border border-[#263323] text-[#F5F7F2] hover:bg-[#1A221A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="px-3 py-1.5 rounded-lg bg-[#121612] border border-[#263323] text-[#F5F7F2] hover:bg-[#1A221A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Inspection Drawer */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-[#0A0F0A] border-l border-[#222E22] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1E281E]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
                  Settlement Batch Inspection
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedBatch.batchId || selectedBatch._id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedBatch(null)}
                className="w-8 h-8 rounded-lg bg-[#121612] hover:bg-[#1A221A] text-[#929B90] hover:text-[#F5F7F2] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Financial Summary */}
            <div className="space-y-4 text-xs">
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Batch Status:</span>
                  {getStatusBadge(selectedBatch.batchStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Eligible Earnings:</span>
                  <span className="font-display font-medium text-[#F5F7F2]">
                    {formatPaiseToINR(selectedBatch.totalEligibleEarningsPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Signed Adjustments:</span>
                  <span className="font-display font-medium text-[#F5F7F2]">
                    {formatPaiseToINR(selectedBatch.adjustmentsPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#1E281E]">
                  <span className="font-bold text-[#B1B9AF]">Net Payable:</span>
                  <span className="font-display font-black text-base text-[#A7D129]">
                    {formatPaiseToINR(selectedBatch.netPayablePaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Earnings Count:</span>
                  <span className="font-bold text-[#F5F7F2]">
                    {formatCount(selectedBatch.earningCount || (selectedBatch.earningSnapshots || []).length)}
                  </span>
                </div>
              </div>

              {/* Partner Details */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Partner Information
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Partner Name:</span>
                  <span className="font-semibold text-[#F5F7F2]">
                    {selectedBatch.partnerId?.fullName || selectedBatch.partnerSnapshot?.name || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Student ID:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedBatch.partnerId?.studentId || selectedBatch.partnerSnapshot?.studentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">UPI ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedBatch.partnerSnapshot?.upiId || '—'}
                  </span>
                </div>
              </div>

              {/* Adjustments Section */}
              {selectedBatch.adjustments && selectedBatch.adjustments.length > 0 && (
                <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                  <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                    Adjustments Breakdown ({selectedBatch.adjustments.length})
                  </p>
                  <div className="space-y-1.5 divide-y divide-[#182218]">
                    {selectedBatch.adjustments.map((adj, idx) => (
                      <div key={idx} className="flex justify-between items-center pt-1.5">
                        <div>
                          <p className="font-semibold text-[#F5F7F2]">{adj.reason || 'Administrative Adjustment'}</p>
                          <span className="text-[10px] text-[#929B90]">{adj.type || 'STANDARD'}</span>
                        </div>
                        <span className={`font-mono font-bold ${adj.amountPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'}`}>
                          {formatPaiseToINR(adj.amountPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payout Information if Paid */}
              {selectedBatch.payoutRecord && (
                <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                  <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                    Disbursement Payout Record
                  </p>
                  <div className="flex justify-between py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Disbursed At:</span>
                    <span className="text-[#F5F7F2]">
                      {formatAccountingDate(selectedBatch.payoutRecord.disbursedAt)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Payout Reference:</span>
                    <span className="font-mono text-[#F5F7F2]">
                      {selectedBatch.payoutRecord.payoutReference || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#929B90]">Disbursed Amount:</span>
                    <span className="font-display font-bold text-[#A7D129]">
                      {formatPaiseToINR(selectedBatch.payoutRecord.amountPaise)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#1E281E]">
              <button
                onClick={() => setSelectedBatch(null)}
                className="w-full py-2.5 rounded-xl bg-[#141F14] hover:bg-[#1A2B1A] text-[#A7D129] border border-[#A7D129]/30 text-xs font-bold transition-colors"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Config Slide-over Drawer */}
      {showConfig && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#0A0F0A] border-l border-[#222E22] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1E281E]">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#A7D129]" />
                <h3 className="text-base font-display font-black text-[#F5F7F2]">
                  Settlement Configuration
                </h3>
              </div>
              <button
                onClick={() => setShowConfig(false)}
                className="w-8 h-8 rounded-lg bg-[#121612] hover:bg-[#1A221A] text-[#929B90] hover:text-[#F5F7F2] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {configLoading ? (
                <div className="py-12 text-center text-[#929B90]">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#A7D129] mb-2" />
                  Loading configuration...
                </div>
              ) : (
                <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-3">
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Cadence / Period Type:</span>
                    <span className="font-bold text-[#F5F7F2]">{config?.periodType || '—'}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Period Start:</span>
                    <span className="font-bold text-[#F5F7F2]">
                      {config?.periodStartDay !== undefined
                        ? `${DAYS_OF_WEEK[config.periodStartDay]} (${config.periodStartTime || '00:00:00'})`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Period End:</span>
                    <span className="font-bold text-[#F5F7F2]">
                      {config?.periodEndDay !== undefined
                        ? `${DAYS_OF_WEEK[config.periodEndDay]} (${config.periodEndTime || '23:59:59'})`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Timezone:</span>
                    <span className="font-bold text-[#F5F7F2]">{config?.timezone || '—'}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Minimum Settlement Amount:</span>
                    <span className="font-display font-bold text-[#A7D129]">
                      {formatPaiseToINR(config?.minimumSettlementPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Settlement Generation:</span>
                    <span className="font-bold text-[#4ADE80]">
                      {config?.settlementGenerationEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#182218]">
                    <span className="text-[#929B90]">Master Admin Confirmation:</span>
                    <span className={`font-bold ${config?.isConfirmed ? 'text-[#4ADE80]' : 'text-[#FFB547]'}`}>
                      {config?.isConfirmed ? 'Confirmed' : 'Pending Master Admin Confirmation'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[#929B90]">Auto-Approval:</span>
                    <span className="font-bold text-[#929B90]">
                      {config?.autoApproval ? 'Auto-Approval Enabled' : 'Disabled (Strict Manual Master Admin Approval)'}
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-[#121612] p-3 rounded-xl border border-[#263323] text-[11px] text-[#929B90] space-y-1">
                <p className="font-bold text-[#B1B9AF]">Configuration Safeguard</p>
                <p className="leading-relaxed">
                  Configuration changes require Master Admin authorization and are restricted in read-only mode.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1E281E]">
              <button
                onClick={() => setShowConfig(false)}
                className="w-full py-2.5 rounded-xl bg-[#141F14] hover:bg-[#1A2B1A] text-[#A7D129] border border-[#A7D129]/30 text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
