import React, { useState, useEffect, useCallback } from 'react';
import {
  Scale,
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
  ShieldCheck,
  FileText,
  HelpCircle,
} from 'lucide-react';
import {
  fetchReconciliationRecords,
  fetchReconciliationDetail,
} from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

export default function ReconciliationView() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [discrepancyFilter, setDiscrepancyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection Drawer
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReconciliationRecords({
        status: statusFilter,
        discrepancyType: discrepancyFilter,
        page,
        limit: 20,
      });
      setRecords(data.records || []);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.records || []).length);
    } catch (err) {
      setError(err.message || 'Failed to load reconciliation records');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, discrepancyFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleDiscrepancyFilterChange = (val) => {
    setDiscrepancyFilter(val);
    setPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleInspect = async (id) => {
    setDetailLoading(true);
    try {
      const data = await fetchReconciliationDetail(id);
      setSelectedRecord(data.record || data);
    } catch (err) {
      const fallback = records.find((r) => r._id === id || r.reconciliationId === id);
      setSelectedRecord(fallback || null);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredRecords = records.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const rid = (r.reconciliationId || r._id || '').toLowerCase();
    const gwPid = (r.gatewayPaymentId || '').toLowerCase();
    const orderNum = (r.orderId?.orderNumber || r.orderId?._id || r.orderId || '').toLowerCase();
    return rid.includes(q) || gwPid.includes(q) || orderNum.includes(q);
  });

  // Calculate local discrepancy metrics
  const matchedCount = records.filter(
    (r) => r.reconciliationStatus === 'MATCHED' || r.discrepancyType === 'NONE'
  ).length;

  const discrepancyCount = records.filter(
    (r) => r.reconciliationStatus !== 'MATCHED' && r.reconciliationStatus !== 'RESOLVED'
  ).length;

  const totalDifferencePaise = records.reduce(
    (sum, r) => sum + (Number(r.differencePaise) || 0),
    0
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'MATCHED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Matched
          </span>
        );
      case 'RESOLVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#152815] text-[#4ADE80] border border-[#4ADE80]/30">
            Resolved
          </span>
        );
      case 'REQUIRES_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Clock className="w-3 h-3" /> Requires Review
          </span>
        );
      case 'MISMATCH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            <AlertTriangle className="w-3 h-3" /> Mismatch
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1A221A] text-[#929B90] border border-[#263323]">
            {status || 'PENDING'}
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
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Reconciliation & Ledger Audit
              </h2>
              <p className="text-xs text-[#929B90]">
                Multi-way reconciliation findings comparing internal database ledgers against gateway capture logs.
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

        {/* Audit Notice */}
        <div className="bg-[#121812] border border-[#1E281E] rounded-xl p-3.5 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Multi-Way Parity Invariant</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              Every captured prepaid payment must have an internal transaction record with matching integer paise. Any discrepancy between gateway settlement reports and internal payment records is highlighted for administrative resolution.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Audits
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || records.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database matching filter</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Matched Records
          </span>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatCount(matchedCount)}
          </p>
          <span className="text-[10px] text-[#7A8578]">In current page</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Active Discrepancies
          </span>
          <p className={`text-2xl font-display font-black ${discrepancyCount > 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'}`}>
            {formatCount(discrepancyCount)}
          </p>
          <span className="text-[10px] text-[#7A8578]">In current page</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#B1B9AF]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#7A8578]">{formatCount(records.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by reconciliation ID, gateway payment ID, order #..."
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
              <option value="MATCHED">Matched</option>
              <option value="MISMATCH">Mismatch</option>
              <option value="REQUIRES_REVIEW">Requires Review</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Discrepancy:</span>
            <select
              value={discrepancyFilter}
              onChange={(e) => handleDiscrepancyFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Discrepancy Types</option>
              <option value="NONE">None</option>
              <option value="AMOUNT_MISMATCH">Amount Mismatch</option>
              <option value="STATUS_MISMATCH">Status Mismatch</option>
              <option value="MISSING_INTERNAL_RECORD">Missing Internal</option>
              <option value="MISSING_GATEWAY_RECORD">Missing Gateway</option>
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

      {/* Reconciliation Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Audit ID</th>
                <th className="py-3 px-4 font-bold">Type</th>
                <th className="py-3 px-4 font-bold">Gateway</th>
                <th className="py-3 px-4 font-bold text-right">Internal Amount</th>
                <th className="py-3 px-4 font-bold text-right">Gateway Amount</th>
                <th className="py-3 px-4 font-bold text-right">Difference</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Discrepancy</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading reconciliation records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No reconciliation records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const diff = Number(r.differencePaise) || 0;

                  return (
                    <tr
                      key={r._id || r.reconciliationId}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {r.reconciliationId || r._id}
                      </td>
                      <td className="py-3 px-4 text-[#B1B9AF]">
                        {r.reconciliationType}
                      </td>
                      <td className="py-3 px-4 text-[#929B90]">
                        {r.gatewayProvider}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-medium text-[#F5F7F2]">
                        {formatPaiseToINR(r.internalAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-medium text-[#F5F7F2]">
                        {formatPaiseToINR(r.gatewayAmountPaise)}
                      </td>
                      <td className={`py-3 px-4 text-right font-display font-bold ${diff !== 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'}`}>
                        {diff > 0 ? `+${formatPaiseToINR(diff)}` : formatPaiseToINR(diff)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(r.reconciliationStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#929B90]">
                        {r.discrepancyType !== 'NONE' ? (
                          <span className="text-[#FF7A7A] font-semibold">{r.discrepancyType}</span>
                        ) : (
                          'None'
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(r._id || r.reconciliationId)}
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
          <div className="w-full max-w-xl bg-[#0A0F0A] border-l border-[#222E22] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1E281E]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
                  Reconciliation Audit Record
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedRecord.reconciliationId || selectedRecord._id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-8 h-8 rounded-lg bg-[#121612] hover:bg-[#1A221A] text-[#929B90] hover:text-[#F5F7F2] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Parity Breakdown */}
            <div className="space-y-4 text-xs">
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Status:</span>
                  {getStatusBadge(selectedRecord.reconciliationStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Discrepancy Type:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.discrepancyType || 'NONE'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Internal Amount:</span>
                  <span className="font-display font-bold text-[#F5F7F2]">
                    {formatPaiseToINR(selectedRecord.internalAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Gateway Amount:</span>
                  <span className="font-display font-bold text-[#F5F7F2]">
                    {formatPaiseToINR(selectedRecord.gatewayAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#1E281E]">
                  <span className="font-bold text-[#B1B9AF]">Signed Delta (Difference):</span>
                  <span className={`font-display font-black text-sm ${selectedRecord.differencePaise !== 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'}`}>
                    {selectedRecord.differencePaise > 0 ? `+${formatPaiseToINR(selectedRecord.differencePaise)}` : formatPaiseToINR(selectedRecord.differencePaise)}
                  </span>
                </div>
              </div>

              {/* Discrepancy Details if any */}
              {selectedRecord.discrepancyType !== 'NONE' && (
                <div className="bg-[#2E1414] border border-[#FF5555]/30 rounded-xl p-3 text-[11px] text-[#FF5555] space-y-1">
                  <p className="font-bold">Discrepancy Audit Details</p>
                  <p className="text-[#FF9E9E]">
                    {selectedRecord.discrepancyDetails || 'Discrepancy flagged between internal ledger and gateway log.'}
                  </p>
                </div>
              )}

              {/* Linked References */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Associated Audit Linkages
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
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Internal Payment ID:</span>
                  <span className="font-mono text-[#F5F7F2]">
                    {selectedRecord.internalPaymentId?.transactionId || selectedRecord.internalPaymentId?._id || selectedRecord.internalPaymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Order ID:</span>
                  <span className="font-mono text-[#A7D129]">
                    {selectedRecord.orderId?.orderNumber || selectedRecord.orderId?._id || selectedRecord.orderId || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Reconciliation Date:</span>
                  <span className="text-[#F5F7F2]">
                    {formatAccountingDate(selectedRecord.reconciliationDate || selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Resolved At:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.resolvedAt ? formatAccountingDate(selectedRecord.resolvedAt) : 'Unresolved'}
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
