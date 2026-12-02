const mongoose = require('mongoose');
const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('../../models/minuteman/MinuteManInventoryTransaction');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const MinuteManFailedCompensation = require('../../models/minuteman/MinuteManFailedCompensation');

/**
 * Detect explicit topology error where transactions are genuinely unsupported
 * (e.g. standalone local mongod without replica set).
 */
const isExplicitUnsupportedTransactionError = (err) => {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 20 ||
    err.codeName === 'IllegalOperation' ||
    msg.includes('transaction numbers are only allowed on a replica set member or mongos') ||
    msg.includes('standalone not supported for transactions') ||
    msg.includes('cannot run transaction on a standalone')
  );
};

/**
 * Execute work inside a MongoDB Session Transaction if replica set is active.
 * Only falls back if transactions are genuinely unsupported by the cluster topology.
 * Genuine errors (write conflicts, validation, aborts) are strictly rethrown.
 */
const withTransaction = async (workFn) => {
  if (!mongoose.connection || mongoose.connection.readyState !== 1) {
    return await workFn(null);
  }

  let session = null;
  try {
    session = await mongoose.startSession();
  } catch (err) {
    if (isExplicitUnsupportedTransactionError(err)) {
      return await workFn(null);
    }
    throw err;
  }

  try {
    let result;
    if (session && typeof session.withTransaction === 'function') {
      await session.withTransaction(async () => {
        result = await workFn(session);
      });
      return result;
    } else {
      return await workFn(null);
    }
  } catch (err) {
    // Only fall back to non-transactional execution if cluster topology explicitly forbids transactions
    if (isExplicitUnsupportedTransactionError(err)) {
      return await workFn(null);
    }
    // Genuine transaction failures (write conflicts, validation, user aborts) MUST be rethrown!
    throw err;
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }
};

/**
 * Synchronize inventory stockStatus
 */
const syncInventoryStatus = async (invDoc, session = null) => {
  if (!invDoc) return;
  const current = invDoc.currentStock || 0;
  const reserved = invDoc.reservedStock || 0;
  const threshold = invDoc.lowStockThreshold !== undefined ? invDoc.lowStockThreshold : 5;
  const computed = MinuteManInventory.computeStockStatus(current, reserved, threshold);

  if (invDoc.stockStatus !== computed) {
    const opts = session ? { session } : {};
    await MinuteManInventory.updateOne({ _id: invDoc._id }, { $set: { stockStatus: computed } }, opts);
    invDoc.stockStatus = computed;
  }
};

/**
 * Atomic Aggregation Pipeline Builder:
 * Updates numerical counters AND recomputes stockStatus in the EXACT SAME ATOMIC WRITE.
 */
const buildAtomicPipeline = (counterUpdates) => {
  const stockSet = {};
  for (const [k, v] of Object.entries(counterUpdates)) {
    if (typeof v === 'object' && v.$set !== undefined) {
      stockSet[k] = v.$set;
    } else {
      stockSet[k] = { $add: [`$${k}`, v] };
    }
  }

  return [
    { $set: stockSet },
    {
      $set: {
        stockStatus: {
          $cond: {
            if: { $lte: [{ $subtract: ['$currentStock', '$reservedStock'] }, 0] },
            then: 'OUT_OF_STOCK',
            else: {
              $cond: {
                if: {
                  $lte: [
                    { $subtract: ['$currentStock', '$reservedStock'] },
                    { $ifNull: ['$lowStockThreshold', 5] },
                  ],
                },
                then: 'LOW_STOCK',
                else: 'IN_STOCK',
              },
            },
          },
        },
      },
    },
  ];
};

/**
 * Atomic stock update with pipeline, with safe fallback for in-memory mocks
 */
