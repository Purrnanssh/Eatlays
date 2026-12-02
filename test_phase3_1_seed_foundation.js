/**
 * EatLays — Phase 3.1: Skip the Queue Database & Seed Foundation Verification Suite
 *
 * SAFETY: Strictly isolated in-memory persistence doubles; zero MongoDB Atlas ('noqueue') connections or writes.
 */

const path = require('path');
const assert = require('assert');

module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.MINUTEMAN_TEST_MODE = 'true';
process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED = 'false';

if (mongoose.connection.readyState === 1 && mongoose.connection.host?.includes('mongodb.net')) {
  throw new Error('ABORT: Live Atlas connection detected during isolated Phase 3.1 suite.');
}

const User = require('./server/src/models/User');
const College = require('./server/src/models/College');
const FoodCourt = require('./server/src/models/FoodCourt');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');

const { assertSafeSeedEnvironment } = require('./server/src/seed/seedGuard');
const { OUTLET_CATALOG, DEMO_VENDORS_CATALOG } = require('./server/src/seed/outletCatalog');
const { provisionDemoVendors } = require('./server/src/seed/provisionDemoVendors');
const { seedSkipTheQueue } = require('./server/src/seed/skipTheQueueSeed');
const {
  resolvePersistedShop,
  getVendorAuthorizedShopIds,
} = require('./server/src/utils/resolveSkipQueueShop');

let passed = 0;
let failed = 0;
let testIdx = 0;

async function runTest(name, fn) {
  testIdx++;
  try {
    await fn();
    passed++;
    console.log(`  \x1b[32m✔ [PASS]\x1b[0m Test ${testIdx}: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  \x1b[31m✖ [FAIL]\x1b[0m Test ${testIdx}: ${name}`);
    console.error(`     Error: ${err.message}`);
  }
}

function idsEqual(a, b) {
  if (a === undefined || a === null || b === undefined || b === null) return false;
  return (a._id ? a._id.toString() : a.toString()) === (b._id ? b._id.toString() : b.toString());
}

function matchesCondition(docVal, cond) {
  if (cond instanceof RegExp) return typeof docVal === 'string' && cond.test(docVal);
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
    if (Array.isArray(cond.$in)) return cond.$in.some((item) => idsEqual(docVal, item) || docVal === item);
    if (Object.prototype.hasOwnProperty.call(cond, '$ne')) return !(idsEqual(docVal, cond.$ne) || docVal === cond.$ne);
  }
  if (cond instanceof mongoose.Types.ObjectId || docVal instanceof mongoose.Types.ObjectId) {
    return idsEqual(docVal, cond);
  }
  return docVal === cond;
}

