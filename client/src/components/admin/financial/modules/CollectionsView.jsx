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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
            <CheckCircle className="w-3 h-3" /> Confirmed
          </span>
        );
      case 'AWAITING_STUDENT_CONFIRMATION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <Clock className="w-3 h-3" /> Awaiting Student
          </span>
        );
      case 'DISPUTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
            <AlertTriangle className="w-3 h-3" /> Disputed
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
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-black text-[#222222]">
                Offline Collections (Post-Delivery)
              </h2>
              <p className="text-xs text-[#6A6A6A]">
                Cash and partner-direct UPI intake collected upon order delivery.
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
          <UserCheck className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#222222]">Evidential Classification: Application-Confirmed Records (Collections)</p>
            <p className="text-[11px] text-[#6A6A6A] leading-relaxed">
              These records represent offline collections confirmed through the student-confirmation protocol or authorized administrative review. They do not independently prove physical cash custody or bank deposit verification.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Total Confirmed
          </span>
          <p className="text-2xl font-display font-black text-[#E23744]">
            {formatPaiseToINR(metrics?.totalCollectedPaise)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Confirmed customer intake</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Awaiting Confirmation
          </span>
          <p className="text-2xl font-display font-black text-[#222222]">
            {formatPaiseToINR(metrics?.totalAwaitingPaise)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Pending student verification</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Disputed Collections
          </span>
          <p className="text-2xl font-display font-black text-[#E23744]">
            {formatPaiseToINR(metrics?.totalDisputedPaise)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Under review / non-receipt claim</span>
        </div>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            Total Records
          </span>
          <p className="text-2xl font-display font-black text-[#222222]">
            {formatCount(totalRecords || collections.length)}
          </p>
          <span className="text-[10px] text-[#8C8C8C]">Database matching filter</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A6A6A]" />
            <input
              type="text"
              placeholder="Search by order ID, collection ID..."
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
              <option value="CONFIRMED">Confirmed</option>
              <option value="AWAITING_STUDENT_CONFIRMATION">Awaiting Confirmation</option>
              <option value="DISPUTED">Disputed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6A6A6A]">Method:</span>
            <select
              value={methodFilter}
              onChange={(e) => handleMethodFilterChange(e.target.value)}
              className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-xl px-2.5 py-1.5 text-xs text-[#222222] focus:outline-none focus:border-[#FFE1E4]"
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
        <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-2xl p-4 flex items-center gap-3 text-xs text-[#E23744]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Collections Data Table */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[#6A6A6A]">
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
            <tbody className="divide-y divide-[#EBEBEB]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#6A6A6A]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#E23744]" />
                      <span>Loading collection records...</span>
                    </div>
                  </td>
                </tr>
              ) : collections.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-[#8C8C8C]">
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
                      className="hover:bg-[#F7F7F7] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#222222]">
                        {c.collectionId || c._id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#E23744]">
                        {orderNum}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#6A6A6A]">
                          {c.collectionMethod === 'UPI_DIRECT' ? 'UPI Direct' : 'Cash'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-[#222222]">
                        {formatPaiseToINR(c.amountPaise ?? c.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(c.collectionStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A] truncate max-w-[120px]">
                        {studentName}
                      </td>
                      <td className="py-3 px-4 text-[#6A6A6A] truncate max-w-[120px]">
                        {partnerName}
                      </td>
                      <td className="py-3 px-4 text-[#8C8C8C] whitespace-nowrap">
                        {formatAccountingDate(c.submittedAt || c.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleInspect(c._id || c.collectionId)}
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
                  Record Inspection
                </span>
                <h3 className="text-lg font-display font-black text-[#222222]">
                  {selectedRecord.collectionId || selectedRecord._id}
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
                  {getStatusBadge(selectedRecord.collectionStatus)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Amount:</span>
                  <span className="font-display font-black text-sm text-[#E23744]">
                    {formatPaiseToINR(selectedRecord.amountPaise ?? selectedRecord.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">Method:</span>
                  <span className="font-bold text-[#222222]">{selectedRecord.collectionMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#6A6A6A]">UPI UTR / Reference:</span>
                  <span className="font-mono text-[#222222] bg-[#F7F7F7] px-2 py-0.5 rounded">
                    {selectedRecord.upiReference || '—'}
                  </span>
                </div>
              </div>

              {/* UPI Evidence Warning */}
              {selectedRecord.collectionMethod === 'UPI_DIRECT' && (
                <div className="bg-[#F7F7F7] border border-[#FFE1E4] rounded-xl p-3 text-[11px] text-[#E23744] space-y-1">
                  <p className="font-bold">Partner UTR Evidence Disclaimer</p>
                  <p className="text-[#6A6A6A] leading-relaxed">
                    The reference number above was manually entered or scanned by the delivery partner.
                    It has not been corroborated against a real-time bank statement or payment gateway API.
                  </p>
                </div>
              )}

              {/* Dispute Info */}
              {selectedRecord.collectionStatus === 'DISPUTED' && (
                <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-xl p-3 text-[11px] text-[#E23744] space-y-1">
                  <p className="font-bold">Dispute Details</p>
                  <p className="text-[#E23744]">{selectedRecord.disputeReason || 'No dispute details provided'}</p>
                  <p className="text-[10px] text-[#E23744]">
                    Disputed At: {formatAccountingDate(selectedRecord.disputedAt)}
                  </p>
                </div>
              )}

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
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Student:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.studentId?.name || selectedRecord.studentId?.email || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Partner:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.partnerId?.fullName || selectedRecord.partnerId?.studentId || '—'}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#F7F7F7] p-4 rounded-xl border border-[#EBEBEB] space-y-2">
                <p className="font-bold text-[#6A6A6A] text-[11px] uppercase tracking-wider">
                  Timestamp Audit
                </p>
                <div className="flex justify-between py-1 border-b border-[#EBEBEB]">
                  <span className="text-[#6A6A6A]">Submitted:</span>
                  <span className="text-[#222222]">
                    {formatAccountingDate(selectedRecord.submittedAt || selectedRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6A6A6A]">Confirmed:</span>
                  <span className="text-[#222222]">
                    {selectedRecord.confirmedAt ? formatAccountingDate(selectedRecord.confirmedAt) : '—'}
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
