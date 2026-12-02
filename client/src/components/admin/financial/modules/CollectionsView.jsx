import React, { useState, useEffect, useCallback } from 'react';
import {
  Banknote,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  X,
  FileText,
  UserCheck,
} from 'lucide-react';
import { fetchCollections, fetchCollectionDetail } from '../../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatAccountingDate,
} from '../../../../utils/financialFormatters';

export default function CollectionsView() {
  const [collections, setCollections] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection Drawer
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCollections({
        status: statusFilter,
        method: methodFilter,
        search: searchQuery.trim() || undefined,
        page,
        limit: 20,
      });
      setCollections(data.collections || []);
      setMetrics(data.metrics || null);
      setTotalPages(data.totalPages || 1);
      setTotalRecords(data.total || (data.collections ? data.collections.length : 0));
    } catch (err) {
      setError(err.message || 'Failed to load collections data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, searchQuery, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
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
      const data = await fetchCollectionDetail(id);
      setSelectedRecord(data.collection || data);
    } catch (err) {
      const fallback = collections.find((c) => c._id === id || c.collectionId === id);
      setSelectedRecord(fallback || null);
    } finally {
      setDetailLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#142A14] text-[#A7D129] border border-[#A7D129]/30">
            <CheckCircle className="w-3 h-3" /> Confirmed
          </span>
        );
      case 'AWAITING_STUDENT_CONFIRMATION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A2312] text-[#FFB547] border border-[#FFB547]/30">
            <Clock className="w-3 h-3" /> Awaiting Student
          </span>
        );
      case 'DISPUTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E1414] text-[#FF5555] border border-[#FF5555]/30">
            <AlertTriangle className="w-3 h-3" /> Disputed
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
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#F5F7F2]">
                Offline Collections (Post-Delivery)
              </h2>
              <p className="text-xs text-[#929B90]">
                Cash and partner-direct UPI intake collected upon order delivery.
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
          <UserCheck className="w-4 h-4 text-[#A7D129] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#F5F7F2]">Evidential Classification: Application-Confirmed Records (Collections)</p>
            <p className="text-[11px] text-[#929B90] leading-relaxed">
              These records represent offline collections confirmed through the student-confirmation protocol or authorized administrative review. They do not independently prove physical cash custody or bank deposit verification.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Confirmed
          </span>
          <p className="text-2xl font-display font-black text-[#A7D129]">
            {formatPaiseToINR(metrics?.totalCollectedPaise)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Confirmed customer intake</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Awaiting Confirmation
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatPaiseToINR(metrics?.totalAwaitingPaise)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Pending student verification</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Disputed Collections
          </span>
          <p className="text-2xl font-display font-black text-[#FF5555]">
            {formatPaiseToINR(metrics?.totalDisputedPaise)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Under review / non-receipt claim</span>
        </div>

        <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#F5F7F2]">
            {formatCount(totalRecords || collections.length)}
          </p>
          <span className="text-[10px] text-[#7A8578]">Database matching filter</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#929B90]" />
            <input
              type="text"
              placeholder="Search by order ID, collection ID..."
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
              <option value="CONFIRMED">Confirmed</option>
              <option value="AWAITING_STUDENT_CONFIRMATION">Awaiting Confirmation</option>
              <option value="DISPUTED">Disputed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#929B90]">Method:</span>
            <select
              value={methodFilter}
              onChange={(e) => handleMethodFilterChange(e.target.value)}
              className="bg-[#121612] border border-[#2A332A] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F7F2] focus:outline-none focus:border-[#A7D129]/50"
            >
              <option value="ALL">All Methods</option>
              <option value="CASH">Cash</option>
              <option value="UPI_DIRECT">UPI Direct</option>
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

      {/* Collections Data Table */}
      <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0E150E] border-b border-[#1E281E] text-[#929B90]">
                <th className="py-3 px-4 font-bold">Collection ID</th>
                <th className="py-3 px-4 font-bold">Order #</th>
                <th className="py-3 px-4 font-bold">Method</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Student</th>
                <th className="py-3 px-4 font-bold">Partner</th>
                <th className="py-3 px-4 font-bold">Submitted At</th>
                <th className="py-3 px-4 font-bold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182218]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#929B90]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#A7D129]" />
                      <span>Loading collection records...</span>
                    </div>
                  </td>
                </tr>
              ) : collections.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#7A8578]">
                    No collection records found matching criteria.
                  </td>
                </tr>
              ) : (
                collections.map((c) => {
                  const orderNum = c.orderId?.orderNumber || c.orderId?._id || c.orderId || '—';
                  const studentName = c.studentId?.name || c.studentId?.email || '—';
                  const partnerName = c.partnerId?.fullName || c.partnerId?.studentId || '—';

                  return (
                    <tr
                      key={c._id || c.collectionId}
                      className="hover:bg-[#101810] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#F5F7F2]">
                        {c.collectionId || c._id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#A7D129]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#B1B9AF]">
                          {c.collectionMethod === 'UPI_DIRECT' ? 'UPI Direct' : 'Cash'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#F5F7F2]">
                        {formatPaiseToINR(c.amountPaise ?? c.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(c.collectionStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#929B90] truncate max-w-[120px]">
                        {studentName}
                      </td>
                      <td className="py-3 px-4 text-[#929B90] truncate max-w-[120px]">
                        {partnerName}
                      </td>
                      <td className="py-3 px-4 text-[#7A8578] whitespace-nowrap">
                        {formatAccountingDate(c.submittedAt || c.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(c._id || c.collectionId)}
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
                  Record Inspection
                </span>
                <h3 className="text-lg font-display font-black text-[#F5F7F2]">
                  {selectedRecord.collectionId || selectedRecord._id}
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
                  {getStatusBadge(selectedRecord.collectionStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Amount:</span>
                  <span className="font-display font-black text-sm text-[#A7D129]">
                    {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">Method:</span>
                  <span className="font-bold text-[#F5F7F2]">{selectedRecord.collectionMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#929B90]">UPI UTR / Reference:</span>
                  <span className="font-mono text-[#F5F7F2] bg-[#141F14] px-2 py-0.5 rounded">
                    {selectedRecord.upiReference || '—'}
                  </span>
                </div>
              </div>

              {/* UPI Evidence Warning */}
              {selectedRecord.collectionMethod === 'UPI_DIRECT' && (
                <div className="bg-[#1E190E] border border-[#FFB547]/30 rounded-xl p-3 text-[11px] text-[#FFB547] space-y-1">
                  <p className="font-bold">Partner UTR Evidence Disclaimer</p>
                  <p className="text-[#D6B575] leading-relaxed">
                    The reference number above was manually entered or scanned by the delivery partner.
                    It has not been corroborated against a real-time bank statement or payment gateway API.
                  </p>
                </div>
              )}

              {/* Dispute Info */}
              {selectedRecord.collectionStatus === 'DISPUTED' && (
                <div className="bg-[#2E1414] border border-[#FF5555]/30 rounded-xl p-3 text-[11px] text-[#FF5555] space-y-1">
                  <p className="font-bold">Dispute Details</p>
                  <p className="text-[#FF9E9E]">{selectedRecord.disputeReason || 'No dispute details provided'}</p>
                  <p className="text-[10px] text-[#C47070]">
                    Disputed At: {formatAccountingDate(selectedRecord.disputedAt)}
                  </p>
                </div>
              )}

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
                  <span className="text-[#929B90]">Student:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.studentId?.name || selectedRecord.studentId?.email || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Partner:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.partnerId?.fullName || selectedRecord.partnerId?.studentId || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#0E150E] p-4 rounded-xl border border-[#1E281E] space-y-2">
                <p className="font-bold text-[#B1B9AF] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#182218]">
                  <span className="text-[#929B90]">Submitted:</span>
                  <span className="text-[#F5F7F2]">
                    {formatAccountingDate(selectedRecord.submittedAt || selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#929B90]">Confirmed:</span>
                  <span className="text-[#F5F7F2]">
                    {selectedRecord.confirmedAt ? formatAccountingDate(selectedRecord.confirmedAt) : '—'}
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