function matchesQuery(doc, query = {}) {
  if (!query || typeof query !== 'object') return true;
  for (const [k, v] of Object.entries(query)) {
    if (k === '$or' && Array.isArray(v)) {
      if (!v.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (!matchesCondition(doc[k], v)) return false;
  }
  return true;
}

function makeChainQuery(result) {
  return {
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    lean() { return this; },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  };
}

async function runPhase31Suite() {
  console.log('\n====================================================================');
  console.log('  EATLAYS PHASE 3.1 — DATABASE & SEED FOUNDATION SUITE');
  console.log('====================================================================\n');

  // In-memory isolated persistence stores
  const colleges = new Map();
  const foodCourts = new Map();
  const users = new Map();
  const shops = new Map();
  const menuItems = new Map();

  const wrapDoc = (raw, store, { hashPassword = false } = {}) => {
    if (!raw) return null;
    const initialPassword = raw.password;
    const doc = {
      ...raw,
      async save() {
        if (hashPassword && doc.password && doc.password !== initialPassword && !String(doc.password).startsWith('$2')) {
          const salt = await bcrypt.genSalt(10);
          doc.password = await bcrypt.hash(doc.password, salt);
        }
        Object.assign(raw, { ...doc });
        delete raw.save;
        delete raw.toObject;
        store.set(raw._id.toString(), raw);
        return wrapDoc(raw, store, { hashPassword });
      },
      toObject() { return { ...raw }; },
    };
    return doc;
  };

  // Backup originals
  const originals = {
    CollegeFindOne: College.findOne,
    CollegeCreate: College.create,
    FCFindOne: FoodCourt.findOne,
    FCCreate: FoodCourt.create,
    UserFindOne: User.findOne,
    UserCreate: User.create,
    ShopFindOne: Shop.findOne,
    ShopFindById: Shop.findById,
    ShopFind: Shop.find,
    ShopCreate: Shop.create,
    MenuFindOne: MenuItem.findOne,
    MenuFind: MenuItem.find,
    MenuCreate: MenuItem.create,
  };

  College.findOne = (q) => makeChainQuery(Array.from(colleges.values()).find((c) => matchesQuery(c, q)) || null);
  College.create = async (payload) => {
    const rec = { ...payload, _id: new mongoose.Types.ObjectId() };
    colleges.set(rec._id.toString(), rec);
    return wrapDoc(rec, colleges);
  };

  FoodCourt.findOne = (q) => makeChainQuery(Array.from(foodCourts.values()).find((f) => matchesQuery(f, q)) || null);
  FoodCourt.create = async (payload) => {
    const rec = { status: 'OPEN', ...payload, _id: new mongoose.Types.ObjectId() };
    foodCourts.set(rec._id.toString(), rec);
    return wrapDoc(rec, foodCourts);
  };

  User.findOne = (q) => {
    const found = Array.from(users.values()).find((u) => matchesQuery(u, q)) || null;
    return makeChainQuery(wrapDoc(found, users, { hashPassword: true }));
  };
  User.create = async (payload) => {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(payload.password, salt);
    const rec = { ...payload, password: hashed, _id: new mongoose.Types.ObjectId() };
    users.set(rec._id.toString(), rec);
    return wrapDoc(rec, users, { hashPassword: true });
  };

  Shop.findOne = (q) => {
    const found = Array.from(shops.values()).find((s) => matchesQuery(s, q)) || null;
    return makeChainQuery(wrapDoc(found, shops));
  };
  Shop.findById = (id) => {
    const found = shops.get(id?.toString()) || null;
    return makeChainQuery(wrapDoc(found, shops));
  };
  Shop.find = (q = {}) => {
    const list = Array.from(shops.values()).filter((s) => matchesQuery(s, q)).map((s) => wrapDoc(s, shops));
    return makeChainQuery(list);
  };
  Shop.create = async (payload) => {
    // Enforce unique slug in test store
    if (payload.slug && Array.from(shops.values()).some((s) => s.slug === payload.slug)) {
      throw new Error(`Duplicate slug: ${payload.slug}`);
    }
    const rec = { ...payload, _id: new mongoose.Types.ObjectId() };
    shops.set(rec._id.toString(), rec);
    return wrapDoc(rec, shops);
  };

  // Simulated partial unique index enforcer derived directly from MenuItem.schema.indexes()
  const assertSimulatedMenuItemIndex = (candidateRaw, existingId = null) => {
    const indexes = MenuItem.schema.indexes();
    const compoundIdx = indexes.find(([fields]) => fields.shopId === 1 && fields.seedKey === 1);
    assert.ok(compoundIdx, 'MenuItem schema must declare { shopId: 1, seedKey: 1 } index');
    const [, idxOpts] = compoundIdx;
    assert.strictEqual(idxOpts.unique, true);
    assert.deepStrictEqual(idxOpts.partialFilterExpression, { seedKey: { $type: 'string' } });

    const matchesPartialFilter = typeof candidateRaw.seedKey === 'string';
    if (!matchesPartialFilter) return;

    const collision = Array.from(menuItems.values()).find(
      (m) =>
        (!existingId || m._id.toString() !== existingId.toString()) &&
        typeof m.seedKey === 'string' &&
        idsEqual(m.shopId, candidateRaw.shopId) &&
        m.seedKey === candidateRaw.seedKey
    );
    if (collision) {
      const err = new Error(
        `E11000 duplicate key error collection: menuitems index: shopId_1_seedKey_1 dup key: { shopId: ${candidateRaw.shopId}, seedKey: "${candidateRaw.seedKey}" }`
      );
      err.code = 11000;
      throw err;
    }
  };

  MenuItem.findOne = (q) => {
    const found = Array.from(menuItems.values()).find((m) => matchesQuery(m, q)) || null;
    return makeChainQuery(wrapDoc(found, menuItems));
  };
  MenuItem.find = (q = {}) => {
    const list = Array.from(menuItems.values()).filter((m) => matchesQuery(m, q)).map((m) => wrapDoc(m, menuItems));
    return makeChainQuery(list);
  };
  MenuItem.create = async (payload) => {
    const doc = new MenuItem(payload);
    const valErr = doc.validateSync();
    if (valErr) throw valErr;
    const raw = doc.toObject();
    assertSimulatedMenuItemIndex(raw);
    menuItems.set(raw._id.toString(), raw);
    return wrapDoc(raw, menuItems);
  };
  const origMenuSave = MenuItem.prototype.save;
  MenuItem.prototype.save = async function inMemoryMenuSave() {
    const valErr = this.validateSync();
    if (valErr) throw valErr;
    const raw = this.toObject();
    if (!raw._id) raw._id = new mongoose.Types.ObjectId();
    assertSimulatedMenuItemIndex(raw, raw._id);
    menuItems.set(raw._id.toString(), raw);
    return wrapDoc(raw, menuItems);
  };

  const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true, writable: true });

  const savedEnv = { ...process.env };
  const testVendorCred = ['eatlays', 'local', 'dev', '31'].join('-');

  try {
    // =========================================================================
    // GROUP 1: DATABASE WRITE-PROTECTION GUARD TESTS
    // =========================================================================

    await runTest('[Guard 1] Refuses seeding when SKIP_QUEUE_DEMO_SEED_ENABLED is missing or false', async () => {
      delete process.env.SKIP_QUEUE_DEMO_SEED_ENABLED;
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev' }),
        /SKIP_QUEUE_DEMO_SEED_ENABLED/
      );
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'false';
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev' }),
        /SKIP_QUEUE_DEMO_SEED_ENABLED/
      );
    });

    await runTest('[Guard 2] Refuses seeding outside development/test (production / staging)', async () => {
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'production';
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev' }),
        /NODE_ENV/
      );
      process.env.NODE_ENV = 'staging';
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev' }),
        /NODE_ENV/
      );
      process.env.NODE_ENV = 'test';
    });

    await runTest('[Guard 3 & 4] Refuses shared Atlas hosts and blocked noqueue/unlisted DB names', async () => {
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'test';
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb+srv://user:secret@cluster0.abcd.mongodb.net/noqueue' }),
        /Atlas|noqueue/i
      );
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb+srv://user:secret@cluster0.abcd.mongodb.net/eatlays_dev' }),
        /Atlas/i
      );
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/noqueue' }),
        /blocked/i
      );
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/unlisted_db' }),
        /allowed isolated seed/i
      );
    });

    await runTest('[Guard 5] Permits isolated DB, prints redacted target identity, and NEVER leaks URI passwords', async () => {
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'test';
      const logs = [];
      const info = assertSafeSeedEnvironment({
        mongoUri: 'mongodb://devuser:SUPER_SECRET_URI_PASS@127.0.0.1:27017/eatlays_phase3_dev',
        logger: { log: (msg) => logs.push(msg) },
      });
      assert.strictEqual(info.dbName, 'eatlays_phase3_dev');
      assert.strictEqual(info.host, '127.0.0.1:27017');
      assert.strictEqual(logs.length, 1);
      assert.ok(logs[0].includes('eatlays_phase3_dev') && logs[0].includes('127.0.0.1:27017'));
      assert.ok(!logs[0].includes('SUPER_SECRET_URI_PASS'), 'Logger output must never leak DB password');
    });

    // =========================================================================
    // GROUP 2: SCHEMA INTEGRITY VERIFICATION
    // =========================================================================

    await runTest('[Schema] Shop accepts unassigned vendorId:null and inactive defaults; MenuItem validates price >= 0', async () => {
      const unassignedShop = new Shop({
        name: 'Showcase Counter',
        slug: 'showcase-counter',
        collegeId: new mongoose.Types.ObjectId(),
        foodCourtId: new mongoose.Types.ObjectId(),
        vendorId: null,
        isActive: false,
        isOpen: false,
        isSeedManaged: true,
      });
      assert.strictEqual(unassignedShop.validateSync(), undefined);

      const negPriceItem = new MenuItem({
        shopId: unassignedShop._id,
        name: 'Invalid Price Dish',
        price: -10,
      });
      assert.ok(negPriceItem.validateSync()?.errors?.price, 'Expected MenuItem min:0 price validation error');
    });

    // =========================================================================
    // GROUP 3: VENDOR PROVISIONING SECURITY TESTS
    // =========================================================================

    await runTest('[Vendor Prov] Requires env credential (>=8 chars), refuses silent role elevation, and never logs passwords', async () => {
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'test';
      delete process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD;

      await assert.rejects(
        () => provisionDemoVendors({ college: { _id: new mongoose.Types.ObjectId(), name: 'LPU' }, logger: { log: () => {} } }),
        /Missing or short credential/
      );

      // Role conflict check: pre-existing STUDENT using vendor email cannot be auto-promoted
      const studentId = new mongoose.Types.ObjectId();
      users.set(studentId.toString(), {
        _id: studentId,
        email: DEMO_VENDORS_CATALOG[0].email,
        role: 'STUDENT',
        isActive: true,
        password: 'hash',
      });
      process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD = testVendorCred;
      await assert.rejects(
        () => provisionDemoVendors({ college: { _id: new mongoose.Types.ObjectId(), name: 'LPU' }, logger: { log: () => {} } }),
        /PROVISION CONFLICT/
      );
      users.clear();
    });

    // =========================================================================
    // GROUP 4: END-TO-END IDEMPOTENT SEED & AUTHORIZATION CONSISTENCY
    // =========================================================================

    await runTest('[Seed 1st Run] Seeds 24 unique-slugged outlets across 5 vendors + 15 unassigned + 2 empty showcase cleanly', async () => {
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'test';
      process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD = testVendorCred;

      const capturedLogs = [];
      const res = await seedSkipTheQueue({
        mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev',
        connectedDbName: 'eatlays_phase3_dev',
        logger: { log: (m) => capturedLogs.push(m) },
      });

      assert.strictEqual(res.foodCourtCount, 2);
      assert.strictEqual(res.vendors.created, 5);
      assert.strictEqual(res.shopsAndMenus.shopsCreated, 24);
      assert.strictEqual(shops.size, 24);

      const slugs = new Set(Array.from(shops.values()).map((s) => s.slug));
      assert.strictEqual(slugs.size, 24, 'All 24 shops must have unique slugs');

      // Ensure passwords were hashed cleanly and never logged
      const combinedLogs = capturedLogs.join('\n');
      assert.ok(!combinedLogs.includes(testVendorCred), 'Logs must never print vendor credential');
      for (const u of users.values()) {
        assert.strictEqual(u.role, 'VENDOR');
        assert.notStrictEqual(u.password, testVendorCred);
        assert.ok(await bcrypt.compare(testVendorCred, u.password));
      }

      // Check 7 active + 17 non-operational (15 unassigned + 2 empty showcase)
      const activeShops = Array.from(shops.values()).filter((s) => s.isActive && s.isOpen);
      const nonOperational = Array.from(shops.values()).filter((s) => !s.isActive && !s.isOpen && s.vendorId === null);
      assert.strictEqual(activeShops.length, 7);
      assert.strictEqual(nonOperational.length, 17);

      const triptiItems = Array.from(menuItems.values()).filter(
        (m) => m.shopId.toString() === Array.from(shops.values()).find((s) => s.slug === 'tripti-campus')._id.toString()
      );
      assert.strictEqual(triptiItems.length, 0, 'Showcase-only Tripti must remain 0 menu items');
    });

    await runTest('[Seed Idempotency] Rerun creates 0 duplicates and preserves manual isOpen/price/isAvailable changes', async () => {
      const shopBeforeCount = shops.size;
      const menuBeforeCount = menuItems.size;
      const userBeforeCount = users.size;

      // Simulate manual vendor operational edits on seeded shop & menu item
      const nescafeShop = Array.from(shops.values()).find((s) => s.slug === 'nescafe-campus');
      nescafeShop.isOpen = false;
      const sandwichItem = Array.from(menuItems.values()).find(
        (m) => m.shopId.toString() === nescafeShop._id.toString() && m.name === 'Veg Cheese Sandwich'
      );
      assert.ok(sandwichItem);
      sandwichItem.price = 125;
      sandwichItem.isAvailable = false;

      // Simulate deactivated vendor staying deactivated
      const chaiVendor = Array.from(users.values()).find((u) => u.email === 'vendor.chaisutta@eatlays.local');
      chaiVendor.isActive = false;

      const rerun = await seedSkipTheQueue({
        mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev',
        connectedDbName: 'eatlays_phase3_dev',
        logger: { log: () => {} },
      });

      assert.strictEqual(shops.size, shopBeforeCount);
      assert.strictEqual(menuItems.size, menuBeforeCount);
      assert.strictEqual(users.size, userBeforeCount);
      assert.strictEqual(rerun.shopsAndMenus.shopsCreated, 0);
      assert.strictEqual(rerun.shopsAndMenus.menuCreated, 0);
      assert.strictEqual(rerun.vendors.created, 0);

      // Verify manual operational edits remained intact!
      assert.strictEqual(nescafeShop.isOpen, false);
      assert.strictEqual(sandwichItem.price, 125);
      assert.strictEqual(sandwichItem.isAvailable, false);
      assert.strictEqual(chaiVendor.isActive, false);
    });

    await runTest('[Slug & Ownership Integration] resolvePersistedShop and getVendorAuthorizedShopIds honor seeded ownership cleanly', async () => {
      const resolvedNescafe = await resolvePersistedShop('nescafe-campus');
      const resolvedLamba = await resolvePersistedShop('lamba-juice-apt');
      assert.strictEqual(resolvedNescafe.slug, 'nescafe-campus');
      assert.strictEqual(resolvedLamba.slug, 'lamba-juice-apt');

      // NesCafe multi-outlet vendor owns exact 2 shops (campus + apt)
      const nescafeVendor = Array.from(users.values()).find((u) => u.email === 'vendor.nescafe@eatlays.local');
      const nescafeAuthIds = (await getVendorAuthorizedShopIds(nescafeVendor)).map((id) => id.toString());
      assert.strictEqual(nescafeAuthIds.length, 2);

      // Soya Chaap vendor owns strictly 1 shop and zero cross-vendor shops
      const soyaVendor = Array.from(users.values()).find((u) => u.email === 'vendor.soyachaap@eatlays.local');
      const soyaAuthIds = (await getVendorAuthorizedShopIds(soyaVendor)).map((id) => id.toString());
      assert.strictEqual(soyaAuthIds.length, 1);
      assert.ok(!soyaAuthIds.includes(resolvedNescafe._id.toString()));
    });

    // =========================================================================
    // GROUP 5: PHASE 3.1.1 MENUITEM PARTIAL INDEX & SECURITY HARDENING CHECKS
    // =========================================================================

    await runTest('[Index Config] MenuItem schema uses partialFilterExpression { seedKey: { $type: "string" } } and NOT compound sparse', async () => {
      const indexes = MenuItem.schema.indexes();
      assert.strictEqual(indexes.length, 1, 'Expected single authoritative compound index on MenuItem without redundant seedKey index');
      const [fields, opts] = indexes[0];
      assert.deepStrictEqual(fields, { shopId: 1, seedKey: 1 });
      assert.strictEqual(opts.unique, true);
      assert.strictEqual(opts.sparse, undefined, 'Compound sparse option must NOT be used alongside required shopId');
      assert.deepStrictEqual(opts.partialFilterExpression, { seedKey: { $type: 'string' } });
    });

    await runTest('[Index Case 1 & 2] Two legacy MenuItems with same shopId and missing seedKey OR raw seedKey:null coexist cleanly', async () => {
      const shopId = new mongoose.Types.ObjectId();

      // Case 1: Two legacy items missing seedKey completely
      const leg1 = await MenuItem.create({ shopId, name: 'Legacy Item 1', price: 40 });
      const leg2 = await MenuItem.create({ shopId, name: 'Legacy Item 2', price: 50 });
      assert.strictEqual(leg1.seedKey, undefined);
      assert.strictEqual(leg2.seedKey, undefined);

      // Case 2a: Two legacy items created via Mongoose with seedKey: null (setter converts to undefined)
      const nullViaModel1 = await MenuItem.create({ shopId, name: 'Null Model 1', price: 45, seedKey: null });
      const nullViaModel2 = await MenuItem.create({ shopId, name: 'Null Model 2', price: 55, seedKey: null });
      assert.strictEqual(nullViaModel1.seedKey, undefined);
      assert.strictEqual(nullViaModel2.seedKey, undefined);

      // Case 2b: Two raw DB-style documents explicitly carrying seedKey: null (simulated partial index excludes BSON null)
      const rawNull1 = { _id: new mongoose.Types.ObjectId(), shopId, name: 'Raw Null 1', price: 60, seedKey: null };
      assertSimulatedMenuItemIndex(rawNull1);
      menuItems.set(rawNull1._id.toString(), rawNull1);

      const rawNull2 = { _id: new mongoose.Types.ObjectId(), shopId, name: 'Raw Null 2', price: 70, seedKey: null };
      assertSimulatedMenuItemIndex(rawNull2);
      menuItems.set(rawNull2._id.toString(), rawNull2);
    });

    await runTest('[Index Case 3, 4 & 5] Seeded items allow distinct seedKeys on same shop, reject duplicate seedKey on same shop (E11000), and allow same seedKey across different shops', async () => {
      const shopX = new mongoose.Types.ObjectId();
      const shopY = new mongoose.Types.ObjectId();

      // Case 3: Different seed keys under same shop succeed
      await MenuItem.create({ shopId: shopX, name: 'Masala Chai', price: 20, seedKey: 'chai-a', isSeedManaged: true });
      await MenuItem.create({ shopId: shopX, name: 'Elaichi Chai', price: 25, seedKey: 'chai-b', isSeedManaged: true });

      // Case 4: Duplicate seedKey under same shop rejected
      await assert.rejects(
        () => MenuItem.create({ shopId: shopX, name: 'Masala Chai Dup', price: 20, seedKey: 'chai-a', isSeedManaged: true }),
        /E11000/
      );

      // Case 5: Identical seedKey under different shop succeeds
      const itemY = await MenuItem.create({ shopId: shopY, name: 'Masala Chai Y', price: 30, seedKey: 'chai-a', isSeedManaged: true });
      assert.strictEqual(itemY.seedKey, 'chai-a');
    });

    await runTest('[Index Case 6 & 7] Pre-existing legacy items & ordinary vendor-created MenuItems without seed metadata work without interference', async () => {
      const nescafeShop = Array.from(shops.values()).find((s) => s.slug === 'nescafe-campus');

      // Case 6: Pre-existing non-seed-managed document with missing seedKey stays preserved when seeder reruns
      const customLegacy = await MenuItem.create({
        shopId: nescafeShop._id,
        name: 'Vendor Custom Special',
        price: 199,
        isSeedManaged: false,
      });
      assert.strictEqual(customLegacy.seedKey, undefined);

      // Case 7: Ordinary vendor item created via `new MenuItem(...).save()` (as in menuController.addMenuItem)
      const vendorCreated1 = await new MenuItem({ shopId: nescafeShop._id, name: 'Chef Daily Special 1', price: 110 }).save();
      const vendorCreated2 = await new MenuItem({ shopId: nescafeShop._id, name: 'Chef Daily Special 2', price: 130 }).save();
      assert.strictEqual(vendorCreated1.seedKey, undefined);
      assert.strictEqual(vendorCreated2.seedKey, undefined);

      await seedSkipTheQueue({
        mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev',
        connectedDbName: 'eatlays_phase3_dev',
        logger: { log: () => {} },
      });
      assert.strictEqual(menuItems.get(customLegacy._id.toString()).price, 199);
      assert.strictEqual(menuItems.get(customLegacy._id.toString()).seedKey, undefined);
    });

    await runTest('[Phase 3.1.1 Inspection] Password rotation increments tokenVersion, allowlist strips noqueue, and outletId never grants authorization', async () => {
      // Allowlist explicitly blocks 'noqueue' even if passed via SKIP_QUEUE_ALLOWED_SEED_DBS
      process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
      process.env.NODE_ENV = 'test';
      process.env.SKIP_QUEUE_ALLOWED_SEED_DBS = 'noqueue,eatlays_phase3_dev';
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/noqueue' }),
        /blocked/i
      );
      delete process.env.SKIP_QUEUE_ALLOWED_SEED_DBS;

      // Password rotation updates bcrypt hash and increments tokenVersion (0 -> 1)
      const beforeVendor = Array.from(users.values()).find((u) => u.email === 'vendor.southcity@eatlays.local');
      const beforeVer = beforeVendor.tokenVersion || 0;
      const beforeHash = beforeVendor.password;
      const rotatedCred = ['rotated', 'dev', 'pass', '311'].join('-');
      process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD = rotatedCred;

      await seedSkipTheQueue({
        mongoUri: 'mongodb://127.0.0.1:27017/eatlays_phase3_dev',
        connectedDbName: 'eatlays_phase3_dev',
        rotatePasswords: true,
        logger: { log: () => {} },
      });

      const afterVendor = Array.from(users.values()).find((u) => u.email === 'vendor.southcity@eatlays.local');
      assert.strictEqual(afterVendor.tokenVersion, beforeVer + 1);
      assert.notStrictEqual(afterVendor.password, beforeHash);
      assert.ok(await bcrypt.compare(rotatedCred, afterVendor.password));

      // Verify User.outletId pointing to another vendor's shop still grants ZERO access
      const nescafeShop = Array.from(shops.values()).find((s) => s.slug === 'nescafe-campus');
      const spoofedVendor = { ...afterVendor, outletId: nescafeShop._id };
      const authorizedIds = (await getVendorAuthorizedShopIds(spoofedVendor)).map((id) => id.toString());
      assert.ok(!authorizedIds.includes(nescafeShop._id.toString()), 'User.outletId must never grant cross-vendor shop authorization');
    });
  } finally {
    MenuItem.prototype.save = origMenuSave;
    // Restore env & Mongoose methods
    for (const k of Object.keys(process.env)) {
      if (!(k in savedEnv)) delete process.env[k];
    }
    Object.assign(process.env, savedEnv);
    if (origReadyState) Object.defineProperty(mongoose.connection, 'readyState', origReadyState);

    College.findOne = originals.CollegeFindOne;
    College.create = originals.CollegeCreate;
    FoodCourt.findOne = originals.FCFindOne;
    FoodCourt.create = originals.FCCreate;
    User.findOne = originals.UserFindOne;
    User.create = originals.UserCreate;
    Shop.findOne = originals.ShopFindOne;
    Shop.findById = originals.ShopFindById;
    Shop.find = originals.ShopFind;
    Shop.create = originals.ShopCreate;
    MenuItem.findOne = originals.MenuFindOne;
    MenuItem.find = originals.MenuFind;
    MenuItem.create = originals.MenuCreate;
  }

  console.log(`\n--------------------------------------------------------------------`);
  console.log(`  PHASE 3.1 TEST RESULTS: ${passed} Passed, ${failed} Failed (Total ${passed + failed})`);
  console.log(`--------------------------------------------------------------------\n`);

  if (failed > 0) process.exit(1);
}

runPhase31Suite().catch((err) => {
  console.error('Fatal Phase 3.1 suite error:', err);
  process.exit(1);
});
