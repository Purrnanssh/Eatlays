/**
 * EatLays Minute Man - Financial Operations Formatting Utilities
 * 
 * Strict deterministic formatting helpers for financial amounts, counts, and dates.
 * Preserves negative balances exactly as returned.
 * Never silences or clamps missing or invalid values to zero.
 * Avoids floating-point arithmetic errors by calculating directly from integer paise.
 */

/**
 * Formats integer paise into a human-readable INR currency string.
 * Preserves negative balances (e.g. -5000 paise -> "-₹50.00").
 * Returns fallback (default "—") for null, undefined, non-number, or NaN values.
 * Never applies Math.max(0, ...) or artificial flooring.
 *
 * @param {number|null|undefined} paise - Monetary amount in integer paise
 * @param {string} fallback - Fallback string when value is null/undefined/invalid
 * @returns {string} Formatted currency string (e.g. "₹1,250.00", "-₹50.00", "—")
 */
export function formatPaiseToINR(paise, fallback = '—') {
  if (
    paise === null ||
    paise === undefined ||
    typeof paise !== 'number' ||
    isNaN(paise) ||
    !Number.isFinite(paise) ||
    !Number.isInteger(paise) ||
    !Number.isSafeInteger(paise)
  ) {
    return fallback;
  }

  const isNegative = paise < 0;
  const absPaise = Math.abs(paise);
  const rupees = Math.floor(absPaise / 100);
  const remainderPaise = absPaise % 100;
  const formattedPaise = remainderPaise.toString().padStart(2, '0');
  const rupeesStr = rupees.toLocaleString('en-IN');

  return `${isNegative ? '-' : ''}₹${rupeesStr}.${formattedPaise}`;
}

/**
 * Formats a record count or quantity using Indian numerical format.
 * Returns fallback (default "—") for null, undefined, or NaN values.
 *
 * @param {number|null|undefined} count - Record count
 * @param {string} fallback - Fallback string when value is null/undefined/invalid
 * @returns {string} Formatted count string (e.g. "1,250", "0", "—")
 */
export function formatCount(count, fallback = '—') {
  if (count === null || count === undefined || typeof count !== 'number' || isNaN(count)) {
    return fallback;
  }
  return count.toLocaleString('en-IN');
}

/**
 * Formats an ISO 8601 date string to localized date/time representation.
 * Returns fallback for invalid or null dates.
 *
 * @param {string|null|undefined} isoString - ISO date string
 * @param {boolean} includeTime - Whether to include time
 * @param {string} fallback - Fallback string
 * @returns {string} Formatted date string
 */
export function formatFinancialDate(isoString, includeTime = true, fallback = '—') {
  if (!isoString) return fallback;
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return fallback;

  const dateOptions = { day: '2-digit', month: 'short', year: 'numeric' };
  if (!includeTime) {
    return d.toLocaleDateString('en-IN', dateOptions);
  }

  return d.toLocaleString('en-IN', {
    ...dateOptions,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Standard accounting date formatter alias.
 */
export function formatAccountingDate(isoString, includeTime = true, fallback = '—') {
  return formatFinancialDate(isoString, includeTime, fallback);
}

/**
 * Returns Tailwind CSS class mappings for net inflow calculation status.
 *
 * @param {string} status - Inflow calculation status
 * @returns {{ badgeClass: string, label: string, borderClass: string }} Styling and label
 */
export function getInflowStatusMeta(status) {
  switch (status) {
    case 'VERIFIED':
      return {
        badgeClass: 'bg-[#152415] text-[#8FFF00] border-[#8FFF00]/40',
        borderClass: 'border-[#8FFF00]/30',
        label: 'Verified Inflow',
      };
    case 'PARTIAL':
      return {
        badgeClass: 'bg-[#262115] text-[#FFB547] border-[#FFB547]/40',
        borderClass: 'border-[#FFB547]/30',
        label: 'Partial (Fallback Timestamps)',
      };
    case 'PARTIAL_DATA_WARNING':
      return {
        badgeClass: 'bg-[#262115] text-[#FFB547] border-[#FFB547]/40',
        borderClass: 'border-[#FFB547]/30',
        label: 'Partial Data Warning',
      };
    case 'REQUIRES_REVIEW':
      return {
        badgeClass: 'bg-[#2E1818] text-[#FF7A7A] border-[#FF7A7A]/40',
        borderClass: 'border-[#FF7A7A]/30',
        label: 'Requires Administrative Review',
      };
    case 'DEFICIT_DISCREPANCY':
      return {
        badgeClass: 'bg-[#3A1010] text-[#FF5555] border-[#FF5555]/60 animate-pulse',
        borderClass: 'border-[#FF5555]/50',
        label: 'Deficit Discrepancy Detected',
      };
    default:
      return {
        badgeClass: 'bg-[#1E261E] text-[#B1B9AF] border-[#263323]',
        borderClass: 'border-[#263323]',
        label: status || 'Unknown Status',
      };
  }
}

/**
 * Returns Tailwind CSS class mappings for action category severity.
 *
 * @param {string} severity - Severity level ('HIGH', 'MEDIUM', 'LOW')
 * @returns {string} Badge styling class
 */
export function getSeverityBadgeClass(severity) {
  switch (severity) {
    case 'HIGH':
      return 'bg-[#3A1010] text-[#FF5555] border border-[#FF5555]/50';
    case 'MEDIUM':
      return 'bg-[#262115] text-[#FFB547] border border-[#FFB547]/40';
    case 'LOW':
      return 'bg-[#152415] text-[#8FFF00] border border-[#8FFF00]/40';
    default:
      return 'bg-[#1E261E] text-[#B1B9AF] border border-[#263323]';
  }
}