const atomicUpdateInventory = async (filter, pipeline, fallbackSimple, options = {}) => {
  const mOptions = { returnDocument: 'after', updatePipeline: true, ...options };
  try {
    const updated = await MinuteManInventory.findOneAndUpdate(filter, pipeline, mOptions);
    if (updated) {
      const current = updated.currentStock || 0;
      const reserved = updated.reservedStock || 0;
      const threshold = updated.lowStockThreshold !== undefined ? updated.lowStockThreshold : 5;
      updated.stockStatus = MinuteManInventory.computeStockStatus(current, reserved, threshold);
    }
    return updated;
  } catch (err) {
    // If mock runner does not support pipeline arrays in findOneAndUpdate
    if (fallbackSimple) {
      const updated = await MinuteManInventory.findOneAndUpdate(filter, fallbackSimple, mOptions);
      if (updated) {
        await syncInventoryStatus(updated, options.session);
      }
      return updated;
    }
    throw err;
  }
};

/**
 * Atomic Pre-Claim Idempotency Check
 */
const claimIdempotency = async (key, expectedType, session = null) => {
  if (!key) return { isClaimed: false, transaction: null };

  const opts = session ? { session } : {};
  const existing = await MinuteManInventoryTransaction.findOne({ idempotencyKey: key }, null, opts);
  if (existing) {
    if (existing.type !== expectedType) {
      throw new Error(`Conflict: Idempotency key "${key}" was already claimed for a different operation (${existing.type})`);
    }
    return { isClaimed: true, transaction: existing };
  }

  return { isClaimed: false, transaction: null };
};

/**
 * Poll for committed transaction when another concurrent transaction is completing
 */
