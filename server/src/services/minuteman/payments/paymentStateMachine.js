/**
 * EatLays Minute Man - Canonical Payment State Machine
 * Defines valid financial states and controls immutable/terminal forward transitions.
 */

const PAYMENT_STATES = {
  INITIATED: 'INITIATED',
  PENDING: 'PENDING',
  AUTHORIZED: 'AUTHORIZED',
  CAPTURED: 'CAPTURED',
  PAID: 'PAID',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  PARTIALLY_REFUNDED: 'PARTIALLY_REFUNDED',
  REFUNDED: 'REFUNDED',
  VERIFIED: 'VERIFIED', // Legacy backward-compatibility alias for PAID
};

// Valid forward transitions dictionary
const ALLOWED_TRANSITIONS = {
  INITIATED: ['PENDING', 'AUTHORIZED', 'CAPTURED', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PENDING: ['AUTHORIZED', 'CAPTURED', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  AUTHORIZED: ['CAPTURED', 'PAID', 'FAILED', 'EXPIRED'],
  CAPTURED: ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  PAID: ['PARTIALLY_REFUNDED', 'REFUNDED'],
  VERIFIED: ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'], // Legacy transition
  PARTIALLY_REFUNDED: ['REFUNDED'],
  // Terminal states (no forward transitions allowed)
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
  REFUNDED: [],
};

class PaymentStateMachine {
  /**
   * Check if a state transition is valid
   * @param {string} currentStatus - Existing payment status
   * @param {string} targetStatus - Intended destination status
   * @returns {boolean}
   */
  static canTransition(currentStatus, targetStatus) {
    if (!currentStatus || !targetStatus) return false;
    if (currentStatus === targetStatus) return true; // Idempotent same-state check

    const allowed = ALLOWED_TRANSITIONS[currentStatus];
    if (!allowed) return false;

    return allowed.includes(targetStatus);
  }

  /**
   * Enforce valid transition or throw descriptive conflict error
   * @param {string} currentStatus
   * @param {string} targetStatus
   */
  static assertValidTransition(currentStatus, targetStatus) {
    if (currentStatus === targetStatus) {
      return true;
    }

    if (!this.canTransition(currentStatus, targetStatus)) {
      const err = new Error(
        `Invalid payment state transition: Cannot transition payment from '${currentStatus}' to '${targetStatus}'`
      );
      err.statusCode = 409;
      throw err;
    }

    return true;
  }

  /**
   * Check if a status is terminal / immutable
   * @param {string} status
   * @returns {boolean}
   */
  static isTerminal(status) {
    return ['FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'].includes(status);
  }
}

module.exports = {
  PAYMENT_STATES,
  ALLOWED_TRANSITIONS,
  PaymentStateMachine,
};
