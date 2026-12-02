/**
 * Settlement Period Helper
 * Calculates weekly settlement window boundaries respecting configured timezone.
 * Handles ISO week calculations, period boundary validations, and format conversions.
 */

class SettlementPeriodHelper {
  /**
   * Get timezone offset in minutes for a named timezone
   * Default: Asia/Kolkata (+05:30 = 330 minutes)
   */
  static getTimezoneOffsetMinutes(timezone = 'Asia/Kolkata') {
    if (timezone === 'Asia/Kolkata' || timezone === 'IST') return 330;
    if (timezone === 'UTC' || timezone === 'GMT') return 0;
    try {
      // Compute offset using Intl
      const date = new Date();
      const invDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
      const diff = date.getTime() - invDate.getTime();
      return -Math.round(diff / 60000);
    } catch (e) {
      return 330; // fallback to Asia/Kolkata
    }
  }

  /**
   * Calculate previous completed weekly settlement period window
   *
   * @param {Object} options
   * @param {Date} [options.referenceDate=new Date()]
   * @param {Object} options.config
   * @param {string} [options.config.timezone='Asia/Kolkata']
   * @param {number} [options.config.periodStartDay=1] 0=Sun, 1=Mon, ..., 6=Sat
   * @param {string} [options.config.periodStartTime='00:00:00']
   * @param {number} [options.config.periodEndDay=0] 0=Sun, 1=Mon, ..., 6=Sat
   * @param {string} [options.config.periodEndTime='23:59:59']
   * @returns {{ periodStart: Date, periodEnd: Date, periodIdentifier: string }}
   */
  static getWeeklyPeriodWindow({ referenceDate = new Date(), config = {} } = {}) {
    const tz = config.timezone || 'Asia/Kolkata';
    const offsetMin = this.getTimezoneOffsetMinutes(tz);

    const startDay = config.periodStartDay !== undefined ? Number(config.periodStartDay) : 1;
    const endDay = config.periodEndDay !== undefined ? Number(config.periodEndDay) : 0;
    const startTimeStr = config.periodStartTime || '00:00:00';
    const endTimeStr = config.periodEndTime || '23:59:59';

    // Parse time components
    const [startH, startM, startS] = startTimeStr.split(':').map(Number);
    const [endH, endM, endS] = endTimeStr.split(':').map(Number);

    // Convert referenceDate into target timezone local timestamp
    const refUtc = referenceDate instanceof Date ? referenceDate.getTime() : new Date(referenceDate).getTime();
    const tzLocalTime = new Date(refUtc + offsetMin * 60000);

    const currentDay = tzLocalTime.getUTCDay(); // day of week in target timezone

    // Find the end of the last completed weekly cycle
    // If today is Monday (1) and startDay is Monday (1), the last cycle ended on Sunday (0)
    let daysSinceEnd = (currentDay - endDay + 7) % 7;
    if (daysSinceEnd === 0) {
      // If reference date is on end day, but before end time, cycle ended the previous week
      const currentH = tzLocalTime.getUTCHours();
      const currentM = tzLocalTime.getUTCMinutes();
      const currentS = tzLocalTime.getUTCSeconds();
      const pastEndTime = currentH > endH || (currentH === endH && (currentM > endM || (currentM === endM && currentS >= endS)));
      if (!pastEndTime) {
        daysSinceEnd = 7;
      }
    }

    // End date local components
    const localEnd = new Date(tzLocalTime);
    localEnd.setUTCDate(tzLocalTime.getUTCDate() - daysSinceEnd);
    localEnd.setUTCHours(endH, endM, endS, 999);

    // Start date is 6 days before end date (7 days total inclusive)
    const localStart = new Date(localEnd);
    localStart.setUTCDate(localEnd.getUTCDate() - 6);
    localStart.setUTCHours(startH, startM, startS, 0);

    // Convert local target tz dates back to UTC Date objects
    const periodStart = new Date(localStart.getTime() - offsetMin * 60000);
    const periodEnd = new Date(localEnd.getTime() - offsetMin * 60000);

    // Generate ISO week identifier (e.g. 2026-W47)
    const year = localStart.getUTCFullYear();
    const oneJan = new Date(Date.UTC(year, 0, 1));
    const numberOfDays = Math.floor((localStart - oneJan) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((numberOfDays + oneJan.getUTCDay() + 1) / 7);
    const periodIdentifier = `${year}-W${String(weekNumber).padStart(2, '0')}`;

    return {
      periodStart,
      periodEnd,
      periodIdentifier,
      timezone: tz,
    };
  }

  /**
   * Validate that period boundaries are strictly ordered and valid
   */
  static validatePeriodBoundaries(start, end) {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      const err = new Error('Invalid settlement period dates: must be valid ISO date strings or Date objects');
      err.statusCode = 400;
      throw err;
    }

    if (startDate >= endDate) {
      const err = new Error('Invalid settlement period: periodStart must be strictly earlier than periodEnd');
      err.statusCode = 400;
      throw err;
    }

    // Maximum period length 31 days to prevent accidental year-long batch queries
    const durationDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
    if (durationDays > 32) {
      const err = new Error('Settlement period exceeds maximum allowable window of 31 days');
      err.statusCode = 400;
      throw err;
    }

    return true;
  }
}

module.exports = SettlementPeriodHelper;