const findCommittedTransaction = async (idempotencyKey, maxRetries = 10, delayMs = 60) => {
  for (let i = 0; i < maxRetries; i++) {
    const tx = await MinuteManInventoryTransaction.findOne({ idempotencyKey });
    if (tx) return tx;
    if (i < maxRetries - 1) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return null;
};

/**
 * 1. Stock-In / Purchase Arrival
 * Atomically increments currentStock, calculates stockStatus atomically, and records a PURCHASE transaction.
 */
const addStock = async (locationId, productId, quantity, userId, reason = 'Supplier stock arrival', metadata = {}, options = {}) => {
  const qty = Number(quantity);
  if (!qty || qty <= 0) {
    throw new Error('Quantity to add must be greater than zero');
  }

  const idempotencyKey = options.idempotencyKey || metadata.idempotencyKey;
  const referenceId = options.referenceId || metadata.referenceId || metadata.invoiceNumber;

  // Check idempotency pre-claim
  const claim = await claimIdempotency(idempotencyKey, 'PURCHASE');
  if (claim.isClaimed) {
    return await MinuteManInventory.findOne({ locationId, productId });
  }

  // Idempotency check 2: by referenceId if provided for stock-in
  if (referenceId) {
    const existingRefTx = await MinuteManInventoryTransaction.findOne({
      locationId,
      productId,
      referenceId,
      type: 'PURCHASE',
    });
    if (existingRefTx) {
      return await MinuteManInventory.findOne({ locationId, productId });
    }
  }

  // Unit cost in paise
  let unitCostPaise = undefined;
  if (options.unitCostPaise !== undefined) {
    unitCostPaise = Number(options.unitCostPaise);
    if (!Number.isInteger(unitCostPaise) || unitCostPaise < 0) {
      throw new Error('unitCostPaise must be a non-negative integer in paise');
    }
  } else if (metadata.costPrice !== undefined) {
    unitCostPaise = Math.round(Number(metadata.costPrice) * 100);
  }

  let inventory;
  try {
    inventory = await withTransaction(async (session) => {
      const opts = session ? { session, returnDocument: 'after' } : { returnDocument: 'after' };

      // In-transaction idempotency check for retries
      if (idempotencyKey) {
        const existingTx = await MinuteManInventoryTransaction.findOne({ idempotencyKey }, null, session ? { session } : {});
        if (existingTx) {
          if (existingTx.type !== 'PURCHASE') {
            throw new Error(`Conflict: Idempotency key "${idempotencyKey}" was already used for a different operation (${existingTx.type})`);
          }
          return await MinuteManInventory.findOne({ locationId, productId }, null, session ? { session } : {});
        }
      }

      let inv = await MinuteManInventory.findOne({ locationId, productId }, null, session ? { session } : {});
      const balanceBefore = inv ? inv.currentStock : 0;
      const balanceAfter = balanceBefore + qty;

      // Claim idempotency key FIRST inside the transaction before mutating stock
      if (idempotencyKey) {
        const txDoc = {
          locationId,
          productId,
          type: 'PURCHASE',
          quantity: qty,
          balanceBefore,
          balanceAfter,
          reason: reason || 'Stock-in / purchase arrival',
          performedBy: userId,
          idempotencyKey,
          referenceId: referenceId || undefined,
          unitCostPaise,
          metadata,
        };
        await MinuteManInventoryTransaction.create([txDoc], session ? { session } : {});
      }

      if (!inv) {
        const created = await MinuteManInventory.create(
          [
            {
              locationId,
              productId,
              currentStock: qty,
              reservedStock: 0,
              lastRestockedAt: new Date(),
              stockStatus: MinuteManInventory.computeStockStatus(qty, 0, 5),
            },
          ],
          session ? { session } : {}
        );
        inv = created[0];
      } else {
        // Atomic pipeline update
        const pipeline = buildAtomicPipeline({ currentStock: qty, lastRestockedAt: { $set: new Date() } });
        const fallback = { $inc: { currentStock: qty }, $set: { lastRestockedAt: new Date() } };

        inv = await atomicUpdateInventory({ _id: inv._id }, pipeline, fallback, opts);
      }

      if (!idempotencyKey) {
        const txDoc = {
          locationId,
          productId,
          type: 'PURCHASE',
          quantity: qty,
          balanceBefore,
          balanceAfter: inv.currentStock,
          reason: reason || 'Stock-in / purchase arrival',
          performedBy: userId,
          referenceId: referenceId || undefined,
          unitCostPaise,
          metadata,
        };
        await MinuteManInventoryTransaction.create([txDoc], session ? { session } : {});
      }

      return inv;
    });
  } catch (err) {
    if (idempotencyKey) {
      const winner = await findCommittedTransaction(idempotencyKey);
      if (winner) {
        if (winner.type !== 'PURCHASE') {
          throw new Error(`Conflict: Idempotency key "${idempotencyKey}" was already used for a different operation (${winner.type})`);
        }
        return await MinuteManInventory.findOne({ locationId, productId });
      }
    }
    throw err;
  }

  return inventory;
};

/**
 * 2. Manual Stock Adjustment
 * Atomically adjusts currentStock to exact physical count and recalculates stockStatus.
 */
const adjustStock = async (locationId, productId, newCurrentStock, userId, reason = 'Manual audit correction', options = {}) => {
  const targetStock = Number(newCurrentStock);
  if (isNaN(targetStock) || targetStock < 0) {
    throw new Error('Stock count cannot be negative');
  }

  if (!reason || !reason.trim()) {
    throw new Error('A mandatory reason is required for manual stock adjustments');
  }

  const idempotencyKey = options.idempotencyKey;
  const claim = await claimIdempotency(idempotencyKey, 'ADJUSTMENT');
  if (claim.isClaimed) {
    return await MinuteManInventory.findOne({ locationId, productId });
  }

  let inventory;
  try {
    inventory = await withTransaction(async (session) => {
      const opts = session ? { session, returnDocument: 'after' } : { returnDocument: 'after' };

      // In-transaction idempotency check for retries
      if (idempotencyKey) {
        const existingTx = await MinuteManInventoryTransaction.findOne({ idempotencyKey }, null, session ? { session } : {});
        if (existingTx) {
          if (existingTx.type !== 'ADJUSTMENT') {
            throw new Error(`Conflict: Idempotency key "${idempotencyKey}" was already used for a different operation (${existingTx.type})`);
          }
          return await MinuteManInventory.findOne({ locationId, productId }, null, session ? { session } : {});
        }
      }

      let inv = await MinuteManInventory.findOne({ locationId, productId }, null, session ? { session } : {});
      const balanceBefore = inv ? inv.currentStock : 0;
      const reservedStock = inv ? inv.reservedStock : 0;

      if (targetStock < reservedStock) {
        throw new Error(`Cannot adjust current stock (${targetStock}) below currently reserved stock (${reservedStock})`);
      }

      const delta = targetStock - balanceBefore;

      // Claim idempotency key FIRST inside the transaction before mutating stock
      if (idempotencyKey) {
        const txDoc = {
          locationId,
          productId,
          type: 'ADJUSTMENT',
          quantity: Math.abs(delta),
          balanceBefore,
          balanceAfter: targetStock,
          reason: reason.trim(),
          performedBy: userId,
          idempotencyKey,
        };
        await MinuteManInventoryTransaction.create([txDoc], session ? { session } : {});
      }

      if (!inv) {
        const created = await MinuteManInventory.create(
          [
            {
              locationId,
              productId,
              currentStock: targetStock,
              reservedStock: 0,
              lastAuditedAt: new Date(),
              stockStatus: MinuteManInventory.computeStockStatus(targetStock, 0, 5),
            },
          ],
          session ? { session } : {}
        );
        inv = created[0];
      } else {
        const pipeline = buildAtomicPipeline({ currentStock: { $set: targetStock }, lastAuditedAt: { $set: new Date() } });
        const fallback = { $set: { currentStock: targetStock, lastAuditedAt: new Date() } };

        inv = await atomicUpdateInventory(
          { _id: inv._id, reservedStock: { $lte: targetStock } },
          pipeline,
          fallback,
          opts
        );
      }

      if (!idempotencyKey) {
        const txDoc = {
          locationId,
          productId,
          type: 'ADJUSTMENT',
          quantity: Math.abs(delta),
          balanceBefore,
          balanceAfter: targetStock,
          reason: reason.trim(),
          performedBy: userId,
        };
        await MinuteManInventoryTransaction.create([txDoc], session ? { session } : {});
      }

      return inv;
    });
  } catch (err) {
    if (idempotencyKey) {
      const winner = await findCommittedTransaction(idempotencyKey);
      if (winner) {
        if (winner.type !== 'ADJUSTMENT') {
          throw new Error(`Conflict: Idempotency key "${idempotencyKey}" was already used for a different operation (${winner.type})`);
        }
        return await MinuteManInventory.findOne({ locationId, productId });
      }
    }
    throw err;
  }

  return inventory;
};

/**
 * 3. Atomic Stock Reservation for Checkout
 * Uses atomic aggregation pipeline to hold reservedStock AND update stockStatus simultaneously.
 * Rolls back batch safely with failed compensation persistence.
 */
const reserveStock = async (locationId, items, orderId, userId, options = {}) => {
  const opts = (options && typeof options === 'object') ? options : {};
  if (!items || !items.length) {
    throw new Error('Items array is required for stock reservation');
  }

  const idempotencyKey = opts.idempotencyKey;
  if (idempotencyKey) {
    const claim = await claimIdempotency(idempotencyKey, 'RESERVATION');
    if (claim.isClaimed) {
      return { success: true, alreadyReserved: true, orderId, message: 'Reservation already exists for this idempotency key' };
    }
  }

  if (orderId) {
    const existingReservation = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      type: 'RESERVATION',
    });
    if (existingReservation) {
      return { success: true, alreadyReserved: true, orderId, message: 'Reservation already exists for this order' };
    }

    const orderDoc = await MinuteManOrder.findById(orderId);
    if (orderDoc && ['COMPLETED', 'DELIVERED', 'CANCELLED', 'EXPIRED'].includes(orderDoc.orderStatus)) {
      throw new Error(`Cannot reserve stock: Order is already ${orderDoc.orderStatus}`);
    }
  }

  const reservedItems = [];

  try {
    for (const item of items) {
      const { productId, quantity } = item;
      const qty = Number(quantity);

      if (!qty || qty <= 0) {
        throw new Error(`Invalid reservation quantity: ${qty}`);
      }

      const existing = await MinuteManInventory.findOne({ locationId, productId });
      const balanceBefore = existing ? Math.max(0, existing.currentStock - existing.reservedStock) : 0;

      // Atomic check and pipeline update
      const filter = {
        locationId,
        productId,
        $expr: {
          $gte: [{ $subtract: ['$currentStock', '$reservedStock'] }, qty],
        },
      };

      const pipeline = buildAtomicPipeline({ reservedStock: qty });
      const fallback = { $inc: { reservedStock: qty } };

      const updated = await atomicUpdateInventory(filter, pipeline, fallback, { returnDocument: 'after' });

      if (!updated) {
        const product = await MinuteManProduct.findById(productId);
        const pName = product ? product.name : productId;
        throw new Error(`Insufficient stock for item: ${pName}`);
      }

      reservedItems.push({ productId, quantity: qty });

      await MinuteManInventoryTransaction.create({
        locationId,
        productId,
        type: 'RESERVATION',
        quantity: qty,
        balanceBefore,
        balanceAfter: Math.max(0, updated.currentStock - updated.reservedStock),
        reason: options.reason || 'Order checkout reservation',
        referenceOrderId: orderId,
        performedBy: userId,
        idempotencyKey: idempotencyKey ? (items.length === 1 ? idempotencyKey : `${idempotencyKey}:${item.productId}`) : undefined,
      });
    }

    if (orderId) {
      const expiryMinutes = options.expiryMinutes || 15;
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

      await MinuteManOrder.findByIdAndUpdate(orderId, {
        $set: {
          reservationStatus: 'ACTIVE',
          reservationExpiresAt: expiresAt,
        },
      });
    }

    return { success: true, reservedItems };
  } catch (error) {
    // Compensating rollback for any items that were already reserved in this failed batch
    for (const rollbackItem of reservedItems) {
      try {
        await releaseReservation(
          locationId,
          [{ productId: rollbackItem.productId, quantity: rollbackItem.quantity }],
          orderId,
          userId,
          'Rollback due to checkout batch failure',
          { isRollback: true }
        );
      } catch (rollbackErr) {
        console.error('CRITICAL: Compensating rollback failed:', rollbackErr.message);
        try {
          await MinuteManFailedCompensation.create({
            operationType: 'RESERVATION_ROLLBACK',
            locationId,
            productId: rollbackItem.productId,
            quantity: rollbackItem.quantity,
            referenceOrderId: orderId,
            idempotencyKey,
            errorMessage: rollbackErr.message,
            errorStack: rollbackErr.stack,
            status: 'PENDING_RETRY',
          });
        } catch (saveErr) {
          console.error('Failed to persist failed compensation record:', saveErr.message);
        }
      }
    }
    throw error;
  }
};

