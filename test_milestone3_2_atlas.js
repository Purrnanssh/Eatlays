/**
 * EATLAYS MINUTE MAN — MILESTONE 3.2 ATLAS INTEGRATION TEST SUITE
 * 
 * Verifies live database behavior on real MongoDB Atlas cluster:
 * 1. Multi-item reservation transaction.
 * 2. Failed multi-item reservation rollback.
 * 3. Concurrent stock reservation (Available=3, two simultaneous requests for 2 units).
 * 4. Concurrent duplicate idempotency requests.
 * 5. Unique index enforcement.
 * 6. Transaction rollback after injected failure.
 * 7. Reservation expiry racing with fulfillment.
 * 8. Recovery of incomplete compensating operations.
 * 9. Persisted stockStatus accuracy after concurrent updates.
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const MinuteManProduct = require('./server/src/models/minuteman/MinuteManProduct');
const MinuteManCategory = require('./server/src/models/minuteman/MinuteManCategory');
const MinuteManLocation = require('./server/src/models/minuteman/MinuteManLocation');
const MinuteManInventory = require('./server/src/models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('./server/src/models/minuteman/MinuteManInventoryTransaction');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManFailedCompensation = require('./server/src/models/minuteman/MinuteManFailedCompensation');
const reservationExpiryWorker = require('./server/src/workers/minuteman/reservationExpiryWorker');

const inventoryService = require('./server/src/services/minuteman/inventoryService');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    console.log(`  ✔ [PASS] Test ${totalTests} [ATLAS INTEGRATION]: ${testName}`);
    passedTests++;
  } else {
    console.error(`  ✖ [FAIL] Test ${totalTests} [ATLAS INTEGRATION]: ${testName} ${details ? '(' + details + ')' : ''}`);
  }
}

async function runAtlasSuite() {
  console.log('================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 3.2 ATLAS INTEGRATION SUITE');
  console.log('  (Live Atlas Multi-Doc Transactions, Concurrency & Idempotency)');
  console.log('================================================================\n');

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('ERROR: MONGO_URI is missing from environment.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB Atlas cluster...');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected. Synchronizing schema indexes on Atlas...');

  const txCollection = mongoose.connection.db.collection('minutemaninventorytransactions');
  try {
    await txCollection.dropIndex('idempotencyKey_1');
    console.log('Dropped legacy idempotencyKey_1 index from Atlas.');
  } catch (e) {
    // Index may not exist or already dropped
  }

  await MinuteManInventoryTransaction.syncIndexes();
  await MinuteManInventory.syncIndexes();
  await MinuteManOrder.syncIndexes();
  console.log('Indexes synchronized with unique constraints. Running integration suite against real Atlas database.\n');

  // Test Isolation Setup: Use unique prefix for all test fixtures
  const runId = Date.now();
  const testCategoryName = `TestCat-${runId}`;
  const testLocationCode = `LOC-TEST-${runId}`;
  const sku1 = `TEST-ATLAS-SKU1-${runId}`;
  const sku2 = `TEST-ATLAS-SKU2-${runId}`;

  let testCategory = null;
  let testLocation = null;
  let prod1 = null;
  let prod2 = null;
  let testUser = new mongoose.Types.ObjectId();

  try {
    // 0. Create isolated test fixtures
    testCategory = await MinuteManCategory.create({
      name: testCategoryName,
      icon: 'Package',
      displayOrder: 99,
    });

    testLocation = await MinuteManLocation.create({
      locationId: testLocationCode,
      name: `Atlas Test Depot ${runId}`,
      address: 'Test Facility',
      isActive: true,
    });

    prod1 = await MinuteManProduct.create({
      productId: sku1,
      name: `Atlas Test Item 1 ${runId}`,
      categoryId: testCategory._id,
      sellingPrice: 2000, // 2000 paise = ₹20.00
      purchaseCost: 1500,
      lowStockThreshold: 5,
    });

    prod2 = await MinuteManProduct.create({
      productId: sku2,
      name: `Atlas Test Item 2 ${runId}`,
      categoryId: testCategory._id,
      sellingPrice: 3500,
      purchaseCost: 2500,
      lowStockThreshold: 5,
    });

    // Stock both products at test location
    await inventoryService.addStock(testLocation._id, prod1._id, 10, testUser, 'Seed Atlas test prod1');
    await inventoryService.addStock(testLocation._id, prod2._id, 10, testUser, 'Seed Atlas test prod2');

    // -----------------------------------------------------------------
    // TEST 1: Multi-Item Reservation Transaction
    // -----------------------------------------------------------------
    {
      const order1 = await MinuteManOrder.create({
        orderNumber: `MM-ORD-ATLAS-01-${runId}`,
        studentId: testUser,
        hostelId: new mongoose.Types.ObjectId(),
        blockId: new mongoose.Types.ObjectId(),
        roomNumber: '101',
        inventoryLocationId: testLocation._id,
        items: [
          { productId: prod1._id, name: prod1.name, quantity: 2, price: 2000, subtotal: 4000 },
          { productId: prod2._id, name: prod2.name, quantity: 3, price: 3500, subtotal: 10500 },
        ],
        subtotal: 14500,
        deliveryFee: 1000,
        total: 15500,
        paymentMode: 'PREPAID',
        deliveryOtp: '1111',
      });

      const res = await inventoryService.reserveStock(
        testLocation._id,
        [
          { productId: prod1._id, quantity: 2 },
          { productId: prod2._id, quantity: 3 },
        ],
        order1._id,
        testUser
      );

      const inv1 = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });
      const inv2 = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod2._id });

      assert(
        res.success && inv1.reservedStock === 2 && inv2.reservedStock === 3,
        'Multi-item reservation transaction updates all item stock atomically in Atlas'
      );
    }

    // -----------------------------------------------------------------
    // TEST 2: Failed Multi-Item Reservation Rollback
    // -----------------------------------------------------------------
    {
      // prod1 has available: 10 - 2 = 8
      // prod2 has available: 10 - 3 = 7
      const order2 = await MinuteManOrder.create({
        orderNumber: `MM-ORD-ATLAS-02-${runId}`,
        studentId: testUser,
        hostelId: new mongoose.Types.ObjectId(),
        blockId: new mongoose.Types.ObjectId(),
        roomNumber: '102',
        inventoryLocationId: testLocation._id,
        items: [
          { productId: prod1._id, name: prod1.name, quantity: 3, price: 2000, subtotal: 6000 },
          { productId: prod2._id, name: prod2.name, quantity: 20, price: 3500, subtotal: 70000 }, // EXCEEDS available 7!
        ],
        subtotal: 76000,
        deliveryFee: 1000,
        total: 77000,
        paymentMode: 'PREPAID',
        deliveryOtp: '2222',
      });

      let failed = false;
      try {
        await inventoryService.reserveStock(
          testLocation._id,
          [
            { productId: prod1._id, quantity: 3 }, // succeeds first
            { productId: prod2._id, quantity: 20 }, // fails!
          ],
          order2._id,
          testUser
        );
      } catch (err) {
        failed = err.message.includes('Insufficient stock');
      }

      // Check that prod1 was rolled back and reservedStock is still 2 (from Test 1), NOT 5!
      const inv1 = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });

      assert(
        failed && inv1.reservedStock === 2,
        'Failed multi-item reservation safely rolls back preceding items to their prior state'
      );
    }

    // -----------------------------------------------------------------
    // TEST 3: Concurrent Stock Reservation (Available=3, two simultaneous requests for 2 units)
    // -----------------------------------------------------------------
    {
      // Reset prod1 to currentStock = 5, reservedStock = 2 -> availableStock = 3
      await MinuteManInventory.updateOne(
        { locationId: testLocation._id, productId: prod1._id },
        { $set: { currentStock: 5, reservedStock: 2, stockStatus: 'LOW_STOCK' } }
      );

      const orderA = new mongoose.Types.ObjectId();
      const orderB = new mongoose.Types.ObjectId();

      const p1 = inventoryService.reserveStock(testLocation._id, [{ productId: prod1._id, quantity: 2 }], orderA, testUser);
      const p2 = inventoryService.reserveStock(testLocation._id, [{ productId: prod1._id, quantity: 2 }], orderB, testUser);

      const results = await Promise.allSettled([p1, p2]);
      const successes = results.filter((r) => r.status === 'fulfilled');
      const failures = results.filter((r) => r.status === 'rejected');

      const inv1After = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });
      // Final reserved stock must be exactly 2 + 2 = 4 (available = 1)
      const isReserved4 = inv1After.reservedStock === 4;

      assert(
        successes.length === 1 && failures.length === 1 && isReserved4,
        'Concurrent stock reservation under Atlas document write lock allows exactly one of two racing requests to succeed'
      );
    }

    // -----------------------------------------------------------------
    // TEST 4: Concurrent Duplicate Idempotency Requests
    // -----------------------------------------------------------------
    {
      const idempotencyKey = `IDEMP-ATLAS-RACE-${runId}`;
      const invBefore = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod2._id });
      const currentBefore = invBefore.currentStock;

      // Two simultaneous addStock calls with identical idempotencyKey
      const req1 = inventoryService.addStock(
        testLocation._id,
        prod2._id,
        5,
        testUser,
        'Race stock add',
        {},
        { idempotencyKey }
      );
      const req2 = inventoryService.addStock(
        testLocation._id,
        prod2._id,
        5,
        testUser,
        'Race stock add',
        {},
        { idempotencyKey }
      );

      await Promise.all([req1, req2]);

      const invAfter = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod2._id });
      // Current stock must have increased by 5 ONLY (not 10!)
      const addedOnce = invAfter.currentStock === currentBefore + 5;

      const txs = await MinuteManInventoryTransaction.find({ idempotencyKey });

      assert(
        addedOnce && txs.length === 1,
        'Simultaneous requests using the same idempotencyKey modify stock exactly once and return original result'
      );
    }

    // -----------------------------------------------------------------
    // TEST 5: Unique Index Enforcement
    // -----------------------------------------------------------------
    {
      const testKey = `UNIQUE-IDX-TEST-${runId}`;

      await MinuteManInventoryTransaction.create({
        locationId: testLocation._id,
        productId: prod1._id,
        type: 'PURCHASE',
        quantity: 1,
        balanceBefore: 0,
        balanceAfter: 1,
        reason: 'Test unique index 1',
        idempotencyKey: testKey,
      });

      let duplicateBlocked = false;
      try {
        await MinuteManInventoryTransaction.create({
          locationId: testLocation._id,
          productId: prod1._id,
          type: 'PURCHASE',
          quantity: 1,
          balanceBefore: 1,
          balanceAfter: 2,
          reason: 'Test unique index 2',
          idempotencyKey: testKey, // Duplicate!
        });
      } catch (err) {
        duplicateBlocked = err.code === 11000;
      }

      assert(duplicateBlocked, 'Atlas unique index on idempotencyKey strictly rejects duplicate insertion with E11000');
    }

    // -----------------------------------------------------------------
    // TEST 6: Transaction Rollback After Injected Failure
    // -----------------------------------------------------------------
    {
      const invBefore = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });
      const initialStock = invBefore.currentStock;

      let injectedErrorThrown = false;
      try {
        await inventoryService.withTransaction(async (session) => {
          await MinuteManInventory.updateOne(
            { _id: invBefore._id },
            { $inc: { currentStock: 100 } },
            { session }
          );
          // Injected intentional failure before transaction commits!
          throw new Error('INJECTED_ABORT_TEST');
        });
      } catch (err) {
        injectedErrorThrown = err.message === 'INJECTED_ABORT_TEST';
      }

      // Re-read document directly from Atlas
      const invAfter = await MinuteManInventory.findOne({ _id: invBefore._id });

      assert(
        injectedErrorThrown && invAfter.currentStock === initialStock,
        'Atlas multi-document transaction completely aborts and rolls back mutations upon injected failure'
      );
    }

    // -----------------------------------------------------------------
    // TEST 7: Reservation Expiry Racing with Fulfillment
    // -----------------------------------------------------------------
    {
      const racingOrderId = new mongoose.Types.ObjectId();
      const racingOrder = await MinuteManOrder.create({
        orderNumber: `MM-ORD-RACE-EXP-${runId}`,
        studentId: testUser,
        hostelId: new mongoose.Types.ObjectId(),
        blockId: new mongoose.Types.ObjectId(),
        roomNumber: '103',
        inventoryLocationId: testLocation._id,
        items: [{ productId: prod2._id, name: prod2.name, quantity: 2, price: 3500, subtotal: 7000 }],
        subtotal: 7000,
        deliveryFee: 1000,
        total: 8000,
        paymentMode: 'PREPAID',
        deliveryOtp: '3333',
        orderStatus: 'PLACED',
        reservationStatus: 'ACTIVE',
        reservationExpiresAt: new Date(Date.now() - 10000), // Expired 10s ago
      });

      // Reserve 2 units
      await inventoryService.reserveStock(testLocation._id, [{ productId: prod2._id, quantity: 2 }], racingOrder._id, testUser);

      const invBeforeFulfill = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod2._id });
      const reservedBefore = invBeforeFulfill.reservedStock;

      // SIMULATE RACE: Partner accepts / fulfills the order RIGHT BEFORE the worker executes
      await MinuteManOrder.updateOne(
        { _id: racingOrder._id },
        { $set: { orderStatus: 'ACCEPTED', reservationStatus: 'ACTIVE' } }
      );

      // Run worker cleanup cycle
      const cycleStats = await reservationExpiryWorker.runCleanupCycle();

      // Check order status and inventory:
      // The worker MUST NOT have cancelled the accepted order or released its inventory!
      const orderAfter = await MinuteManOrder.findById(racingOrder._id);
      const invAfterWorker = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod2._id });

      assert(
        orderAfter.orderStatus === 'ACCEPTED' && invAfterWorker.reservedStock === reservedBefore,
        'Atomic order-state transition prevents reservation expiry from racing with order fulfillment'
      );

      // Clean up order
      await inventoryService.releaseReservation(testLocation._id, [{ productId: prod2._id, quantity: 2 }], racingOrder._id, testUser);
    }

    // -----------------------------------------------------------------
    // TEST 8: Recovery of Incomplete Compensating Operations
    // -----------------------------------------------------------------
    {
      // Refill prod1 with sufficient stock
      await inventoryService.addStock(testLocation._id, prod1._id, 10, testUser, 'Refill prod1 for recovery test');

      // Hold 3 reserved units
      await inventoryService.reserveStock(testLocation._id, [{ productId: prod1._id, quantity: 3 }], new mongoose.Types.ObjectId(), testUser);
      const invWithHold = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });
      const reservedWithHold = invWithHold.reservedStock;

      const failedOrder = new mongoose.Types.ObjectId();
      // Record a failed compensation record in MinuteManFailedCompensation
      const failedRecord = await MinuteManFailedCompensation.create({
        operationType: 'RESERVATION_ROLLBACK',
        locationId: testLocation._id,
        productId: prod1._id,
        quantity: 3,
        referenceOrderId: failedOrder,
        errorMessage: 'Simulated network disconnect during rollback',
        status: 'PENDING_RETRY',
      });

      // Call recovery service
      const recoveryStats = await inventoryService.recoverFailedCompensations();

      const invAfterRecovery = await MinuteManInventory.findOne({ locationId: testLocation._id, productId: prod1._id });
      const updatedRecord = await MinuteManFailedCompensation.findById(failedRecord._id);

      assert(
        recoveryStats.recovered >= 1 &&
        updatedRecord.status === 'RESOLVED' &&
        invAfterRecovery.reservedStock === reservedWithHold - 3,
        'recoverFailedCompensations successfully processes and resolves incomplete compensating operations'
      );
    }

    // -----------------------------------------------------------------
    // TEST 9: Persisted stockStatus Accuracy After Concurrent Updates
    // -----------------------------------------------------------------
    {
      // Set prod2 to currentStock = 10, reservedStock = 0 (available = 10 > threshold 5 -> IN_STOCK)
      await MinuteManInventory.updateOne(
        { locationId: testLocation._id, productId: prod2._id },
        { $set: { currentStock: 10, reservedStock: 0, stockStatus: 'IN_STOCK' } }
      );

      // 1. Cross IN_STOCK -> LOW_STOCK (reserve 8 units, available becomes 2 <= 5)
      const resTemp1 = new mongoose.Types.ObjectId();
      await inventoryService.reserveStock(testLocation._id, [{ productId: prod2._id, quantity: 8 }], resTemp1, testUser);

      // Query raw MongoDB collection directly without Mongoose virtuals
      const rawLowDoc = await mongoose.connection.db.collection('minutemaninventories').findOne({
        locationId: testLocation._id,
        productId: prod2._id,
      });

      const isPersistedLow = rawLowDoc.stockStatus === 'LOW_STOCK';

      // 2. Cross LOW_STOCK -> OUT_OF_STOCK (reserve remaining 2 units, available becomes 0)
      const resTemp2 = new mongoose.Types.ObjectId();
      await inventoryService.reserveStock(testLocation._id, [{ productId: prod2._id, quantity: 2 }], resTemp2, testUser);

      const rawOutDoc = await mongoose.connection.db.collection('minutemaninventories').findOne({
        locationId: testLocation._id,
        productId: prod2._id,
      });

      const isPersistedOut = rawOutDoc.stockStatus === 'OUT_OF_STOCK';

      // 3. Cross OUT_OF_STOCK -> IN_STOCK (release 8 units, available becomes 8 > 5)
      await inventoryService.releaseReservation(testLocation._id, [{ productId: prod2._id, quantity: 8 }], resTemp1, testUser);

      const rawInDoc = await mongoose.connection.db.collection('minutemaninventories').findOne({
        locationId: testLocation._id,
        productId: prod2._id,
      });

      const isPersistedIn = rawInDoc.stockStatus === 'IN_STOCK';

      assert(
        isPersistedLow && isPersistedOut && isPersistedIn,
        'Persisted stockStatus in raw MongoDB collection accurately transitions across all boundaries (IN_STOCK -> LOW_STOCK -> OUT_OF_STOCK -> IN_STOCK)'
      );

      // Clean up remaining 2
      await inventoryService.releaseReservation(testLocation._id, [{ productId: prod2._id, quantity: 2 }], resTemp2, testUser);
    }

  } finally {
    // Teardown: Safely remove all isolated test records
    console.log('\nCleaning up Atlas test fixtures...');
    if (testCategory) await MinuteManCategory.findByIdAndDelete(testCategory._id);
    if (testLocation) await MinuteManLocation.findByIdAndDelete(testLocation._id);
    if (prod1) {
      await MinuteManInventory.deleteMany({ productId: prod1._id });
      await MinuteManInventoryTransaction.deleteMany({ productId: prod1._id });
      await MinuteManFailedCompensation.deleteMany({ productId: prod1._id });
      await MinuteManProduct.findByIdAndDelete(prod1._id);
    }
    if (prod2) {
      await MinuteManInventory.deleteMany({ productId: prod2._id });
      await MinuteManInventoryTransaction.deleteMany({ productId: prod2._id });
      await MinuteManFailedCompensation.deleteMany({ productId: prod2._id });
      await MinuteManProduct.findByIdAndDelete(prod2._id);
    }
    await MinuteManOrder.deleteMany({ orderNumber: new RegExp(`MM-ORD.*${runId}`) });
    console.log('Test fixtures cleaned up safely.');
  }

  console.log('\n============================================================');
  console.log(`  ATLAS INTEGRATION RESULTS: ${passedTests} / ${totalTests} tests passed (${Math.round((passedTests/totalTests)*100)}%)`);
  console.log('============================================================\n');

  await mongoose.disconnect();

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runAtlasSuite().catch((err) => {
  console.error('Fatal Atlas integration test error:', err);
  process.exit(1);
});
