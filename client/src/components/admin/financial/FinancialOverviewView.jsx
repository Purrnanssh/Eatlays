import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Info,
  Calendar,
  Wallet,
  CreditCard,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Scale,
  ShieldAlert,
  Clock,
  Layers,
  FileCheck2,
  FileWarning,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchFinancialOverview } from '../../../services/minutemanFinancialService';
import {
  formatPaiseToINR,
  formatCount,
  formatFinancialDate,
  getInflowStatusMeta,
  getSeverityBadgeClass,
} from '../../../utils/financialFormatters';

export default function FinancialOverviewView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadOverview = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const result = await fetchFinancialOverview();
      setData(result);
      if (isManualRefresh) {
        toast.success('Financial overview updated from authoritative records');
      }
    } catch (err) {
      setError(err);
      if (isManualRefresh) {
        toast.error(`Refresh failed: ${err.message}`);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOverview(false);
  }, [loadOverview]);

  // Loading UX State
  if (loading && !data) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#121A12] border border-[#263323] flex items-center justify-center text-[#A7D129] shadow-lg">
          <RotateCw className="w-6 h-6 animate-spin" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#F5F7F2]">Loading Financial Operations Overview</h2>
          <p className="text-xs text-[#929B90] mt-1">
            Aggregating authoritative records across collections, prepaid payments, refunds, and settlements...
          </p>
        </div>
      </div>
    );
  }

  // Error UX State (including 401/403)
  if (error && !data) {
    const isPermissionError = error.status === 403 || error.code === 'FORBIDDEN';
    const isAuthError = error.status === 401 || error.code === 'UNAUTHORIZED';

    return (
      <div className="py-16 max-w-xl mx-auto text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#261515] border border-[#FF5555]/40 flex items-center justify-center text-[#FF5555] shadow-lg">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#F5F7F2]">
            {isPermissionError
              ? 'Access Restricted: Master Admin Required'
              : isAuthError
              ? 'Authentication Session Required'
              : 'Unable to Load Financial Overview'}
          </h2>
          <p className="text-xs text-[#B1B9AF] mt-1.5 leading-relaxed">
            {isPermissionError
              ? 'Your account does not possess the requisite Master Admin authority to inspect financial operations and reconciliation ledgers.'
              : isAuthError
              ? 'Please sign in with authorized Master Admin credentials to access the financial operations dashboard.'
              : error.message || 'An error occurred while retrieving authoritative financial metrics.'}
          </p>
        </div>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => loadOverview(true)}
            className="px-4 py-2 rounded-xl bg-[#152415] hover:bg-[#1E331E] border border-[#A7D129]/40 text-[#A7D129] text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" /> Retry Request
          </button>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const inflow = summary.inflowOverview || {};
  const collections = summary.collections || {};
  const payments = summary.prepaidPayments || {};
  const refunds = summary.refunds || {};
  const earnings = summary.partnerEarnings || {};
  const settlements = summary.settlementBatches || {};
  const actionRequired = summary.actionRequired || {};
  const dataQualityWarnings = summary.dataQualityWarnings || [];
  const filters = data?.filters || {};
  const statusMeta = getInflowStatusMeta(inflow.netInflowCalculationStatus);

  // Applied Date Range Display
  const appliedRange = filters.appliedDateRange;
  const isPeriodFiltered = Boolean(filters.startDate || filters.endDate || appliedRange);

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------- */}
      {/* A. PAGE HEADER & REFRESH CONTROL                              */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#263323]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#F5F7F2] tracking-tight">
              Minute Man Financial Overview
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#B1B9AF]">
            Authoritative financial operations snapshot across 6 financial models and customer order records.
          </p>
        </div>

        {/* Date Range & Manual Refresh */}
        <div className="flex flex-wrap items-center gap-3">
          {isPeriodFiltered ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0E150E] border border-[#222E22] text-xs text-[#B1B9AF]">
              <Calendar className="w-3.5 h-3.5 text-[#A7D129]" />
              <span>
                {formatFinancialDate(appliedRange?.start || filters.startDate, false)} —{' '}
                {formatFinancialDate(appliedRange?.end || filters.endDate, false)}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E150E] border border-[#222E22] text-xs text-[#929B90]">
              <Calendar className="w-3.5 h-3.5 text-[#A7D129]" />
              <span>All-Time Cumulative Period</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => loadOverview(true)}
            disabled={refreshing}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              refreshing
                ? 'bg-[#152415] text-[#A7D129] border border-[#A7D129]/40 opacity-70 cursor-not-allowed'
                : 'bg-[#152415] hover:bg-[#1E331E] text-[#A7D129] border border-[#A7D129]/40 shadow-sm'
            }`}
            title="Re-fetch authoritative overview from approved endpoint"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Discrepancy & Status Alert Banner */}
      {inflow.netInflowCalculationStatus === 'DEFICIT_DISCREPANCY' && (
        <div className="p-4 rounded-2xl bg-[#2E1010] border border-[#FF5555]/50 flex items-start gap-3 text-xs text-[#FF8585]">
          <AlertCircle className="w-5 h-5 text-[#FF5555] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#F5F7F2] text-sm">Negative Net Inflow Discrepancy</p>
            <p>
              Calculated net collected inflow or a channel net balance is negative. Processed refunds exceed recorded gross intake for this period. Negative values are strictly preserved without artificial zero-clamping.
            </p>
          </div>
        </div>
      )}

      {inflow.netInflowCalculationStatus === 'REQUIRES_REVIEW' && (
        <div className="p-4 rounded-2xl bg-[#261E10] border border-[#FFB547]/40 flex items-start gap-3 text-xs text-[#FFD185]">
          <AlertTriangle className="w-5 h-5 text-[#FFB547] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#F5F7F2] text-sm">Administrative Review Required</p>
            <p>
              Unresolved refund sources or cross-channel order overlap discrepancies exist in this period. Clean verified status cannot be reported until discrepancies are audited.
            </p>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* B. KEY FINANCIAL METRICS CARDS                                */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#A7D129]" /> Key Financial Operations Metrics
          </h2>
          <span className="text-[11px] text-[#929B90]">
            Values in INR • Negative balances preserved
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Application-Confirmed Collections */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#A7D129]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Application-Confirmed Collections</span>
              <Wallet className="w-4 h-4 text-[#A7D129]" />
            </div>
            <p className="font-display font-black text-2xl text-[#F5F7F2]">
              {formatPaiseToINR(inflow.confirmedOfflineCollectionsPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              {formatCount(collections.confirmedCount)} confirmed offline cash & UPI transactions
            </p>
          </div>

          {/* Card 2: Gateway-Captured Prepaid Payments */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#A7D129]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Gateway-Captured Payments</span>
              <CreditCard className="w-4 h-4 text-[#A7D129]" />
            </div>
            <p className="font-display font-black text-2xl text-[#F5F7F2]">
              {formatPaiseToINR(inflow.capturedPrepaidPaymentsPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              {formatCount(payments.capturedCount)} captured online payment transactions
            </p>
          </div>

          {/* Card 3: Total Processed Refunds */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FF5555]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Processed Refunds</span>
              <RotateCcw className="w-4 h-4 text-[#FF5555]" />
            </div>
            <p className="font-display font-black text-2xl text-[#FF7A7A]">
              {formatPaiseToINR(inflow.totalProcessedRefundsPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              {formatCount(refunds.processedCount)} total processed customer disbursements
            </p>
          </div>

          {/* Card 4: Net Collected Inflow */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#A7D129]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Net Collected Inflow</span>
              <Scale className="w-4 h-4 text-[#A7D129]" />
            </div>
            <p
              className={`font-display font-black text-2xl ${
                inflow.netCollectedInflowPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'
              }`}
            >
              {formatPaiseToINR(inflow.netCollectedInflowPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              Gross intake minus processed refunds (Exact arithmetic identity)
            </p>
          </div>

          {/* Card 5: Estimated Deduplicated Customer Inflow (PRIMARY) */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#A7D129]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Estimated Customer Inflow</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#1A221A] text-[#A7D129] border border-[#A7D129]/30">
                Estimated
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#F5F7F2]">
              {formatPaiseToINR(inflow.estimatedDeduplicatedCustomerInflowPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              Conservative baseline intake excluding unresolved overlap discrepancy
            </p>
          </div>

          {/* Card 6: Estimated Deduplicated Net Inflow (PRIMARY) */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#A7D129]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Estimated Net Inflow</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#1A221A] text-[#A7D129] border border-[#A7D129]/30">
                Estimated
              </span>
            </div>
            <p
              className={`font-display font-black text-2xl ${
                inflow.estimatedDeduplicatedNetInflowPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'
              }`}
            >
              {formatPaiseToINR(inflow.estimatedDeduplicatedNetInflowPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              Net cash position excluding unresolved cross-channel discrepancy
            </p>
          </div>

          {/* Card 7: Conflicting Overlap Estimate */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFB547]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Conflicting Overlap Estimate</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#262115] text-[#FFB547] border border-[#FFB547]/30">
                Estimated
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#FFB547]">
              {formatPaiseToINR(inflow.conflictingOverlapPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              {formatCount(inflow.channelOverlapOrderCount)} order(s) under duplicate-payment hypothesis
            </p>
          </div>

          {/* Card 8: Unresolved Refund Exposure */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FF5555]/30 transition-all">
            <div className="flex items-center justify-between text-[#929B90] text-xs">
              <span className="font-semibold text-[#B1B9AF]">Unresolved Refund Exposure</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#2E1818] text-[#FF7A7A] border border-[#FF7A7A]/30">
                Audit Required
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#FF7A7A]">
              {formatPaiseToINR(inflow.unresolvedRefundsPaise)}
            </p>
            <p className="text-[11px] text-[#929B90] leading-tight">
              {formatCount(inflow.unresolvedRefundsCount)} refund(s) excluded from channel net deductions
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* C. CHANNEL BREAKDOWN: OFFLINE VS PREPAID                       */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#A7D129]" /> Source-Attributed Channel Breakdown
          </h2>
          <span className="text-[11px] text-[#929B90]">
            Channel nets reflect source record attribution, not bank settlement proof
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Offline Post-Delivery Collections Channel */}
          <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1E281E]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#F5F7F2]">Offline Collections Channel</h3>
                  <p className="text-[10px] text-[#929B90]">Student cash & delivery UPI</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#121A12] text-[#A7D129] border border-[#A7D129]/30">
                Application-Confirmed
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-[#929B90]">Confirmed Collections Intake:</span>
                <span className="font-bold text-[#F5F7F2]">
                  {formatPaiseToINR(collections.totalConfirmedPaise)} ({formatCount(collections.confirmedCount)})
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#929B90]">Attributed Offline Refunds:</span>
                <span className="font-bold text-[#FF7A7A]">
                  - {formatPaiseToINR(summary.refunds?.sourceResolution?.resolvedOfflinePaise ?? summary.refunds?.byChannel?.OFFLINE?.amountPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-[#1E281E] text-sm">
                <span className="font-bold text-[#B1B9AF]">Source-Attributed Offline Net:</span>
                <span
                  className={`font-display font-black text-lg ${
                    inflow.netOfflineCollectionsPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'
                  }`}
                >
                  {formatPaiseToINR(inflow.netOfflineCollectionsPaise)}
                </span>
              </div>

              {/* Collections Method Breakdown */}
              <div className="bg-[#0E150E] p-3 rounded-xl border border-[#1E281E] space-y-2 mt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
                  By Collection Method
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#929B90] block">Cash:</span>
                    <span className="font-semibold text-[#F5F7F2]">
                      {formatPaiseToINR(collections.byMethod?.CASH?.amountPaise)} ({formatCount(collections.byMethod?.CASH?.count)})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#929B90] block">UPI Direct:</span>
                    <span className="font-semibold text-[#F5F7F2]">
                      {formatPaiseToINR(collections.byMethod?.UPI_DIRECT?.amountPaise)} ({formatCount(collections.byMethod?.UPI_DIRECT?.count)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Outstanding Operational Items */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[#121612] border border-[#1E281E]">
                  <span className="text-[#929B90] block">Disputed Collections:</span>
                  <span className="font-bold text-[#FFB547]">
                    {formatPaiseToINR(collections.totalDisputedPaise)} ({formatCount(collections.disputedCount)})
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#121612] border border-[#1E281E]">
                  <span className="text-[#929B90] block">Awaiting Confirmation:</span>
                  <span className="font-bold text-[#F5F7F2]">
                    {formatPaiseToINR(collections.totalAwaitingPaise)} ({formatCount(collections.awaitingCount)})
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-[#7A8578] italic pt-1">
              Evidence Note: Application-confirmed collection records. Does not independently prove physical cash receipt, deposit, or bank settlement.
            </p>
          </div>

          {/* Prepaid Online Payment Gateway Channel */}
          <div className="bg-[#0A0F0A] border border-[#222E22] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1E281E]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#141F14] border border-[#222E22] flex items-center justify-center text-[#A7D129]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#F5F7F2]">Prepaid Payment Channel</h3>
                  <p className="text-[10px] text-[#929B90]">Gateway-captured checkout orders</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#121A12] text-[#A7D129] border border-[#A7D129]/30">
                Gateway-Captured
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-[#929B90]">Captured Gross Payments:</span>
                <span className="font-bold text-[#F5F7F2]">
                  {formatPaiseToINR(payments.totalCapturedGrossPaise)} ({formatCount(payments.capturedCount)})
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#929B90]">Attributed Prepaid Refunds:</span>
                <span className="font-bold text-[#FF7A7A]">
                  - {formatPaiseToINR(summary.refunds?.sourceResolution?.resolvedPrepaidPaise ?? summary.refunds?.byChannel?.PREPAID?.amountPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-[#1E281E] text-sm">
                <span className="font-bold text-[#B1B9AF]">Source-Attributed Prepaid Net:</span>
                <span
                  className={`font-display font-black text-lg ${
                    inflow.netPrepaidInflowPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'
                  }`}
                >
                  {formatPaiseToINR(inflow.netPrepaidInflowPaise)}
                </span>
              </div>

              {/* Overdue Orders / Refund Reservoirs */}
              <div className="bg-[#0E150E] p-3 rounded-xl border border-[#1E281E] space-y-2 mt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
                  Prepaid Status Balances
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#929B90] block">Refunded to Date:</span>
                    <span className="font-semibold text-[#F5F7F2]">
                      {formatPaiseToINR(payments.totalRefundedPaise)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#929B90] block">Refund Reserved:</span>
                    <span className="font-semibold text-[#F5F7F2]">
                      {formatPaiseToINR(payments.totalRefundReservedPaise)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Overdue Orders Alert */}
              <div className="p-2.5 rounded-xl bg-[#121612] border border-[#1E281E] text-[11px] flex items-center justify-between">
                <span className="text-[#929B90]">Overdue Unconfirmed Post-Delivery:</span>
                <span className="font-bold text-[#FF5555]">
                  {formatPaiseToINR(payments.totalOverduePaise)} ({formatCount(payments.overdueOrdersCount)})
                </span>
              </div>
            </div>

            <p className="text-[10px] text-[#7A8578] italic pt-1">
              Evidence Note: Gateway-captured payment records. Does not independently prove merchant bank payout or gateway clearing settlement.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* D. REFUND & OVERLAP WARNINGS SECTION                         */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-[#FFB547]" /> Discrepancies & Cross-Channel Overlap Audit
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Overlap Deduction Notice */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#F5F7F2]">Cross-Channel Overlap Deduction</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#262115] text-[#FFB547] border border-[#FFB547]/30">
                Mathematical Estimate
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#929B90]">Overlapping Orders Count:</span>
                <span className="font-bold text-[#F5F7F2]">{formatCount(inflow.channelOverlapOrderCount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929B90]">Conflicting Overlap Amount (min(C, P)):</span>
                <span className="font-bold text-[#FFB547]">{formatPaiseToINR(inflow.conflictingOverlapPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929B90]">Unresolved Amount Mismatches:</span>
                <span className="font-bold text-[#FF7A7A]">
                  {formatCount(inflow.channelOverlapAmountMismatchCount)} orders ({formatPaiseToINR(inflow.unresolvedOverlapPaise)})
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#929B90] bg-[#080C08] p-3 rounded-xl border border-[#1A241A] leading-relaxed">
              <strong>Audit Policy:</strong> `conflictingOverlapPaise` calculates min(C, P) as a mathematical estimate under the duplicate-payment hypothesis. Matching `orderId` establishes order association, not proof of duplicate customer funds.
            </p>
          </div>

          {/* Unresolved Refund Sources */}
          <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#F5F7F2]">Unresolved Refund Sources</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#2E1818] text-[#FF7A7A] border border-[#FF7A7A]/30">
                Exclusion Active
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#929B90]">Unresolved Refunds Count:</span>
                <span className="font-bold text-[#FF7A7A]">{formatCount(inflow.unresolvedRefundsCount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929B90]">Total Unresolved Amount:</span>
                <span className="font-bold text-[#FF7A7A]">{formatPaiseToINR(inflow.unresolvedRefundsPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929B90]">Channel Attribution Status:</span>
                <span className="font-bold text-[#A7D129]">Strictly Excluded from Channels</span>
              </div>
            </div>
            <p className="text-[11px] text-[#929B90] bg-[#080C08] p-3 rounded-xl border border-[#1A241A] leading-relaxed">
              <strong>Integrity Guard:</strong> Unresolved refunds lack unambiguous originating transactions (`collectionId` or `paymentId`). They are deducted from net collected cash (Net Cash) but never deducted from specific channel nets.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* E. DATA QUALITY & EVENT-DATE CONFIDENCE                      */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#A7D129]" /> Event-Date Confidence & Data Quality
          </h2>
          <span className="text-[11px] text-[#929B90]">
            Confidence status across all financial timestamp records
          </span>
        </div>

        {/* Confidence Tier Cards */}
        {inflow.eventDateConfidence && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A7D129] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#F5F7F2]">
                {formatCount(inflow.eventDateConfidence.verifiedCount)}
              </p>
              <p className="text-[11px] text-[#929B90]">
                {formatPaiseToINR(inflow.eventDateConfidence.verifiedPaise)} verified event timestamps
              </p>
            </div>

            <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547] flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5" /> Fallback (createdAt)
              </span>
              <p className="font-display font-black text-xl text-[#FFB547]">
                {formatCount(inflow.eventDateConfidence.fallbackCount)}
              </p>
              <p className="text-[11px] text-[#929B90]">
                {formatPaiseToINR(inflow.eventDateConfidence.fallbackPaise)} relies on record creation
              </p>
            </div>

            <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF7A7A] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Missing Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#FF7A7A]">
                {formatCount(inflow.eventDateConfidence.missingTimestampCount)}
              </p>
              <p className="text-[11px] text-[#929B90]">
                {formatPaiseToINR(inflow.eventDateConfidence.missingTimestampPaise)} missing event dates
              </p>
            </div>

            <div className="bg-[#0E150E] border border-[#222E22] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Unplaceable Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#B1B9AF]">
                {formatCount(inflow.eventDateConfidence.unplaceableTimestampCount)}
              </p>
              <p className="text-[11px] text-[#929B90]">
                {formatPaiseToINR(inflow.eventDateConfidence.unplaceableTimestampPaise)} excluded from periods
              </p>
            </div>
          </div>
        )}

        {/* Structured Data Quality Warnings List */}
        {dataQualityWarnings.length > 0 && (
          <div className="bg-[#0A0F0A] border border-[#263323] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E281E]">
              <span className="font-bold text-xs text-[#F5F7F2] uppercase tracking-wider">
                Active Data Quality Warnings ({dataQualityWarnings.length})
              </span>
              <span className="text-[10px] text-[#FFB547] font-semibold">
                Transparent audit log
              </span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {dataQualityWarnings.map((w, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#0E150E] border border-[#202B20] text-xs flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-[#FFB547] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#FFB547] text-[11px]">{w.code}</span>
                      {w.orderId && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#162016] text-[#A7D129]">
                          Order: {w.orderId}
                        </span>
                      )}
                    </div>
                    <p className="text-[#B1B9AF] text-[11px] leading-relaxed">{w.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* F. ACTION ITEMS & DISCREPANCY AUDIT SUMMARY                   */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#929B90] flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-[#A7D129]" /> Action-Required Audit Summary
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#929B90]">
              Total Records: <strong className="text-[#F5F7F2]">{formatCount(actionRequired.totalActionRecordsCount)}</strong>
            </span>
            <span className="text-[#263323]">•</span>
            <span className="text-[#929B90]">
              Unique Cases: <strong className="text-[#A7D129]">{formatCount(actionRequired.uniqueActionCasesCount)}</strong>
            </span>
          </div>
        </div>

        {/* Methodology Note */}
        {actionRequired.deduplicationMethodology && (
          <p className="text-[11px] text-[#7A8578] italic">
            Note: {actionRequired.deduplicationMethodology} Categories may overlap when an order involves multiple operational workflows.
          </p>
        )}

        {/* Action Category Cards */}
        {actionRequired.actionCategories && actionRequired.actionCategories.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {actionRequired.actionCategories.map((cat) => (
              <div
                key={cat.key}
                className="bg-[#0E150E] border border-[#222E22] rounded-xl p-4 flex items-center justify-between hover:border-[#A7D129]/30 transition-all"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#F5F7F2]">{cat.label}</p>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${getSeverityBadgeClass(
                      cat.severity
                    )}`}
                  >
                    {cat.severity} PRIORITY
                  </span>
                </div>
                <p className="font-display font-black text-xl text-[#F5F7F2]">
                  {formatCount(cat.count)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* G. AUDIT FOOTER & READ-ONLY ATTESTATION                       */}
      {/* ------------------------------------------------------------- */}
      <footer className="pt-6 border-t border-[#1E281E] text-xs text-[#7A8578] flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>
          Master Admin Financial Operations Aggregator • EatLays Minute Man Milestone 7
        </p>
        <p className="text-[11px]">
          Snapshot Timestamp: {formatFinancialDate(data?.timestamp, true)}
        </p>
      </footer>
    </div>
  );
}
