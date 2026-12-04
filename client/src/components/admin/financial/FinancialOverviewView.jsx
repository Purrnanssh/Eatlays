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
        <div className="w-12 h-12 rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744] shadow-lg">
          <RotateCw className="w-6 h-6 animate-spin" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#222222]">Loading Financial Operations Overview</h2>
          <p className="text-xs text-[#6A6A6A] mt-1">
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
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744] shadow-lg">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#222222]">
            {isPermissionError
              ? 'Access Restricted: Master Admin Required'
              : isAuthError
              ? 'Authentication Session Required'
              : 'Unable to Load Financial Overview'}
          </h2>
          <p className="text-xs text-[#6A6A6A] mt-1.5 leading-relaxed">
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
            className="px-4 py-2 rounded-xl bg-[#FFF1F2] hover:bg-[#EFEFEF] border border-[#FFE1E4] text-[#E23744] text-xs font-bold flex items-center gap-2 transition-colors"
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#EBEBEB]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#222222] tracking-tight">
              Minute Man Financial Overview
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6A6A6A]">
            Authoritative financial operations snapshot across 6 financial models and customer order records.
          </p>
        </div>

        {/* Date Range & Manual Refresh */}
        <div className="flex flex-wrap items-center gap-3">
          {isPeriodFiltered ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] text-xs text-[#6A6A6A]">
              <Calendar className="w-3.5 h-3.5 text-[#E23744]" />
              <span>
                {formatFinancialDate(appliedRange?.start || filters.startDate, false)} —{' '}
                {formatFinancialDate(appliedRange?.end || filters.endDate, false)}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] text-xs text-[#6A6A6A]">
              <Calendar className="w-3.5 h-3.5 text-[#E23744]" />
              <span>All-Time Cumulative Period</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => loadOverview(true)}
            disabled={refreshing}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              refreshing
                ? 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4] opacity-70 cursor-not-allowed'
                : 'bg-[#FFF1F2] hover:bg-[#EFEFEF] text-[#E23744] border border-[#FFE1E4] shadow-sm'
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
        <div className="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-start gap-3 text-xs text-[#E23744]">
          <AlertCircle className="w-5 h-5 text-[#E23744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#222222] text-sm">Negative Net Inflow Discrepancy</p>
            <p>
              Calculated net collected inflow or a channel net balance is negative. Processed refunds exceed recorded gross intake for this period. Negative values are strictly preserved without artificial zero-clamping.
            </p>
          </div>
        </div>
      )}

      {inflow.netInflowCalculationStatus === 'REQUIRES_REVIEW' && (
        <div className="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-start gap-3 text-xs text-[#222222]">
          <AlertTriangle className="w-5 h-5 text-[#E23744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#222222] text-sm">Administrative Review Required</p>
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
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#E23744]" /> Key Financial Operations Metrics
          </h2>
          <span className="text-[11px] text-[#6A6A6A]">
            Values in INR • Negative balances preserved
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Application-Confirmed Collections */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Application-Confirmed Collections</span>
              <Wallet className="w-4 h-4 text-[#E23744]" />
            </div>
            <p className="font-display font-black text-2xl text-[#222222]">
              {formatPaiseToINR(inflow.confirmedOfflineCollectionsPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              {formatCount(collections.confirmedCount)} confirmed offline cash & UPI transactions
            </p>
          </div>

          {/* Card 2: Gateway-Captured Prepaid Payments */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Gateway-Captured Payments</span>
              <CreditCard className="w-4 h-4 text-[#E23744]" />
            </div>
            <p className="font-display font-black text-2xl text-[#222222]">
              {formatPaiseToINR(inflow.capturedPrepaidPaymentsPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              {formatCount(payments.capturedCount)} captured online payment transactions
            </p>
          </div>

          {/* Card 3: Total Processed Refunds */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Processed Refunds</span>
              <RotateCcw className="w-4 h-4 text-[#E23744]" />
            </div>
            <p className="font-display font-black text-2xl text-[#E23744]">
              {formatPaiseToINR(inflow.totalProcessedRefundsPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              {formatCount(refunds.processedCount)} total processed customer disbursements
            </p>
          </div>

          {/* Card 4: Net Collected Inflow */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Net Collected Inflow</span>
              <Scale className="w-4 h-4 text-[#E23744]" />
            </div>
            <p
              className={`font-display font-black text-2xl ${
                inflow.netCollectedInflowPaise < 0 ? 'text-[#E23744]' : 'text-[#E23744]'
              }`}
            >
              {formatPaiseToINR(inflow.netCollectedInflowPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              Gross intake minus processed refunds (Exact arithmetic identity)
            </p>
          </div>

          {/* Card 5: Estimated Deduplicated Customer Inflow (PRIMARY) */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Estimated Customer Inflow</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                Estimated
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#222222]">
              {formatPaiseToINR(inflow.estimatedDeduplicatedCustomerInflowPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              Conservative baseline intake excluding unresolved overlap discrepancy
            </p>
          </div>

          {/* Card 6: Estimated Deduplicated Net Inflow (PRIMARY) */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Estimated Net Inflow</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                Estimated
              </span>
            </div>
            <p
              className={`font-display font-black text-2xl ${
                inflow.estimatedDeduplicatedNetInflowPaise < 0 ? 'text-[#E23744]' : 'text-[#E23744]'
              }`}
            >
              {formatPaiseToINR(inflow.estimatedDeduplicatedNetInflowPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              Net cash position excluding unresolved cross-channel discrepancy
            </p>
          </div>

          {/* Card 7: Conflicting Overlap Estimate */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Conflicting Overlap Estimate</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                Estimated
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#E23744]">
              {formatPaiseToINR(inflow.conflictingOverlapPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
              {formatCount(inflow.channelOverlapOrderCount)} order(s) under duplicate-payment hypothesis
            </p>
          </div>

          {/* Card 8: Unresolved Refund Exposure */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-2 hover:border-[#FFE1E4] transition-all">
            <div className="flex items-center justify-between text-[#6A6A6A] text-xs">
              <span className="font-semibold text-[#6A6A6A]">Unresolved Refund Exposure</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                Audit Required
              </span>
            </div>
            <p className="font-display font-black text-2xl text-[#E23744]">
              {formatPaiseToINR(inflow.unresolvedRefundsPaise)}
            </p>
            <p className="text-[11px] text-[#6A6A6A] leading-tight">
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
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#E23744]" /> Source-Attributed Channel Breakdown
          </h2>
          <span className="text-[11px] text-[#6A6A6A]">
            Channel nets reflect source record attribution, not bank settlement proof
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Offline Post-Delivery Collections Channel */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#222222]">Offline Collections Channel</h3>
                  <p className="text-[10px] text-[#6A6A6A]">Student cash & delivery UPI</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                Application-Confirmed
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-[#6A6A6A]">Confirmed Collections Intake:</span>
                <span className="font-bold text-[#222222]">
                  {formatPaiseToINR(collections.totalConfirmedPaise)} ({formatCount(collections.confirmedCount)})
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#6A6A6A]">Attributed Offline Refunds:</span>
                <span className="font-bold text-[#E23744]">
                  - {formatPaiseToINR(summary.refunds?.sourceResolution?.resolvedOfflinePaise ?? summary.refunds?.byChannel?.OFFLINE?.amountPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-[#EBEBEB] text-sm">
                <span className="font-bold text-[#6A6A6A]">Source-Attributed Offline Net:</span>
                <span
                  className={`font-display font-black text-lg ${
                    inflow.netOfflineCollectionsPaise < 0 ? 'text-[#E23744]' : 'text-[#E23744]'
                  }`}
                >
                  {formatPaiseToINR(inflow.netOfflineCollectionsPaise)}
                </span>
              </div>

              {/* Collections Method Breakdown */}
              <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] space-y-2 mt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  By Collection Method
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#6A6A6A] block">Cash:</span>
                    <span className="font-semibold text-[#222222]">
                      {formatPaiseToINR(collections.byMethod?.CASH?.amountPaise)} ({formatCount(collections.byMethod?.CASH?.count)})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6A6A6A] block">UPI Direct:</span>
                    <span className="font-semibold text-[#222222]">
                      {formatPaiseToINR(collections.byMethod?.UPI_DIRECT?.amountPaise)} ({formatCount(collections.byMethod?.UPI_DIRECT?.count)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Outstanding Operational Items */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB]">
                  <span className="text-[#6A6A6A] block">Disputed Collections:</span>
                  <span className="font-bold text-[#E23744]">
                    {formatPaiseToINR(collections.totalDisputedPaise)} ({formatCount(collections.disputedCount)})
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB]">
                  <span className="text-[#6A6A6A] block">Awaiting Confirmation:</span>
                  <span className="font-bold text-[#222222]">
                    {formatPaiseToINR(collections.totalAwaitingPaise)} ({formatCount(collections.awaitingCount)})
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-[#8C8C8C] italic pt-1">
              Evidence Note: Application-confirmed collection records. Does not independently prove physical cash receipt, deposit, or bank settlement.
            </p>
          </div>

          {/* Prepaid Online Payment Gateway Channel */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#222222]">Prepaid Payment Channel</h3>
                  <p className="text-[10px] text-[#6A6A6A]">Gateway-captured checkout orders</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                Gateway-Captured
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-[#6A6A6A]">Captured Gross Payments:</span>
                <span className="font-bold text-[#222222]">
                  {formatPaiseToINR(payments.totalCapturedGrossPaise)} ({formatCount(payments.capturedCount)})
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#6A6A6A]">Attributed Prepaid Refunds:</span>
                <span className="font-bold text-[#E23744]">
                  - {formatPaiseToINR(summary.refunds?.sourceResolution?.resolvedPrepaidPaise ?? summary.refunds?.byChannel?.PREPAID?.amountPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-[#EBEBEB] text-sm">
                <span className="font-bold text-[#6A6A6A]">Source-Attributed Prepaid Net:</span>
                <span
                  className={`font-display font-black text-lg ${
                    inflow.netPrepaidInflowPaise < 0 ? 'text-[#E23744]' : 'text-[#E23744]'
                  }`}
                >
                  {formatPaiseToINR(inflow.netPrepaidInflowPaise)}
                </span>
              </div>

              {/* Overdue Orders / Refund Reservoirs */}
              <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] space-y-2 mt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  Prepaid Status Balances
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#6A6A6A] block">Refunded to Date:</span>
                    <span className="font-semibold text-[#222222]">
                      {formatPaiseToINR(payments.totalRefundedPaise)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6A6A6A] block">Refund Reserved:</span>
                    <span className="font-semibold text-[#222222]">
                      {formatPaiseToINR(payments.totalRefundReservedPaise)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Overdue Orders Alert */}
              <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EBEBEB] text-[11px] flex items-center justify-between">
                <span className="text-[#6A6A6A]">Overdue Unconfirmed Post-Delivery:</span>
                <span className="font-bold text-[#E23744]">
                  {formatPaiseToINR(payments.totalOverduePaise)} ({formatCount(payments.overdueOrdersCount)})
                </span>
              </div>
            </div>

            <p className="text-[10px] text-[#8C8C8C] italic pt-1">
              Evidence Note: Gateway-captured payment records. Does not independently prove merchant bank payout or gateway clearing settlement.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* D. REFUND & OVERLAP WARNINGS SECTION                         */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-[#E23744]" /> Discrepancies & Cross-Channel Overlap Audit
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Overlap Deduction Notice */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#222222]">Cross-Channel Overlap Deduction</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                Mathematical Estimate
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Overlapping Orders Count:</span>
                <span className="font-bold text-[#222222]">{formatCount(inflow.channelOverlapOrderCount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Conflicting Overlap Amount (min(C, P)):</span>
                <span className="font-bold text-[#E23744]">{formatPaiseToINR(inflow.conflictingOverlapPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Unresolved Amount Mismatches:</span>
                <span className="font-bold text-[#E23744]">
                  {formatCount(inflow.channelOverlapAmountMismatchCount)} orders ({formatPaiseToINR(inflow.unresolvedOverlapPaise)})
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#6A6A6A] bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] leading-relaxed">
              <strong>Audit Policy:</strong> `conflictingOverlapPaise` calculates min(C, P) as a mathematical estimate under the duplicate-payment hypothesis. Matching `orderId` establishes order association, not proof of duplicate customer funds.
            </p>
          </div>

          {/* Unresolved Refund Sources */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#222222]">Unresolved Refund Sources</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]">
                Exclusion Active
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Unresolved Refunds Count:</span>
                <span className="font-bold text-[#E23744]">{formatCount(inflow.unresolvedRefundsCount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Total Unresolved Amount:</span>
                <span className="font-bold text-[#E23744]">{formatPaiseToINR(inflow.unresolvedRefundsPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Channel Attribution Status:</span>
                <span className="font-bold text-[#E23744]">Strictly Excluded from Channels</span>
              </div>
            </div>
            <p className="text-[11px] text-[#6A6A6A] bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] leading-relaxed">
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
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#E23744]" /> Event-Date Confidence & Data Quality
          </h2>
          <span className="text-[11px] text-[#6A6A6A]">
            Confidence status across all financial timestamp records
          </span>
        </div>

        {/* Confidence Tier Cards */}
        {inflow.eventDateConfidence && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#222222]">
                {formatCount(inflow.eventDateConfidence.verifiedCount)}
              </p>
              <p className="text-[11px] text-[#6A6A6A]">
                {formatPaiseToINR(inflow.eventDateConfidence.verifiedPaise)} verified event timestamps
              </p>
            </div>

            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744] flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5" /> Fallback (createdAt)
              </span>
              <p className="font-display font-black text-xl text-[#E23744]">
                {formatCount(inflow.eventDateConfidence.fallbackCount)}
              </p>
              <p className="text-[11px] text-[#6A6A6A]">
                {formatPaiseToINR(inflow.eventDateConfidence.fallbackPaise)} relies on record creation
              </p>
            </div>

            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Missing Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#E23744]">
                {formatCount(inflow.eventDateConfidence.missingTimestampCount)}
              </p>
              <p className="text-[11px] text-[#6A6A6A]">
                {formatPaiseToINR(inflow.eventDateConfidence.missingTimestampPaise)} missing event dates
              </p>
            </div>

            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Unplaceable Timestamps
              </span>
              <p className="font-display font-black text-xl text-[#6A6A6A]">
                {formatCount(inflow.eventDateConfidence.unplaceableTimestampCount)}
              </p>
              <p className="text-[11px] text-[#6A6A6A]">
                {formatPaiseToINR(inflow.eventDateConfidence.unplaceableTimestampPaise)} excluded from periods
              </p>
            </div>
          </div>
        )}

        {/* Structured Data Quality Warnings List */}
        {dataQualityWarnings.length > 0 && (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#EBEBEB]">
              <span className="font-bold text-xs text-[#222222] uppercase tracking-wider">
                Active Data Quality Warnings ({dataQualityWarnings.length})
              </span>
              <span className="text-[10px] text-[#E23744] font-semibold">
                Transparent audit log
              </span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {dataQualityWarnings.map((w, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] text-xs flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#E23744] text-[11px]">{w.code}</span>
                      {w.orderId && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#F7F7F7] text-[#E23744]">
                          Order: {w.orderId}
                        </span>
                      )}
                    </div>
                    <p className="text-[#6A6A6A] text-[11px] leading-relaxed">{w.message}</p>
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
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-[#E23744]" /> Action-Required Audit Summary
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#6A6A6A]">
              Total Records: <strong className="text-[#222222]">{formatCount(actionRequired.totalActionRecordsCount)}</strong>
            </span>
            <span className="text-[#DDDDDD]">•</span>
            <span className="text-[#6A6A6A]">
              Unique Cases: <strong className="text-[#E23744]">{formatCount(actionRequired.uniqueActionCasesCount)}</strong>
            </span>
          </div>
        </div>

        {/* Methodology Note */}
        {actionRequired.deduplicationMethodology && (
          <p className="text-[11px] text-[#8C8C8C] italic">
            Note: {actionRequired.deduplicationMethodology} Categories may overlap when an order involves multiple operational workflows.
          </p>
        )}

        {/* Action Category Cards */}
        {actionRequired.actionCategories && actionRequired.actionCategories.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {actionRequired.actionCategories.map((cat) => (
              <div
                key={cat.key}
                className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 flex items-center justify-between hover:border-[#FFE1E4] transition-all"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#222222]">{cat.label}</p>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${getSeverityBadgeClass(
                      cat.severity
                    )}`}
                  >
                    {cat.severity} PRIORITY
                  </span>
                </div>
                <p className="font-display font-black text-xl text-[#222222]">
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
      <footer className="pt-6 border-t border-[#EBEBEB] text-xs text-[#8C8C8C] flex flex-col sm:flex-row items-center justify-between gap-3">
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