/**
 * 4. Release Reserved Stock (Order Cancelled or Timed Out)
 * Atomically decrements reservedStock and recalculates stockStatus.
 */
const releaseReservation = async (locationId, items, orderId, userId, reason = 'Order cancelled', options = {}) => {
  const isExpiry = Boolean(options.isExpiry);
  const isRollback = Boolean(options.isRollback);
  const txType = isExpiry ? 'RESERVATION_EXPIRY' : isRollback ? 'RESERVATION_ROLLBACK' : 'RESERVATION_RELEASE';

  if (orderId) {
    const fulfilledTx = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      type: 'FULFILLMENT_DEDUCTION',
    });
    if (fulfilledTx) {
      throw new Error(`Cannot release reservation: Order ${orderId} has already been fulfilled`);
    }
  }

  for (const item of items) {
    const qty = Number(item.quantity);
    if (!qty || qty <= 0) continue;

    const existingRelease = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      productId: item.productId,
      type: { $in: ['RESERVATION_RELEASE', 'RESERVATION_EXPIRY', 'RESERVATION_ROLLBACK'] },
    });
    if (existingRelease) {
      continue;
    }

    const beforeInv = await MinuteManInventory.findOne({ locationId, productId: item.productId });
    const balanceBefore = beforeInv ? Math.max(0, beforeInv.currentStock - beforeInv.reservedStock) : 0;

    const filter = {
      locationId,
      productId: item.productId,
      reservedStock: { $gte: qty },
    };

    const pipeline = buildAtomicPipeline({ reservedStock: -qty });
    const fallback = { $inc: { reservedStock: -qty } };

    const updated = await atomicUpdateInventory(filter, pipeline, fallback, { returnDocument: 'after' });

    if (updated) {
      await MinuteManInventoryTransaction.create({
        locationId,
        productId: item.productId,
        type: txType,
        quantity: qty,
        balanceBefore,
        balanceAfter: Math.max(0, updated.currentStock - updated.reservedStock),
        reason: reason || (isExpiry ? 'Reservation expired (timeout)' : 'Order cancelled'),
        referenceOrderId: orderId,
        performedBy: userId,
      });
    }
  }

  if (orderId && !isRollback) {
    await MinuteManOrder.findByIdAndUpdate(orderId, {
      $set: {
        reservationStatus: isExpiry ? 'EXPIRED' : 'CANCELLED',
      },
    });
  }
};

