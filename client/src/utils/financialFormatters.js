/**
 * EatLays Minute Man - Financial Operations Formatting Utilities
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

export function formatCount(count, fallback = '—') {
  if (count === null || count === undefined || typeof count !== 'number' || isNaN(count)) {
    return fallback;
  }
  return count.toLocaleString('en-IN');
}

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

export function formatAccountingDate(isoString, includeTime = true, fallback = '—') {
  return formatFinancialDate(isoString, includeTime, fallback);
}

export function getInflowStatusMeta(status) {
  switch (status) {
    case 'VERIFIED':
      return {
        badgeClass: 'bg-[#F7F7F7] text-[#222222] border-[#EBEBEB]',
        borderClass: 'border-[#EBEBEB]',
        label: 'Verified Inflow',
      };
    case 'PARTIAL':
      return {
        badgeClass: 'bg-[#F7F7F7] text-[#6A6A6A] border-[#DDDDDD]',
        borderClass: 'border-[#DDDDDD]',
        label: 'Partial (Fallback Timestamps)',
      };
    case 'PARTIAL_DATA_WARNING':
      return {
        badgeClass: 'bg-[#FFF1F2] text-[#E23744] border-[#FFE1E4]',
        borderClass: 'border-[#FFE1E4]',
        label: 'Partial Data Warning',
      };
    case 'REQUIRES_REVIEW':
      return {
        badgeClass: 'bg-[#FFF1F2] text-[#E23744] border-[#FFE1E4]',
        borderClass: 'border-[#FFE1E4]',
        label: 'Requires Administrative Review',
      };
    case 'DEFICIT_DISCREPANCY':
      return {
        badgeClass: 'bg-[#E23744] text-[#FFFFFF] border-[#E23744]',
        borderClass: 'border-[#E23744]',
        label: 'Deficit Discrepancy Detected',
      };
    default:
      return {
        badgeClass: 'bg-[#F7F7F7] text-[#6A6A6A] border-[#EBEBEB]',
        borderClass: 'border-[#EBEBEB]',
        label: status || 'Unknown Status',
      };
  }
}

export function getSeverityBadgeClass(severity) {
  switch (severity) {
    case 'HIGH':
      return 'bg-[#E23744] text-[#FFFFFF] border border-[#E23744]';
    case 'MEDIUM':
      return 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]';
    case 'LOW':
      return 'bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB]';
    default:
      return 'bg-[#F7F7F7] text-[#6A6A6A] border border-[#EBEBEB]';
  }
}
