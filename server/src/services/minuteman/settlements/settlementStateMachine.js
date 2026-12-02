/**
 * Settlement State Machine for Minute Man Partner Settlements
 * Defines canonical forward transitions, terminal states, and transition guards.
 */

const VALID_TRANSITIONS = {
  DRAFT: ['PENDING_REVIEW', 'CANCELLED'],
  PENDING_REVIEW: ['APPROVED', 'REJECTED', 'CANCELLED', 'REQUIRES_REVIEW'],
  REQUIRES_REVIEW: ['PENDING_REVIEW', 'REJECTED', 'CANCELLED'],
  APPROVED: ['PAID', 'REJECTED', 'CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
  PAID: [], // Strictly terminal: PAID batches cannot be reopened or edited!
};

class SettlementStateMachine {
  /**
   * Check if transition from currentStatus to nextStatus is allowed
   */
  static canTransition(currentStatus, nextStatus) {
    if (!currentStatus || !nextStatus) return false;
    if (currentStatus === nextStatus) return true; // Idempotent check
    const allowed = VALID_TRANSITIONS[currentStatus];
    return Array.isArray(allowed) && allowed.includes(nextStatus);
  }

  /**
   * Assert transition or throw descriptive 400 error
   */
  static assertValidTransition(currentStatus, nextStatus) {
    if (currentStatus === nextStatus) return; // Idempotent
    if (currentStatus === 'PAID') {
      const err = new Error(
        `Invalid settlement batch transition: batch is already PAID and strictly immutable. Paid batches cannot be edited or reopened.`
      );
      err.statusCode = 400;
      throw err;
    }
    if (!this.canTransition(currentStatus, nextStatus)) {
      const err = new Error(
        `Invalid settlement batch transition: cannot move from '${currentStatus}' to '${nextStatus}'.`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  static isTerminal(status) {
    return ['PAID', 'CANCELLED', 'REJECTED'].includes(status);
  }

  static isPaid(status) {
    return status === 'PAID';
  }
}

module.exports = SettlementStateMachine;