/**
 * 5. Permanent Stock Deduction on Order Delivery Fulfilment
 * Converts reserved stock into permanently deducted currentStock and updates stockStatus.
 */
const deductStock = async (locationId, items, orderId, userId) => {
  if (orderId) {
    const releasedTx = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      type: { $in: ['RESERVATION_RELEASE', 'RESERVATION_EXPIRY'] },
    });
    if (releasedTx) {
      throw new Error(`Cannot deduct stock: Reservation for order ${orderId} was already released/expired`);
    }
  }

  for (const item of items) {
    const qty = Number(item.quantity);
    if (!qty || qty <= 0) continue;

    const existingDeduction = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      productId: item.productId,
      type: 'FULFILLMENT_DEDUCTION',
    });
    if (existingDeduction) {
      continue;
    }

    const beforeInv = await MinuteManInventory.findOne({ locationId, productId: item.productId });
    const balanceBefore = beforeInv ? beforeInv.currentStock : 0;

    const filter = {
      locationId,
      productId: item.productId,
      currentStock: { $gte: qty },
      reservedStock: { $gte: qty },
    };

    const pipeline = buildAtomicPipeline({ currentStock: -qty, reservedStock: -qty });
    const fallback = { $inc: { currentStock: -qty, reservedStock: -qty } };

    const updated = await atomicUpdateInventory(filter, pipeline, fallback, { returnDocument: 'after' });

    if (updated) {
      await MinuteManInventoryTransaction.create({
        locationId,
        productId: item.productId,
        type: 'FULFILLMENT_DEDUCTION',
        quantity: qty,
        balanceBefore,
        balanceAfter: updated.currentStock,
        reason: 'Order fulfilled and delivered',
        referenceOrderId: orderId,
        performedBy: userId,
      });
    }
  }

  if (orderId) {
    await MinuteManOrder.findByIdAndUpdate(orderId, {
      $set: {
        reservationStatus: 'FULFILLED',
      },
    });
  }
};

