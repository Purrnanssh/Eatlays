import React, { useState, useEffect, useCallback } from 'react';
import {
  Coins,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  ChevronRight,
  RefreshCw,
  X,
  Lock,
  UserCheck,
  Building,
} from 'lucide-react';
import { fetchEarnings } from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

export default function EarningsView() {
  const [earnings, setEarnings] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [payoutFilter, setPayoutFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection Drawer
  const [selectedRecord, setSelectedRecord] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEarnings({
        page,
        limit: 20,
      });
      setEarnings(data.earnings || []);
      setMetrics(data.metrics || null);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.earnings ? data.earnings.length : 0));
    } catch (err) {
      setError(err.message || 'Failed to load earnings data');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handlePayoutFilterChange = (val) => {
    setPayoutFilter(val);
    setPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  const filteredEarnings = earnings.filter((e) => {
    const statusMatch =
      statusFilter === 'ALL' ||
      e.earningStatus === statusFilter ||
      (statusFilter === 'ELIGIBLE' && e.earningStatus === 'ELIGIBLE');
    const payoutMatch =
      payoutFilter === 'ALL' || e.payoutStatus === payoutFilter;

    if (!statusMatch || !payoutMatch) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const partnerName = (e.partnerId?.fullName || '').toLowerCase();
    const studentId = (e.partnerId?.studentId || '').toLowerCase();
    const orderNum = (e.orderId?.orderNumber || e.orderId?._id || e.orderId || '').toLowerCase();
    const eid = (e._id || '').toLowerCase();
    return partnerName.includes(q) || studentId.includes(q) || orderNum.includes(q) || eid.includes(q);
  });

  const getStatusBadge = (earningStatus) => {
    switch (earningStatus) {
      case 'SETTLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Settled
          </span>
        );
      case 'ALLOCATED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#141F2E] text-[#60A5FA] border border-[#60A5FA]/30">
            <Clock className="w-3 h-3" /> Allocated in Batch
          </span>
        );
      case 'ELIGIBLE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Coins className="w-3 h-3" /> Eligible for Batch
          </span>
        );
      case 'ON_HOLD':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            <Lock className="w-3 h-3" /> On Hold
          </span>
        );
      case 'REVERSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF7A7A] border border-[#FF5555]/30">
            Reversed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1A221A] text-[#929B90] border border-[#263323]">
            {earningStatus || 'PENDING'}
          </span>
        );
    }
  };

  const getPayoutBadge = (payoutStatus) => {
    switch (payoutStatus) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#121A12] text-[#A7D129] border border-[#A7D129]/30">
            Disbursed
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#262115] text-[#FFB547] border border-[#FFB547]/30">
            Processing
          </span>
        );
      case 'UNPAID':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#1A221A] text-[#929B90] border border-[#263323]">
            Unpaid
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Policy Notification */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Partner Earnings (Accruals)
              </h2>
              <p className="text-xs text-[#929B90]">
                Delivery partner commission ledger, lifecycle statuses, and batch assignment tracking.
              </p>
            </div>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#121612] border border-[#263323] hover:border-[#A7D129]/40 text-xs text-[#F5F7F2] font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#A7D129]' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Deprecation & Architectural Notice */}
        <div className="bg-[#121812] border border-[#1E281E] rounded-xl p-3.5 flex items-start gap-3">
          <Building className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Settlement Architectural Policy</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              Direct unbatched payout is deprecated. All partner payouts must be disbursed through approved weekly settlement batches via the Settlements module to ensure audit integrity, ledger parity, and strict payout counter consistency.
            </p>
          </div>
        </div>
      </div>

      {/* Inconsistency Warning Banner */}
      {metrics?.inconsistentCount > 0 && (
        <div className="bg-[#2E1414] border border-[#FF5555]/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-[#FF7A7A]">
          <AlertTriangle className="w-5 h-5 text-[#FF5555] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#FF5555]">
              Accounting Inconsistency Warning: {formatCount(metrics.inconsistentCount)} record{metrics.inconsistentCount > 1 ? 's' : ''} ({formatPaiseToINR(metrics.totalInconsistentPaise)}) detected in conflicting states
            </p>
            <p className="text-[11px] text-[#FF9999]/80 leading-relaxed">
              Records with conflicting lifecycle and payout statuses (e.g. Disbursed without Settlement or Settled without Disbursed flag) are isolated from active liabilities and settlement totals until reconciled.
            </p>
          </div>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Active Accrued / Pending
          </span>
          <p className="text-2xl font-display font-black text-[#FFB547]">
            {formatPaiseToINR(metrics?.totalAccruedPaise ?? metrics?.totalAccrued)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Active liability (Eligible + Allocated)</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
              Held Liabilities
            </span>
            <span className="text-[10px] font-bold text-[#FF5555] bg-[#2E1414] px-1.5 py-0.5 rounded border border-[#FF5555]/30">
              {formatCount(metrics?.heldCount || 0)} held
            </span>
          </div>
          <p className="text-2xl font-display font-black text-[#FF5555]">
            {formatPaiseToINR(metrics?.totalHeldPaise ?? metrics?.totalHeld)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Excluded from weekly settlement</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
              Total Paid / Settled
            </span>
            <span className="text-[10px] font-bold text-[#A7D129] bg-[#142A14] px-1.5 py-0.5 rounded border border-[#A7D129]/30">
              {formatCount(metrics?.paidCount || 0)} paid
            </span>
          </div>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatPaiseToINR(metrics?.totalPaidPaise ?? metrics?.totalPaid)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Disbursed to partners</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Pending Orders Count
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(metrics?.pendingPayoutCount)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Deliveries awaiting payout</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || earnings.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database total</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by partner name, student ID, order ID..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-[#121612] border border-[#2A332A] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F7F2] placeholder-[#5A6359] focus:outline-none focus:border-[#A7D129]/50"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Lifecycle:</span>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Lifecycles</option>
              <option value="ELIGIBLE">Eligible (Accrued)</option>
              <option value="ALLOCATED">Allocated</option>
              <option value="SETTLED">Settled</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="PENDING">Pending</option>
              <option value="REVERSED">Reversed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Payout:</span>
            <select
              value={payoutFilter}
              onChange={(e) => handlePayoutFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Payouts</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PROCESSING">Processing</option>
              <option value="PAID">Disbursed (Paid)</option>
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

      {/* Earnings Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Earning ID</th>
                <th className="py-3 px-4 font-bold">Partner</th>
                <th className="py-3 px-4 font-bold">Order #</th>
                <th className="py-3 px-4 font-bold text-right">Earning</th>
                <th className="py-3 px-4 font-bold">Lifecycle Status</th>
                <th className="py-3 px-4 font-bold">Payout Status</th>
                <th className="py-3 px-4 font-bold">Batch ID</th>
                <th className="py-3 px-4 font-bold">Created At</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading partner earnings...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredEarnings.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No partner earnings found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredEarnings.map((e) => {
                  const partnerName = e.partnerId?.fullName || e.partnerId?.studentId || '—';
                  const orderNum = e.orderId?.orderNumber || e.orderId?._id || e.orderId || '—';

                  return (
                    <tr
                      key={e._id}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {e._id.slice(-8)}
                      </td>
                      <td className="py-3 px-4 text-[#F5F7F2] font-semibold">
                        {partnerName}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#A7D129]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#A7D129]">
                        {formatPaiseToINR(e.amountPaise ?? e.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(e.earningStatus || e.status)}
                      </td>
                      <td className="py-3 px-4">
                        {getPayoutBadge(e.payoutStatus)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#929B90]">
                        {e.settlementBatchId ? String(e.settlementBatchId).slice(-8) : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#7A8578] whitespace-nowrap">
                        {formatAccountingDate(e.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedRecord(e)}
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
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#0A0F0A] border-l border-[#222E22] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1E281E]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
                  Earning Record
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedRecord._id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-8 h-8 rounded-lg bg-[#121612] hover:bg-[#1A221A] text-[#929B90] hover:text-[#F5F7F2] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Core Fields */}
            <div className="space-y-4 text-xs">
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Lifecycle Status:</span>
                  {getStatusBadge(selectedRecord.earningStatus || selectedRecord.status)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Payout Status:</span>
                  {getPayoutBadge(selectedRecord.payoutStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Earning Amount:</span>
                  <span className="font-display font-black text-sm text-[#A7D129]">
                    {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Currency:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.currency || 'INR'}</span>
                </div>
              </div>

              {/* Hold Reason if on hold */}
              {selectedRecord.earningStatus === 'ON_HOLD' && (
                <div className="bg-[#2E1414] border border-[#FF5555]/30 rounded-xl p-3 text-[11px] text-[#FF5555] space-y-1">
                  <p className="font-bold">Administrative Hold Reason</p>
                  <p className="text-[#FF9E9E]">{selectedRecord.holdReason || 'Flagged for manual review'}</p>
                </div>
              )}

              {/* Partner & Order Details */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Partner & Delivery Information
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Partner Name:</span>
                  <span className="font-semibold text-[#F5F7F2]">
                    {selectedRecord.partnerId?.fullName || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Student ID:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.partnerId?.studentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Delivered Order #:</span>
                  <span className="font-mono text-[#A7D129]">
                    {selectedRecord.orderId?.orderNumber || selectedRecord.orderId?._id || selectedRecord.orderId || '—'}
                  </span>
                </div>
              </div>

              {/* Batch Allocation */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Settlement Allocation
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Assigned Batch ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.settlementBatchId || 'Unbatched (Accrued)'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Eligible At:</span>
                  <span className="text-[#F5F7F2]">
                    {formatAccountingDate(selectedRecord.eligibleAt || selectedRecord.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1E281E]">
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-full py-2.5 rounded-xl bg-[#141F14] hover:bg-[#1A2B1A] text-[#A7D129] border border-[#A7D129]/30 text-xs font-bold transition-colors"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
