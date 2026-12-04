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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
            <CheckCircle className="w-3 h-3" /> Captured
          </span>
        );
      case 'CREATED':
      case 'AUTHORIZED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <Clock className="w-3 h-3" /> {status}
          </span>
        );
      case 'FAILED':
      case 'CANCELLED':
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <AlertTriangle className="w-3 h-3" /> {status}
          </span>
        );
      case 'REFUNDED':
      case 'PARTIALLY_REFUNDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB]">
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]">
            {status || '—'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Provenance Warning */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#222222]">
                Prepaid Payments (Gateway)
              </h2>
              <p className="text-xs text-[#6A6A6A]">
                Upfront customer payments processed through online payment gateways.
              </p>
            </div>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB] hover:border-[#FFE1E4] text-xs text-[#222222] font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#E23744]' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Evidential Warning Box */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl p-3.5 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#222222]">Evidential Classification: Gateway-Captured Payment Records</p>
            <p className="text-[11px] text-[#6A6A6A] leading-relaxed">
              These records represent webhook and API capture responses from payment processors (e.g. Razorpay).
              Gateway capture verifies customer debit acknowledgment by processor; it does not constitute bank settlement into the merchant operating account.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Total Captured
          </span>
          <p className="text-2xl font-display font-black text-[#E23744]">
            {formatPaiseToINR(metrics?.totalCollectedPaise ?? metrics?.totalCollected)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Processed through gateway</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Overdue / Pending
          </span>
          <p className="text-2xl font-display font-black text-[#E23744]">
            {formatPaiseToINR(metrics?.totalOverduePaise ?? metrics?.totalOverdue)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Unresolved checkout sessions</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#222222]">
            {formatCount(totalRecords || payments.length)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Database matching filter</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#6A6A6A]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">{formatCount(payments.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A6A6A]" />
            <input
              type="text"
              placeholder="Search by order ID, gateway payment ID, student..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl pl-9 pr-3 py-2 text-xs text-[#222222] placeholder-[#8C8C8C] focus:outline-none focus:border-[#FFE1E4]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6A6A6A]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl px-2.5 py-1.5 text-xs text-[#222222] focus:outline-none focus:border-[#FFE1E4]"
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
            <span className="text-xs text-[#6A6A6A]">Mode:</span>
            <select
              value={modeFilter}
              onChange={(e) => handleModeFilterChange(e.target.value)}
              className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl px-2.5 py-1.5 text-xs text-[#222222] focus:outline-none focus:border-[#FFE1E4]"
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
        <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-2xl p-4 flex items-center gap-3 text-xs text-[#E23744]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Payments Data Table */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[#6A6A6A]">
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
            <tbody className="divide-y divide-[#EBEBEB]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#6A6A6A]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#E23744]" />
                      <span>Loading payment records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#8C8C8C]">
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
                      className="hover:bg-[#F7F7F7] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#222222]">
                        {p.transactionId || p.paymentId || p._id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#6A6A6A] truncate max-w-[130px]" title={p.gatewayPaymentId}>
                        {p.gatewayPaymentId || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#E23744]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#6A6A6A]">
                          {p.paymentMode || 'ONLINE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#222222]">
                        {formatPaiseToINR(p.amountPaise ?? p.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(p.status)}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A] truncate max-w-[120px]">
                        {studentName}
                      </td>
                      <td className="py-3 px-4 text-[#8C8C8C] whitespace-nowrap">
                        {formatAccountingDate(p.paidAt || p.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedRecord(p)}
                          className="px-2 py-1 rounded-lg bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[#E23744] border border-[#EBEBEB] transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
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
        <div className="flex items-center justify-between px-4 py-3 bg-[#F7F7F7] border-t border-[#EBEBEB] text-xs text-[#6A6A6A]">
          <div>
            <span>
              Page <span className="font-bold text-[#222222]">{page}</span> of{' '}
              <span className="font-bold text-[#222222]">{totalPages || 1}</span>
              {totalRecords > 0 && ` (${formatCount(totalRecords)} total records)`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EBEBEB] text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EBEBEB] text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Inspection Drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#222222]/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#F7F7F7] border-l border-[#EBEBEB] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EBEBEB]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  Payment Record
                </span>
                <h3 className="text-lg font-display font-black text-[#222222]">
                  {selectedRecord.transactionId || selectedRecord.paymentId || selectedRecord._id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-8 h-8 rounded-lg bg-[#FFFFFF] hover:bg-[#F7F7F7] text-[#6A6A6A] hover:text-[#222222] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Core Fields */}
            <div className="space-y-4 text-xs">
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Status:</span>
                  {getStatusBadge(selectedRecord.status)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Captured Amount:</span>
                  <span className="font-display font-black text-sm text-[#E23744]">
                    {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Refunded Amount:</span>
                  <span className="font-bold text-[#E23744]">
                    {formatPaiseToINR(selectedRecord.amountRefundedPaise ?? selectedRecord.refundedAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Payment Mode:</span>
                  <span className="font-bold text-[#222222]">{selectedRecord.paymentMode || 'ONLINE'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Gateway Provider:</span>
                  <span className="font-bold text-[#222222]">{selectedRecord.gatewayProvider || selectedRecord.provider || 'RAZORPAY'}</span>
                </div>
              </div>

              {/* Gateway References */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Gateway Cryptographic References
                </p>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Gateway Payment ID:</span>
                  <span className="font-mono text-[#222222]">
                    {selectedRecord.gatewayPaymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Gateway Order ID:</span>
                  <span className="font-mono text-[#222222]">
                    {selectedRecord.gatewayOrderId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Gateway Signature:</span>
                  <span className="font-mono text-[#8C8C8C] truncate max-w-[200px]">
                    {selectedRecord.signatureVerified ? 'Verified' : (selectedRecord.gatewaySignature ? 'Present (Unverified)' : 'None')}
                  </span>
                </div>
              </div>

              {/* Linked Entities */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Associated Entities
                </p>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Order ID:</span>
                  <span className="font-mono text-[#222222]">
                    {selectedRecord.orderId?.orderNumber || selectedRecord.orderId?._id || selectedRecord.orderId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Student:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.studentId?.name || selectedRecord.studentId?.email || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Created:</span>
                  <span className="text-[#222222]">
                    {formatAccountingDate(selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Paid / Verified:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.paidAt ? formatAccountingDate(selectedRecord.paidAt) : '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EBEBEB]">
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-full py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[#E23744] border border-[#FFE1E4] text-xs font-bold transition-colors"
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