/**
 * 6. Restore Stock After Cancellation or Return of Fulfilled Order
 * Atomically increments currentStock and recalculates stockStatus.
 */
const restoreStock = async (locationId, items, orderId, userId, reason = 'Returned item restoration', options = {}) => {
  for (const item of items) {
    const qty = Number(item.quantity);
    if (!qty || qty <= 0) continue;

    const existingReturn = await MinuteManInventoryTransaction.findOne({
      referenceOrderId: orderId,
      productId: item.productId,
      type: 'RETURN',
    });
    if (existingReturn) {
      continue;
    }

    const beforeInv = await MinuteManInventory.findOne({ locationId, productId: item.productId });
    const balanceBefore = beforeInv ? beforeInv.currentStock : 0;

    const filter = {
      locationId,
      productId: item.productId,
    };

    const pipeline = buildAtomicPipeline({ currentStock: qty });
    const fallback = { $inc: { currentStock: qty } };

    const updated = await atomicUpdateInventory(filter, pipeline, fallback, { returnDocument: 'after' });

    if (updated) {
      await MinuteManInventoryTransaction.create({
        locationId,
        productId: item.productId,
        type: 'RETURN',
        quantity: qty,
        balanceBefore,
        balanceAfter: updated.currentStock,
        reason,
        referenceOrderId: orderId,
        performedBy: userId,
      });
    }
  }
};

