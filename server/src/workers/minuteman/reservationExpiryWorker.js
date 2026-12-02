const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const inventoryService = require('../../services/minuteman/inventoryService');
const allocationEngine = require('../../services/minuteman/allocationEngine');

class ReservationExpiryWorker {
  constructor() {
    this.intervalId = null;
    this.isProcessing = false;
    this.isRunning = false;
    this.config = {
      intervalSeconds: 30, // Poll interval
      defaultExpiryMinutes: 15, // Timeout before active reservation expires
    };
  }

  /**
   * Start recurring worker with initial recovery scan
   */
  async start(options = {}) {
    if (this.isRunning) {
      console.log('[ReservationExpiryWorker] Worker is already running.');
      return;
    }

    if (options.intervalSeconds) this.config.intervalSeconds = Number(options.intervalSeconds);
    if (options.defaultExpiryMinutes) this.config.defaultExpiryMinutes = Number(options.defaultExpiryMinutes);

    this.isRunning = true;
    console.log(`[ReservationExpiryWorker] Starting background worker (interval: ${this.config.intervalSeconds}s, default timeout: ${this.config.defaultExpiryMinutes}m)...`);

    // 1. Initial recovery scan after server restart
    try {
      await this.runCleanupCycle();
      await inventoryService.recoverFailedCompensations();
      await allocationEngine.recoverPendingAssignments();
    } catch (startupErr) {
      console.error('[ReservationExpiryWorker] Startup recovery scan error:', startupErr.message);
    }

    // 2. Schedule recurring interval
    this.intervalId = setInterval(async () => {
      await this.runCleanupCycle();
    }, this.config.intervalSeconds * 1000);
  }

  /**
   * Graceful shutdown of worker
   */
  async stop() {
    if (!this.isRunning) return;

    console.log('[ReservationExpiryWorker] Stopping background worker...');
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Wait if a cycle is currently processing
    let waitCount = 0;
    while (this.isProcessing && waitCount < 10) {
      await new Promise((r) => setTimeout(r, 200));
      waitCount++;
    }

    this.isRunning = false;
    console.log('[ReservationExpiryWorker] Worker stopped gracefully.');
  }

  /**
   * Run a single atomic cleanup cycle
   * Guarantees:
   * - No overlapping runs
   * - Atomic order-state transition BEFORE releasing inventory
   * - Protection against racing with fulfillment
   * - Complete audit trail
   */
  async runCleanupCycle() {
    if (this.isProcessing) {
      return { skipped: true, reason: 'Previous cleanup cycle still in progress' };
    }

    this.isProcessing = true;
    const stats = { scanned: 0, expired: 0, failed: 0, racingSkipped: 0 };

    try {
      const setting = await MinuteManSetting.findOne().catch(() => null);
      const expiryMinutes = setting?.reservationExpiryMinutes || this.config.defaultExpiryMinutes;
      const now = new Date();
      const fallbackThreshold = new Date(now.getTime() - expiryMinutes * 60 * 1000);

      // Find orders that appear eligible for expiry:
      // - reservationStatus is ACTIVE
      // - orderStatus is PLACED (not yet accepted or fulfilled)
      // - reservationExpiresAt <= now, OR createdAt <= fallbackThreshold
      const candidates = await MinuteManOrder.find({
        reservationStatus: 'ACTIVE',
        orderStatus: 'PLACED',
        $or: [
          { reservationExpiresAt: { $lte: now } },
          { reservationExpiresAt: null, createdAt: { $lte: fallbackThreshold } },
        ],
      }).limit(50);

      stats.scanned = candidates.length;

      for (const candidate of candidates) {
        try {
          // CRITICAL: Atomic order-state transition BEFORE releasing inventory
          // If fulfillment (partner acceptance / delivery) happened concurrently,
          // orderStatus will no longer be 'PLACED' or reservationStatus will no longer be 'ACTIVE'.
          const claimedOrder = await MinuteManOrder.findOneAndUpdate(
            {
              _id: candidate._id,
              reservationStatus: 'ACTIVE',
              orderStatus: 'PLACED',
            },
            {
              $set: {
                reservationStatus: 'EXPIRED',
                orderStatus: 'CANCELLED',
                cancellationReason: 'Reservation expired (payment/checkout timeout)',
              },
            },
            { returnDocument: 'after' }
          );

          if (!claimedOrder) {
            // Concurrent fulfillment won the race! Do NOT release inventory.
            stats.racingSkipped++;
            continue;
          }

          // Order successfully claimed and transitioned to EXPIRED/CANCELLED.
          // Now safely release the reserved inventory back to available stock.
          await inventoryService.releaseReservation(
            claimedOrder.inventoryLocationId,
            claimedOrder.items,
            claimedOrder._id,
            null,
            'Reservation expired due to checkout/payment timeout',
            { isExpiry: true }
          );

          stats.expired++;
        } catch (itemErr) {
          stats.failed++;
          console.error(`[ReservationExpiryWorker] Error expiring order ${candidate.orderNumber}:`, itemErr.message);
        }
      }

      // Recover any pending assignment waves that timed out
      await allocationEngine.recoverPendingAssignments();

      return stats;
    } catch (cycleErr) {
      console.error('[ReservationExpiryWorker] Cycle error:', cycleErr.message);
      return { error: cycleErr.message };
    } finally {
      this.isProcessing = false;
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      isProcessing: this.isProcessing,
      config: this.config,
    };
  }
}

const reservationExpiryWorker = new ReservationExpiryWorker();
module.exports = reservationExpiryWorker;
