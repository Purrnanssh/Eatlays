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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
            <CheckCircle className="w-3 h-3" /> Matched
          </span>
        );
      case 'RESOLVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#222222] border border-[#EBEBEB]">
            Resolved
          </span>
        );
      case 'REQUIRES_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <Clock className="w-3 h-3" /> Requires Review
          </span>
        );
      case 'MISMATCH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <AlertTriangle className="w-3 h-3" /> Mismatch
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]">
            {status || 'PENDING'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#222222]">
                Reconciliation & Ledger Audit
              </h2>
              <p className="text-xs text-[#6A6A6A]">
                Multi-way reconciliation findings comparing internal database ledgers against gateway capture logs.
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

        {/* Audit Notice */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl p-3.5 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#222222]">Multi-Way Parity Invariant</p>
            <p className="text-[11px] text-[#6A6A6A] leading-relaxed">
              Every captured prepaid payment must have an internal transaction record with matching integer paise. Any discrepancy between gateway settlement reports and internal payment records is highlighted for administrative resolution.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Total Audits
          </span>
          <p className="text-2xl font-display font-black text-[#222222]">
            {formatCount(totalRecords || records.length)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Database matching filter</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Matched Records
          </span>
          <p className="text-2xl font-display font-black text-[#E23744]">
            {formatCount(matchedCount)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">In current page</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Active Discrepancies
          </span>
          <p className={`text-2xl font-display font-black ${discrepancyCount > 0 ? 'text-[#E23744]' : 'text-[#E23744]'}`}>
            {formatCount(discrepancyCount)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">In current page</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Current Page
          </span>
          <p className="text-2xl font-display font-black text-[#6A6A6A]">
            {page} / {totalPages || 1}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">{formatCount(records.length)} on this page</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A6A6A]" />
            <input
              type="text"
              placeholder="Search by reconciliation ID, gateway payment ID, order #..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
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
              <option value="MATCHED">Matched</option>
              <option value="MISMATCH">Mismatch</option>
              <option value="REQUIRES_REVIEW">Requires Review</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6A6A6A]">Discrepancy:</span>
            <select
              value={discrepancyFilter}
              onChange={(e) => handleDiscrepancyFilterChange(e.target.value)}
              className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl px-2.5 py-1.5 text-xs text-[#222222] focus:outline-none focus:border-[#FFE1E4]"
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
        <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-2xl p-4 flex items-center gap-3 text-xs text-[#E23744]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Reconciliation Data Table */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[#6A6A6A]">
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
            <tbody className="divide-y divide-[#EBEBEB]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#6A6A6A]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#E23744]" />
                      <span>Loading reconciliation records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#8C8C8C]">
                    No reconciliation records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const diff = Number(r.differencePaise) || 0;

                  return (
                    <tr
                      key={r._id || r.reconciliationId}
                      className="hover:bg-[#F7F7F7] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#222222]">
                        {r.reconciliationId || r._id}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A]">
                        {r.reconciliationType}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A]">
                        {r.gatewayProvider}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-medium text-[#222222]">
                        {formatPaiseToINR(r.internalAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-display font-medium text-[#222222]">
                        {formatPaiseToINR(r.gatewayAmountPaise)}
                      </td>
                      <td className={`py-3 px-4 text-right font-display font-bold ${diff !== 0 ? 'text-[#E23744]' : 'text-[#E23744]'}`}>
                        {diff > 0 ? `+${formatPaiseToINR(diff)}` : formatPaiseToINR(diff)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(r.reconciliationStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A]">
                        {r.discrepancyType !== 'NONE' ? (
                          <span className="text-[#E23744] font-semibold">{r.discrepancyType}</span>
                        ) : (
                          'None'
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(r._id || r.reconciliationId)}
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
          <div className="w-full max-w-xl bg-[#F7F7F7] border-l border-[#EBEBEB] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EBEBEB]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  Reconciliation Audit Record
                </span>
                <h3 className="text-lg font-display font-black text-[#222222]">
                  {selectedRecord.reconciliationId || selectedRecord._id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="w-8 h-8 rounded-lg bg-[#FFFFFF] hover:bg-[#F7F7F7] text-[#6A6A6A] hover:text-[#222222] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Parity Breakdown */}
            <div className="space-y-4 text-xs">
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Status:</span>
                  {getStatusBadge(selectedRecord.reconciliationStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Discrepancy Type:</span>
                  <span className="font-bold text-[#222222]">{selectedRecord.discrepancyType || 'NONE'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Internal Amount:</span>
                  <span className="font-display font-bold text-[#222222]">
                    {formatPaiseToINR(selectedRecord.internalAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Gateway Amount:</span>
                  <span className="font-display font-bold text-[#222222]">
                    {formatPaiseToINR(selectedRecord.gatewayAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#EBEBEB]">
                  <span className="font-bold text-[#6A6A6A]">Signed Delta (Difference):</span>
                  <span className={`font-display font-black text-sm ${selectedRecord.differencePaise !== 0 ? 'text-[#E23744]' : 'text-[#E23744]'}`}>
                    {selectedRecord.differencePaise > 0 ? `+${formatPaiseToINR(selectedRecord.differencePaise)}` : formatPaiseToINR(selectedRecord.differencePaise)}
                  </span>
                </div>
              </div>

              {/* Discrepancy Details if any */}
              {selectedRecord.discrepancyType !== 'NONE' && (
                <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-xl p-3 text-[11px] text-[#E23744] space-y-1">
                  <p className="font-bold">Discrepancy Audit Details</p>
                  <p className="text-[#E23744]">
                    {selectedRecord.discrepancyDetails || 'Discrepancy flagged between internal ledger and gateway log.'}
                  </p>
                </div>
              )}

              {/* Linked References */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Associated Audit Linkages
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
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Internal Payment ID:</span>
                  <span className="font-mono text-[#222222]">
                    {selectedRecord.internalPaymentId?.transactionId || selectedRecord.internalPaymentId?._id || selectedRecord.internalPaymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Order ID:</span>
                  <span className="font-mono text-[#E23744]">
                    {selectedRecord.orderId?.orderNumber || selectedRecord.orderId?._id || selectedRecord.orderId || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Reconciliation Date:</span>
                  <span className="text-[#222222]">
                    {formatAccountingDate(selectedRecord.reconciliationDate || selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Resolved At:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.resolvedAt ? formatAccountingDate(selectedRecord.resolvedAt) : 'Unresolved'}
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
