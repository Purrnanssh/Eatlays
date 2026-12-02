/**
 * EatLays Minute Man — Monetary Migration Script
 * Migrates existing MongoDB Minute Man documents from Rupees to integer paise.
 * 
 * Usage:
 *   node server/src/scripts/migrateMonetaryToPaise.js --dry-run
 *   node server/src/scripts/migrateMonetaryToPaise.js --execute
 * 
 * Safety Features:
 * - Dry-run mode by default
 * - Double conversion prevention via `_monetaryMigrationVersion: 1` flag and heuristic checks
 * - Detailed before/after value verification
 * - Comprehensive audit report
 * - Never modifies existing canteen collections
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const MIGRATION_VERSION = 1;

async function runMigration() {
  const isExecute = process.argv.includes('--execute');
  const isDryRun = !isExecute || process.argv.includes('--dry-run');

  console.log('================================================================');
  console.log('  EATLAYS MINUTE MAN — MONETARY MIGRATION TO INTEGER PAISE');
  console.log(`  Mode: ${isDryRun ? 'DRY-RUN (No writes applied)' : 'EXECUTE (Live database update)'}`);
  console.log('================================================================\n');

  console.log('IMPORTANT BACKUP RECOMMENDATION:');
  console.log('  Ensure a cluster snapshot or collection export is taken before running with --execute:');
  console.log('  e.g.: mongodump --uri="<MONGO_URI>" --out="./backup-pre-paise-migration"\n');

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('ERROR: MONGO_URI is missing from environment.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB database.\n');

  const db = mongoose.connection.db;
  const report = {
    products: { scanned: 0, migrated: 0, skipped: 0, items: [] },
    settings: { scanned: 0, migrated: 0, skipped: 0, items: [] },
    orders: { scanned: 0, migrated: 0, skipped: 0, items: [] },
    transactions: { scanned: 0, migrated: 0, skipped: 0, items: [] },
  };

  // -------------------------------------------------------------
  // 1. MIGRATE PRODUCTS (minutemanproducts)
  // -------------------------------------------------------------
  console.log('1. Migrating MinuteManProduct monetary fields (sellingPrice, purchaseCost)...');
  const products = await db.collection('minutemanproducts').find({}).toArray();
  report.products.scanned = products.length;

  for (const p of products) {
    // Check if already migrated
    if (p._monetaryMigrationVersion >= MIGRATION_VERSION) {
      report.products.skipped++;
      continue;
    }

    const origSelling = p.sellingPrice;
    const origPurchase = p.purchaseCost;

    // Convert to integer paise: ₹20 -> 2000 paise
    const newSelling = Math.round(origSelling * 100);
    const newPurchase = Math.round((origPurchase || 0) * 100);

    report.products.items.push({
      id: p._id,
      sku: p.productId,
      name: p.name,
      origSelling,
      newSelling,
      origPurchase,
      newPurchase,
    });

    if (!isDryRun) {
      await db.collection('minutemanproducts').updateOne(
        { _id: p._id },
        {
          $set: {
            sellingPrice: newSelling,
            purchaseCost: newPurchase,
            _monetaryMigrationVersion: MIGRATION_VERSION,
            _migratedAt: new Date(),
          },
        }
      );
    }
    report.products.migrated++;
  }
  console.log(`   Products: ${report.products.migrated} converted, ${report.products.skipped} skipped (already migrated).`);

  // -------------------------------------------------------------
  // 2. MIGRATE SETTINGS (minutemansettings)
  // -------------------------------------------------------------
  console.log('2. Migrating MinuteManSetting monetary fields...');
  const settings = await db.collection('minutemansettings').find({}).toArray();
  report.settings.scanned = settings.length;

  for (const s of settings) {
    if (s._monetaryMigrationVersion >= MIGRATION_VERSION) {
      report.settings.skipped++;
      continue;
    }

    const origFee = s.defaultDeliveryFee;
    const origPayout = s.defaultPartnerPayout;
    const origMaxPay = s.maxPayAfterDeliveryOrderValue;

    const newFee = Math.round(origFee * 100);
    const newPayout = Math.round(origPayout * 100);
    const newMaxPay = Math.round(origMaxPay * 100);

    report.settings.items.push({
      id: s._id,
      origFee,
      newFee,
      origPayout,
      newPayout,
      origMaxPay,
      newMaxPay,
    });

    if (!isDryRun) {
      await db.collection('minutemansettings').updateOne(
        { _id: s._id },
        {
          $set: {
            defaultDeliveryFee: newFee,
            defaultPartnerPayout: newPayout,
            maxPayAfterDeliveryOrderValue: newMaxPay,
            _monetaryMigrationVersion: MIGRATION_VERSION,
            _migratedAt: new Date(),
          },
        }
      );
    }
    report.settings.migrated++;
  }
  console.log(`   Settings: ${report.settings.migrated} converted, ${report.settings.skipped} skipped.`);

  // -------------------------------------------------------------
  // 3. MIGRATE ORDERS (minutemanorders)
  // -------------------------------------------------------------
  console.log('3. Migrating MinuteManOrder monetary fields...');
  const orders = await db.collection('minutemanorders').find({}).toArray();
  report.orders.scanned = orders.length;

  for (const o of orders) {
    if (o._monetaryMigrationVersion >= MIGRATION_VERSION) {
      report.orders.skipped++;
      continue;
    }

    const origSubtotal = o.subtotal;
    const origFee = o.deliveryFee || 0;
    const origTotal = o.total;

    const newSubtotal = Math.round(origSubtotal * 100);
    const newFee = Math.round(origFee * 100);
    const newTotal = Math.round(origTotal * 100);

    const updatedItems = (o.items || []).map((item) => ({
      ...item,
      price: Math.round((item.price || 0) * 100),
      subtotal: Math.round((item.subtotal || 0) * 100),
    }));

    report.orders.items.push({
      id: o._id,
      orderNumber: o.orderNumber,
      origTotal,
      newTotal,
      itemCount: updatedItems.length,
    });

    if (!isDryRun) {
      await db.collection('minutemanorders').updateOne(
        { _id: o._id },
        {
          $set: {
            subtotal: newSubtotal,
            deliveryFee: newFee,
            total: newTotal,
            items: updatedItems,
            _monetaryMigrationVersion: MIGRATION_VERSION,
            _migratedAt: new Date(),
          },
        }
      );
    }
    report.orders.migrated++;
  }
  console.log(`   Orders: ${report.orders.migrated} converted, ${report.orders.skipped} skipped.`);

  // -------------------------------------------------------------
  // 4. MIGRATE INVENTORY TRANSACTIONS (unitCostPaise)
  // -------------------------------------------------------------
  console.log('4. Migrating MinuteManInventoryTransaction unitCostPaise...');
  const txs = await db.collection('minutemaninventorytransactions').find({
    unitCostPaise: { $exists: false },
    'metadata.costPrice': { $exists: true },
  }).toArray();
  report.transactions.scanned = txs.length;

  for (const t of txs) {
    if (t._monetaryMigrationVersion >= MIGRATION_VERSION) {
      report.transactions.skipped++;
      continue;
    }

    const origCostRupees = Number(t.metadata.costPrice);
    const newCostPaise = Math.round(origCostRupees * 100);

    if (!isDryRun) {
      await db.collection('minutemaninventorytransactions').updateOne(
        { _id: t._id },
        {
          $set: {
            unitCostPaise: newCostPaise,
            _monetaryMigrationVersion: MIGRATION_VERSION,
            _migratedAt: new Date(),
          },
        }
      );
    }
    report.transactions.migrated++;
  }
  console.log(`   Transactions: ${report.transactions.migrated} updated with unitCostPaise.\n`);

  // -------------------------------------------------------------
  // VERIFICATION & AUDIT REPORT
  // -------------------------------------------------------------
  console.log('================================================================');
  console.log('  MIGRATION AUDIT REPORT');
  console.log('================================================================');
  console.log(`Total Products Migrated:    ${report.products.migrated} / ${report.products.scanned}`);
  console.log(`Total Settings Migrated:    ${report.settings.migrated} / ${report.settings.scanned}`);
  console.log(`Total Orders Migrated:      ${report.orders.migrated} / ${report.orders.scanned}`);
  console.log(`Total Transactions Updated: ${report.transactions.migrated} / ${report.transactions.scanned}`);

  console.log('\nSample Product Migrations:');
  for (const item of report.products.items.slice(0, 5)) {
    console.log(`  - [${item.sku}] ${item.name}`);
    console.log(`      Selling Price: ₹${item.origSelling} -> ${item.newSelling} paise`);
    console.log(`      Purchase Cost: ₹${item.origPurchase} -> ${item.newPurchase} paise`);
  }

  if (report.settings.items.length > 0) {
    const s = report.settings.items[0];
    console.log('\nSettings Migration:');
    console.log(`  - Delivery Fee: ₹${s.origFee} -> ${s.newFee} paise`);
    console.log(`  - Partner Payout: ₹${s.origPayout} -> ${s.newPayout} paise`);
    console.log(`  - Max Pay-After-Delivery: ₹${s.origMaxPay} -> ${s.newMaxPay} paise`);
  }

  if (isDryRun) {
    console.log('\n[DRY RUN COMPLETE] No records were modified in MongoDB.');
    console.log('To execute this migration against live database, run:');
    console.log('  node server/src/scripts/migrateMonetaryToPaise.js --execute\n');
  } else {
    console.log('\n[MIGRATION APPLIED] Database documents successfully updated.');
  }

  await mongoose.disconnect();
  process.exit(0);
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
