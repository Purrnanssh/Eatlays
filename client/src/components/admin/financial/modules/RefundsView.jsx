import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw,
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
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import { fetchRefunds, fetchRefundDetail } from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

export default function RefundsView() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection Drawer
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRefunds({
        status: statusFilter,
        refundChannel: channelFilter,
        refundMethod: methodFilter,
        page,
        limit: 20,
      });
      setRefunds(data.refunds || []);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.refunds || []).length);
    } catch (err) {
      setError(err.message || 'Failed to load refunds data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, channelFilter, methodFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleChannelFilterChange = (val) => {
    setChannelFilter(val);
    setPage(1);
  };

  const handleMethodFilterChange = (val) => {
    setMethodFilter(val);
    setPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleInspect = async (id) => {
    setDetailLoading(true);
    try {
      const data = await fetchRefundDetail(id);
      setSelectedRecord(data.refund || data);
    } catch (err) {
      const fallback = refunds.find((r) => r._id === id || r.refundId === id);
      setSelectedRecord(fallback || null);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredRefunds = refunds.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const orderNum = (r.orderId?.orderNumber || r.orderId?._id || r.orderId || '').toLowerCase();
    const rid = (r.refundId || r._id || '').toLowerCase();
    const student = (r.studentId?.name || r.studentId?.email || '').toLowerCase();
    const reason = (r.refundReason || r.reason || '').toLowerCase();
    return orderNum.includes(q) || rid.includes(q) || student.includes(q) || reason.includes(q);
  });

  // Calculate metric aggregates locally from query records
  const totalProcessedPaise = refunds
    .filter((r) => r.refundStatus === 'PROCESSED')
    .reduce((sum, r) => sum + (Number(r.amountPaise ?? r.amount) || 0), 0);

  const unresolvedCount = refunds.filter(
    (r) => r.refundChannel === 'UNRESOLVED' || (!r.collectionId && !r.paymentId)
  ).length;

  const unresolvedPaise = refunds
    .filter((r) => r.refundChannel === 'UNRESOLVED' || (!r.collectionId && !r.paymentId))
    .reduce((sum, r) => sum + (Number(r.amountPaise ?? r.amount) || 0), 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PROCESSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Processed
          </span>
        );
      case 'REQUESTED':
      case 'APPROVED':
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Clock className="w-3 h-3" /> {status}
          </span>
        );
      case 'FAILED':
      case 'REJECTED':
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            <AlertTriangle className="w-3 h-3" /> {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1A221A] text-[#929B90] border border-[#263323]">
            {status || '—'}
          </span>
        );
    }
  };

  const getChannelBadge = (channel, collectionId, paymentId) => {
    const isOffline = channel === 'OFFLINE' || Boolean(collectionId);
    const isPrepaid = channel === 'PREPAID' || (Boolean(paymentId) && !collectionId);

    if (isOffline) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#121A12] text-[#A7D129] border border-[#A7D129]/30">
          Offline Attributed
        </span>
      );
    }
    if (isPrepaid) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#141F2E] text-[#60A5FA] border border-[#60A5FA]/30">
          Prepaid Attributed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
        <HelpCircle className="w-3 h-3" /> Unresolved
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Attribution Notice */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Refunds & Channel Attributions
              </h2>
              <p className="text-xs text-[#929B90]">
                Customer refund requests, execution records, and intake channel attributions.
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

        {/* Evidential Warning Box */}
        <div className="bg-[#121812] border border-[#1E281E] rounded-xl p-3.5 flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Channel Attribution Discrepancy & Semantics</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              Refunds are attributed strictly by explicit origin ID: `collectionId` attributes to offline post-delivery intake, while `paymentId` attributes to online prepaid intake. Records lacking an explicit origin reference cannot be deducted from specific intake channels and remain unresolved ledger adjustments.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || refunds.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database matching filter</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Processed in Page
          </span>
          <p className="text-2xl font-display font-black text-[#FF7A7A]">
            - {formatPaiseToINR(totalProcessedPaise)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Executed customer refunds</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Unresolved in Page
          </span>
          <p className="text-2xl font-display font-black text-[#FFB547]">
            {formatCount(unresolvedCount)}
          </p>
          <span className="text-[10px] text-[#7A8578]">{formatPaiseToINR(unresolvedPaise)} unattributed</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#B1B9AF]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#7A8578]">{formatCount(refunds.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by refund ID, order #, student, reason..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-[#121612] border border-[#2A332A] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F7F2] placeholder-[#5A6359] focus:outline-none focus:border-[#A7D129]/50"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="APPROVED">Approved</option>
              <option value="PROCESSING">Processing</option>
              <option value="PROCESSED">Processed</option>
              <option value="FAILED">Failed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Channel:</span>
            <select
              value={channelFilter}
              onChange={(e) => handleChannelFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Channels</option>
              <option value="OFFLINE">Offline Collection</option>
              <option value="PREPAID">Prepaid Gateway</option>
              <option value="UNRESOLVED">Unresolved Attribution</option>
              <option value="CONFLICTING">Conflicting (Both Present)</option>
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

      {/* Refunds Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Refund ID</th>
                <th className="py-3 px-4 font-bold">Order #</th>
                <th className="py-3 px-4 font-bold">Channel Attribution</th>
                <th className="py-3 px-4 font-bold">Method</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Student</th>
                <th className="py-3 px-4 font-bold">Processed At</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading refund records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRefunds.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No refund records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredRefunds.map((r) => {
                  const orderNum = r.orderId?.orderNumber || r.orderId?._id || r.orderId || '—';
                  const studentName = r.studentId?.name || r.studentId?.email || '—';

                  return (
                    <tr
                      key={r._id || r.refundId}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {r.refundId || r._id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#A7D129]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4">
                        {getChannelBadge(r.refundChannel, r.collectionId, r.paymentId)}
                      </td>
                      <td className="py-3 px-4 text-[#B1B9AF]">
                        {r.refundMethod || 'ORIGINAL_METHOD'}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#FF7A7A]">
                        - {formatPaiseToINR(r.amountPaise ?? r.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(r.refundStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#929B90] truncate max-w-[120px]">
                        {studentName}
                      </td>
                      <td className="py-3 px-4 text-[#7A8578] whitespace-nowrap">
                        {formatAccountingDate(r.processedAt || r.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(r._id || r.refundId)}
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
                  Refund Inspection
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedRecord.refundId || selectedRecord._id}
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
                  <span className="text-[#929B90]">Status:</span>
                  {getStatusBadge(selectedRecord.refundStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Refund Amount:</span>
                  <span className="font-display font-black text-sm text-[#FF7A7A]">
                    - {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Channel Attribution:</span>
                  {getChannelBadge(selectedRecord.refundChannel, selectedRecord.collectionId, selectedRecord.paymentId)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Refund Method:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.refundMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Gateway Refund ID:</span>
                  <span className="font-mono text-[#F5F7F2] bg-[#141F14] px-2 py-0.5 rounded">
                    {selectedRecord.gatewayRefundId || '—'}
                  </span>
                </div>
              </div>

              {/* Attribution Warning if Unresolved */}
              {(selectedRecord.refundChannel === 'UNRESOLVED' || (!selectedRecord.collectionId && !selectedRecord.paymentId)) && (
                <div className="bg-[#2E1414] border border-[#FF5555]/30 rounded-xl p-3 text-[11px] text-[#FF5555] space-y-1">
                  <p className="font-bold">Unresolved Channel Attribution</p>
                  <p className="text-[#FF9E9E] leading-relaxed">
                    This refund record does not contain an attributed `collectionId` or `paymentId`.
                    It cannot be deducted from specific channel intake and must be tracked as an unresolved ledger adjustment.
                  </p>
                </div>
              )}

              {/* Reason */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-1">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Refund Reason / Notes
                </p>
                <p className="text-[#F5F7F2]">{selectedRecord.refundReason || selectedRecord.reason || 'No reason specified'}</p>
              </div>

              {/* Linked Entities */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Associated Entities
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Order ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.orderId?.orderNumber || selectedRecord.orderId?._id || selectedRecord.orderId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Payment ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.paymentId?.transactionId || selectedRecord.paymentId?._id || selectedRecord.paymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Collection ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.collectionId?.collectionId || selectedRecord.collectionId?._id || selectedRecord.collectionId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Student:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.studentId?.name || selectedRecord.studentId?.email || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Created:</span>
                  <span className="text-[#F5F7F2]">
                    {formatAccountingDate(selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Processed:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.processedAt ? formatAccountingDate(selectedRecord.processedAt) : '—'}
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