/**
 * 7. Recovery of Incomplete Compensating Operations
 */
const recoverFailedCompensations = async () => {
  const pending = await MinuteManFailedCompensation.find({ status: 'PENDING_RETRY' }).limit(50);
  const results = { recovered: 0, failed: 0 };

  for (const item of pending) {
    try {
      if (item.operationType === 'RESERVATION_ROLLBACK' || item.operationType === 'RESERVATION_RELEASE') {
        await releaseReservation(
          item.locationId,
          [{ productId: item.productId, quantity: item.quantity }],
          item.referenceOrderId,
          null,
          'Recovery of failed compensating rollback',
          { isRollback: true }
        );
      } else if (item.operationType === 'RESTORE_STOCK') {
        await restoreStock(
          item.locationId,
          [{ productId: item.productId, quantity: item.quantity }],
          item.referenceOrderId,
          null,
          'Recovery of failed compensating restore'
        );
      }

      item.status = 'RESOLVED';
      item.resolvedAt = new Date();
      await item.save();
      results.recovered++;
    } catch (retryErr) {
      item.retryAttempts = (item.retryAttempts || 0) + 1;
      item.lastAttemptAt = new Date();
      if (item.retryAttempts >= 5) {
        item.status = 'MANUAL_INTERVENTION_REQUIRED';
      }
      await item.save();
      results.failed++;
    }
  }

  return results;
};

/**
 * 8. Manual Release Expired Reservations (Admin Endpoint Wrapper)
 */
const releaseExpiredReservations = async ({ expiryMinutes = null, dryRun = false, performedBy = null } = {}) => {
  const reservationExpiryWorker = require('../../workers/minuteman/reservationExpiryWorker');
  if (dryRun) {
    const setting = await MinuteManSetting.findOne().catch(() => null);
    const windowMins = expiryMinutes || setting?.reservationExpiryMinutes || 15;
    const threshold = new Date(Date.now() - windowMins * 60 * 1000);
    const count = await MinuteManOrder.countDocuments({
      reservationStatus: 'ACTIVE',
      orderStatus: 'PLACED',
      createdAt: { $lte: threshold },
    });
    return { dryRun: true, expiredOrdersCount: count };
  }

  return await reservationExpiryWorker.runCleanupCycle();
};

/**
 * 9. Get Location-Specific Available Stock for a Product
 */
const getAvailableStock = async (locationId, productId) => {
  const inventory = await MinuteManInventory.findOne({ locationId, productId });
  if (!inventory) {
    return {
      currentStock: 0,
      reservedStock: 0,
      availableStock: 0,
      stockStatus: 'OUT_OF_STOCK',
      inStock: false,
    };
  }

  const available = Math.max(0, inventory.currentStock - inventory.reservedStock);
  const status = MinuteManInventory.computeStockStatus(inventory.currentStock, inventory.reservedStock, inventory.lowStockThreshold);

  return {
    currentStock: inventory.currentStock,
    reservedStock: inventory.reservedStock,
    availableStock: available,
    stockStatus: status,
    inStock: available > 0,
  };
};

module.exports = {
  addStock,
  adjustStock,
  reserveStock,
  releaseReservation,
  releaseReservedStock: releaseReservation,
  deductStock,
  deductFulfilledStock: deductStock,
  restoreStock,
  releaseExpiredReservations,
  recoverFailedCompensations,
  getAvailableStock,
  syncInventoryStatus,
  claimIdempotency,
  withTransaction,
  buildAtomicPipeline,
};
