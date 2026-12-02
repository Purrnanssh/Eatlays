import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  X,
  ShieldCheck,
} from 'lucide-react';
import { fetchPayments } from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

export default function PrepaidPaymentsView() {
  const [payments, setPayments] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection Drawer
  const [selectedRecord, setSelectedRecord] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPayments({
        status: statusFilter,
        paymentMode: modeFilter,
        page,
        limit: 20,
      });
      setPayments(data.payments || []);
      setMetrics(data.metrics || null);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.payments ? data.payments.length : 0));
    } catch (err) {
      setError(err.message || 'Failed to load prepaid payments data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, modeFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleModeFilterChange = (val) => {
    setModeFilter(val);
    setPage(1);
  };

  const filteredPayments = payments.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const orderNum = (p.orderId?.orderNumber || p.orderId?._id || p.orderId || '').toLowerCase();
    const pid = (p.transactionId || p.paymentId || p._id || '').toLowerCase();
    const gwPid = (p.gatewayPaymentId || '').toLowerCase();
    const gwOid = (p.gatewayOrderId || '').toLowerCase();
    const student = (p.studentId?.name || p.studentId?.email || '').toLowerCase();
    return orderNum.includes(q) || pid.includes(q) || gwPid.includes(q) || gwOid.includes(q) || student.includes(q);
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CAPTURED':
      case 'PAID':
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Captured
          </span>
        );
      case 'CREATED':
      case 'AUTHORIZED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Clock className="w-3 h-3" /> {status}
          </span>
        );
      case 'FAILED':
      case 'CANCELLED':
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            <AlertTriangle className="w-3 h-3" /> {status}
          </span>
        );
      case 'REFUNDED':
      case 'PARTIALLY_REFUNDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#141F2E] text-[#60A5FA] border border-[#60A5FA]/30">
            {status}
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

  return (
    <div className="space-y-6">
      {/* Header & Provenance Warning */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Prepaid Payments (Gateway)
              </h2>
              <p className="text-xs text-[#929B90]">
                Upfront customer payments processed through online payment gateways.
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
          <ShieldCheck className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Evidential Classification: Gateway-Captured Payment Records</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              These records represent webhook and API capture responses from payment processors (e.g. Razorpay).
              Gateway capture verifies customer debit acknowledgment by processor; it does not constitute bank settlement into the merchant operating account.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Captured
          </span>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatPaiseToINR(metrics?.totalCollectedPaise ?? metrics?.totalCollected)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Processed through gateway</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Overdue / Pending
          </span>
          <p className="text-2xl font-display font-black text-[#FFB547]">
            {formatPaiseToINR(metrics?.totalOverduePaise ?? metrics?.totalOverdue)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Unresolved checkout sessions</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || payments.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database matching filter</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#B1B9AF]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#7A8578]">{formatCount(payments.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by order ID, gateway payment ID, student..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              <option value="CAPTURED">Captured</option>
              <option value="AUTHORIZED">Authorized</option>
              <option value="CREATED">Created</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Mode:</span>
            <select
              value={modeFilter}
              onChange={(e) => handleModeFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Modes</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="NETBANKING">Netbanking</option>
              <option value="WALLET">Wallet</option>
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

      {/* Payments Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Payment ID</th>
                <th className="py-3 px-4 font-bold">Gateway Ref</th>
                <th className="py-3 px-4 font-bold">Order #</th>
                <th className="py-3 px-4 font-bold">Mode</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Student</th>
                <th className="py-3 px-4 font-bold">Paid At</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading payment records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No payment records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const orderNum = p.orderId?.orderNumber || p.orderId?._id || p.orderId || '—';
                  const studentName = p.studentId?.name || p.studentId?.email || '—';

                  return (
                    <tr
                      key={p._id || p.transactionId || p.paymentId}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {p.transactionId || p.paymentId || p._id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#929B90] truncate max-w-[130px]" title={p.gatewayPaymentId}>
                        {p.gatewayPaymentId || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#A7D129]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#B1B9AF]">
                          {p.paymentMode || 'ONLINE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#F5F7F2]">
                        {formatPaiseToINR(p.amountPaise ?? p.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(p.status)}
                      </td>
                      <td className="py-3 px-4 text-[#929B90] truncate max-w-[120px]">
                        {studentName}
                      </td>
                      <td className="py-3 px-4 text-[#7A8578] whitespace-nowrap">
                        {formatAccountingDate(p.paidAt || p.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedRecord(p)}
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
                  Payment Record
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedRecord.transactionId || selectedRecord.paymentId || selectedRecord._id}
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
                  {getStatusBadge(selectedRecord.status)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Captured Amount:</span>
                  <span className="font-display font-black text-sm text-[#A7D129]">
                    {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Refunded Amount:</span>
                  <span className="font-bold text-[#FF7A7A]">
                    {formatPaiseToINR(selectedRecord.amountRefundedPaise ?? selectedRecord.refundedAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Payment Mode:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.paymentMode || 'ONLINE'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Gateway Provider:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.gatewayProvider || selectedRecord.provider || 'RAZORPAY'}</span>
                </div>
              </div>

              {/* Gateway References */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Gateway Cryptographic References
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Gateway Payment ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.gatewayPaymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Gateway Order ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.gatewayOrderId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Gateway Signature:</span>
                  <span className="font-mono text-[#7A8578] truncate max-w-[200px]">
                    {selectedRecord.signatureVerified ? 'Verified' : (selectedRecord.gatewaySignature ? 'Present (Unverified)' : 'None')}
                  </span>
                </div>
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
                  <span className="text-[#929B90]">Paid / Verified:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.paidAt ? formatAccountingDate(selectedRecord.paidAt) : '—'}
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
