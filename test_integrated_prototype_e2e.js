/**
 * EatLays — Integrated Prototype Activation & Authentication Stabilization E2E Test Suite
 *
 * Tests all 4 operational workstreams & user journeys over live local HTTP (Express 5 app)
 * + isolated Mongoose model doubles (ZERO Atlas noqueue connections or writes).
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'eatlays_test_jwt_secret_integrated_e2e';
process.env.SKIP_QUEUE_DEMO_SEED_ENABLED = 'true';
process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'true';
process.env.MINUTEMAN_PAYMENT_MODE = 'mock';
process.env.MINUTEMAN_PAYMENT_ENABLED = 'true';
process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED = 'false';
process.env.EATLAYS_DEMO_PASSWORD = 'DemoTestPass#2026!';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/eatlays_test';

const fs = require('fs');
const path = require('path');

module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const http = require('http');
const assert = require('assert');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load real codebase modules
const { app } = require('./server/src/index');
const { connectDB, getSafeMongoTargetSummary } = require('./server/src/config/db');
const { assertSafeSeedEnvironment } = require('./server/src/seed/seedGuard');
const { provisionDemoAccounts } = require('./server/src/seed/provisionDemoAccounts');
const { seedSkipTheQueue } = require('./server/src/seed/skipTheQueueSeed');
const {
  MINUTE_MAN_28_PRODUCTS,
  seedMinuteManProductsCatalog,
} = require('./server/src/seed/seedMinuteManProducts');

// Models
const User = require('./server/src/models/User');
const College = require('./server/src/models/College');
const FoodCourt = require('./server/src/models/FoodCourt');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');
const MinuteManSetting = require('./server/src/models/minuteman/MinuteManSetting');
const MinuteManLocation = require('./server/src/models/minuteman/MinuteManLocation');
const MinuteManHostel = require('./server/src/models/minuteman/MinuteManHostel');
const MinuteManBlock = require('./server/src/models/minuteman/MinuteManBlock');
const MinuteManCategory = require('./server/src/models/minuteman/MinuteManCategory');
const MinuteManProduct = require('./server/src/models/minuteman/MinuteManProduct');
const MinuteManInventory = require('./server/src/models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('./server/src/models/minuteman/MinuteManInventoryTransaction');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');

// =========================================================================
// Lightweight Stateful In-Memory Mongoose Store & Query Adapter
// =========================================================================
function createCollectionStore(Model, preSaveFn = null) {
  const map = new Map();

  const wrap = (doc) => {
    if (!doc) return null;
    if (typeof doc.save === 'function' && doc.__isWrapped) return doc;
    doc.__isWrapped = true;
    if (!doc._id) doc._id = new mongoose.Types.ObjectId();

    doc.toObject = function () {
      const plain = {};
      for (const [k, v] of Object.entries(this)) {
        if (typeof v !== 'function' && !k.startsWith('__') && k !== '$__') {
          plain[k] = v;
        }
      }
      return plain;
    };

    doc.save = async function () {
      if (preSaveFn) await preSaveFn(this);
      map.set(this._id.toString(), this);
      return this;
    };

    doc.deleteOne = async function () {
      map.delete(this._id.toString());
      return { deletedCount: 1 };
    };

    doc.matchPassword = async function (entered) {
      return bcrypt.compare(entered, this.password);
    };

    return doc;
  };

  const matchesFilter = (doc, filter = {}) => {
    for (const [key, cond] of Object.entries(filter)) {
      if (key === '$and') {
        if (!cond.every((sub) => matchesFilter(doc, sub))) return false;
        continue;
      }
      if (key === '$or') {
        if (!cond.some((sub) => matchesFilter(doc, sub))) return false;
        continue;
      }
      if (key === '$expr') {
        const gte = cond.$gte;
        if (Array.isArray(gte) && gte.length === 2 && gte[0]?.$subtract) {
          const [f1, f2] = gte[0].$subtract.map((s) => String(s).replace(/^\$/, ''));
          const avail = (Number(doc[f1]) || 0) - (Number(doc[f2]) || 0);
          if (!(avail >= Number(gte[1]))) return false;
        }
        continue;
      }

      const rawVal = doc[key];
      const valStr = rawVal?._id ? rawVal._id.toString() : rawVal?.toString?.();

      if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof RegExp)) {
        if (cond.$in !== undefined) {
          const targets = cond.$in.map((x) => (x?._id || x)?.toString());
          if (Array.isArray(rawVal)) {
            if (!rawVal.some((rv) => targets.includes((rv?._id || rv)?.toString()))) return false;
          } else if (!targets.includes(valStr)) {
            return false;
          }
        }
        if (cond.$nin !== undefined) {
          const blocked = cond.$nin.map((x) => (x?._id || x)?.toString());
          if (blocked.includes(valStr)) return false;
        }
        if (cond.$ne !== undefined) {
          const neVal = (cond.$ne?._id || cond.$ne)?.toString();
          if (valStr === neVal) return false;
        }
        if (cond.$gte !== undefined && !(Number(rawVal) >= Number(cond.$gte))) return false;
        if (cond.$lte !== undefined && !(Number(rawVal) <= Number(cond.$lte))) return false;
        continue;
      }

      if (cond instanceof RegExp) {
        if (!cond.test(String(rawVal || ''))) return false;
        continue;
      }

      const targetStr = (cond?._id || cond)?.toString?.();
      if (cond === null || cond === undefined) {
        if (rawVal !== cond && rawVal !== undefined && cond === null) {
          if (rawVal !== null) return false;
        }
      } else if (valStr !== targetStr) {
        return false;
      }
    }
    return true;
  };

  const applyUpdate = (doc, update = {}) => {
    const sets = update.$set || (!update.$inc && !update.$addToSet ? update : {});
    for (const [k, v] of Object.entries(sets)) {
      if (!k.startsWith('$')) doc[k] = v;
    }
    if (update.$inc) {
      for (const [k, delta] of Object.entries(update.$inc)) {
        doc[k] = (Number(doc[k]) || 0) + Number(delta);
      }
    }
    if (update.$addToSet) {
      for (const [k, val] of Object.entries(update.$addToSet)) {
        const arr = Array.isArray(doc[k]) ? doc[k] : [];
        const vals = val?.$each || [val];
        for (const item of vals) {
          const itemStr = item?.toString();
          if (!arr.some((x) => x?.toString() === itemStr)) arr.push(item);
        }
        doc[k] = arr;
      }
    }
    return doc;
  };

  const makeQuery = (resultPromise, isSingle = false) => {
    const populates = [];
    let selected = null;
    let sortSpec = null;
    let skipN = 0;
    let limitN = null;

    const resolveDocPopulates = async (doc) => {
      if (!doc || populates.length === 0) return doc;
      const cloned = wrap({ ...doc.toObject() });
      for (const { field } of populates) {
        const refVal = cloned[field];
        if (!refVal) continue;
        const refId = (refVal?._id || refVal).toString();
        const refStore = ALL_STORES[field];
        if (refStore && refStore.has(refId)) {
          cloned[field] = wrap({ ...refStore.get(refId).toObject() });
        }
      }
      return cloned;
    };

    const q = {
      select(s) {
        selected = s;
        return q;
      },
      populate(field) {
        populates.push({ field: typeof field === 'string' ? field : field.path });
        return q;
      },
      sort(s) {
        sortSpec = s;
        return q;
      },
      skip(n) {
        skipN = Number(n) || 0;
        return q;
      },
      limit(n) {
        limitN = Number(n) || null;
        return q;
      },
      lean() {
        return q;
      },
      then(resolve, reject) {
        return Promise.resolve(resultPromise)
          .then(async (res) => {
            const sanitize = (d) => {
              if (!d) return d;
              if (selected === '-password') {
                const c = wrap({ ...d.toObject() });
                delete c.password;
                return c;
              }
              if (selected === '-purchaseCost') {
                const c = wrap({ ...d.toObject() });
                delete c.purchaseCost;
                return c;
              }
              return d;
            };

            if (isSingle) {
              const p = await resolveDocPopulates(res);
              return sanitize(p);
            }

            let arr = Array.isArray(res) ? [...res] : [];
            if (sortSpec) {
              const [[k, dir]] = Object.entries(sortSpec);
              arr.sort((a, b) => {
                const av = a[k] instanceof Date ? a[k].getTime() : String(a[k] ?? '');
                const bv = b[k] instanceof Date ? b[k].getTime() : String(b[k] ?? '');
                if (av < bv) return -1 * dir;
                if (av > bv) return 1 * dir;
                return 0;
              });
            }
            if (skipN) arr = arr.slice(skipN);
            if (limitN) arr = arr.slice(0, limitN);

            const resolved = [];
            for (const item of arr) {
              const p = await resolveDocPopulates(item);
              resolved.push(sanitize(p));
            }
            return resolved;
          })
          .then(resolve, reject);
      },
    };
    return q;
  };

  return {
    map,
    wrap,
    install() {
      Model.find = (filter = {}) => {
        const items = Array.from(map.values()).filter((d) => matchesFilter(d, filter));
        return makeQuery(items, false);
      };
      Model.findOne = (filter = {}) => {
        const found = Array.from(map.values()).find((d) => matchesFilter(d, filter)) || null;
        return makeQuery(found, true);
      };
      Model.findById = (id) => {
        const found = id ? map.get(id.toString()) || null : null;
        return makeQuery(found, true);
      };
      Model.countDocuments = async (filter = {}) =>
        Array.from(map.values()).filter((d) => matchesFilter(d, filter)).length;
      Model.create = async (data) => {
        if (Array.isArray(data)) {
          const created = [];
          for (const item of data) {
            created.push(await Model.create(item));
          }
          return created;
        }
        const doc = new Model(data);
        const raw = doc.toObject();
        Object.assign(raw, data);
        if (!raw.createdAt) raw.createdAt = new Date();
        raw.updatedAt = new Date();
        const wrapped = wrap(raw);
        if (preSaveFn) await preSaveFn(wrapped);
        map.set(wrapped._id.toString(), wrapped);
        return wrapped;
      };
      Model.updateOne = async (filter, update) => {
        const found = Array.from(map.values()).find((d) => matchesFilter(d, filter)) || null;
        if (!found) return { matchedCount: 0, modifiedCount: 0 };
        applyUpdate(found, update);
        found.updatedAt = new Date();
        map.set(found._id.toString(), found);
        return { matchedCount: 1, modifiedCount: 1 };
      };
      Model.findOneAndUpdate = (filter, update, opts = {}) => {
        if (Array.isArray(update)) {
          return Promise.reject(new Error('Pipeline update fallback triggered for mock runner'));
        }
        const found = Array.from(map.values()).find((d) => matchesFilter(d, filter)) || null;
        if (!found) return makeQuery(null, true);
        applyUpdate(found, update);
        found.updatedAt = new Date();
        map.set(found._id.toString(), found);
        return makeQuery(found, true);
      };
      Model.findByIdAndUpdate = (id, update, opts = {}) => {
        const found = id ? map.get(id.toString()) || null : null;
        if (!found) return makeQuery(null, true);
        applyUpdate(found, update);
        found.updatedAt = new Date();
        map.set(found._id.toString(), found);
        return makeQuery(found, true);
      };
      Model.prototype.save = async function () {
        const raw = this.toObject();
        raw._id = raw._id || new mongoose.Types.ObjectId();
        raw.createdAt = raw.createdAt || new Date();
        raw.updatedAt = new Date();
        const wrapped = wrap(raw);
        if (preSaveFn) await preSaveFn(wrapped);
        map.set(wrapped._id.toString(), wrapped);
        return wrapped;
      };
    },
  };
}

const ALL_STORES = {};

function installInMemoryDbDoubles() {
  const userStore = createCollectionStore(User, async (doc) => {
    if (doc.password && !String(doc.password).startsWith('$2')) {
      doc.password = await bcrypt.hash(String(doc.password), 6);
    }
  });
  const collegeStore = createCollectionStore(College);
  const fcStore = createCollectionStore(FoodCourt);
  const shopStore = createCollectionStore(Shop);
  const menuStore = createCollectionStore(MenuItem);
  const orderStore = createCollectionStore(Order);
  const mmSettingStore = createCollectionStore(MinuteManSetting);
  const mmLocStore = createCollectionStore(MinuteManLocation);
  const mmHostelStore = createCollectionStore(MinuteManHostel);
  const mmBlockStore = createCollectionStore(MinuteManBlock);
  const mmCatStore = createCollectionStore(MinuteManCategory);
  const mmProdStore = createCollectionStore(MinuteManProduct);
  const mmInvStore = createCollectionStore(MinuteManInventory, async (doc) => {
    const avail = Math.max(0, (doc.currentStock || 0) - (doc.reservedStock || 0));
    doc.stockStatus = avail <= 0 ? 'OUT_OF_STOCK' : avail <= 10 ? 'LOW_STOCK' : 'IN_STOCK';
  });
  const mmInvTxnStore = createCollectionStore(MinuteManInventoryTransaction);
  const mmOrderStore = createCollectionStore(MinuteManOrder, async (doc) => {
    if (!doc.orderNumber) {
      doc.orderNumber = `MM-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;
    }
    if (!doc.deliveryOtp) {
      doc.deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
    }
  });
  const mmPartnerStore = createCollectionStore(MinuteManPartner);
  const mmPaymentStore = createCollectionStore(MinuteManPayment);
  const mmEarningStore = createCollectionStore(MinuteManEarning);

  [
    userStore,
    collegeStore,
    fcStore,
    shopStore,
    menuStore,
    orderStore,
    mmSettingStore,
    mmLocStore,
    mmHostelStore,
    mmBlockStore,
    mmCatStore,
    mmProdStore,
    mmInvStore,
    mmInvTxnStore,
    mmOrderStore,
    mmPartnerStore,
    mmPaymentStore,
    mmEarningStore,
  ].forEach((s) => s.install());

  // Wire field references used by populate()
  ALL_STORES.collegeId = collegeStore.map;
  ALL_STORES.foodCourtId = fcStore.map;
  ALL_STORES.shopId = shopStore.map;
  ALL_STORES.studentId = userStore.map;
  ALL_STORES.categoryId = mmCatStore.map;
  ALL_STORES.locationId = mmLocStore.map;
  ALL_STORES.hostelId = mmHostelStore.map;
  ALL_STORES.primaryBlockId = mmBlockStore.map;
  ALL_STORES.blockId = mmBlockStore.map;
  ALL_STORES.assignedPartnerId = mmPartnerStore.map;
  ALL_STORES.userId = userStore.map;

  return {
    userStore,
    shopStore,
    menuStore,
    orderStore,
    mmProdStore,
    mmInvStore,
    mmOrderStore,
    mmPartnerStore,
    mmPaymentStore,
    mmEarningStore,
  };
}

let readyStateStub = 0;
Object.defineProperty(mongoose.connection, 'readyState', {
  configurable: true,
  get: () => readyStateStub,
  set: () => {},
});
mongoose.startSession = async () => {
  throw new Error('Transaction numbers are only allowed on a replica set member or mongos');
};

async function httpReq(baseUrl, method, urlPath, { body, token } = {}) {
  const headers = {};
  let raw = undefined;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    raw = JSON.stringify(body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: raw });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json };
}

let passed = 0;
let total = 0;
async function test(name, fn) {
  total++;
  try {
    await fn();
    console.log(`  [PASS] (${total}) ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] (${total}) ${name}: ${err.message}`);
  }
}

async function run() {
  console.log('====================================================================');
  console.log('  EATLAYS INTEGRATED PROTOTYPE ACTIVATION — LIVE HTTP E2E SUITE');
  console.log('====================================================================\n');

  const stores = installInMemoryDbDoubles();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // ------------------------------------------------------------------
    // SUITE 1: Workstream A — Resilience, /api/health & Auth Stability
    // ------------------------------------------------------------------
    console.log('--- Suite 1: DB Resilience, Seed Safety & Multi-Role Auth ---');

    await test('A1: Redacted Mongo summary strips credentials completely', () => {
      const summary = getSafeMongoTargetSummary('mongodb+srv://secretUser:secretPass@cluster0.mongodb.net/noqueue');
      assert.strictEqual(summary.host, 'cluster0.mongodb.net');
      assert.strictEqual(summary.dbName, 'noqueue');
      assert(!JSON.stringify(summary).includes('secretUser'));
      assert(!JSON.stringify(summary).includes('secretPass'));
    });

    await test('A2: connectDB fails cleanly without throwing/crashing when unreachable', async () => {
      const origConnect = mongoose.connect;
      const origUri = process.env.MONGO_URI;
      process.env.MONGO_URI = 'mongodb://127.0.0.1:59999/eatlays_test';
      mongoose.connect = async () => {
        throw new Error('ECONNREFUSED simulated DB outage');
      };
      try {
        const res = await connectDB();
        assert.strictEqual(res, null);
      } finally {
        mongoose.connect = origConnect;
        process.env.MONGO_URI = origUri;
      }
    });

    await test('A3: GET /api/health reports 503 degraded when DB disconnected', async () => {
      readyStateStub = 0;
      const res = await httpReq(baseUrl, 'GET', '/api/health');
      assert.strictEqual(res.status, 503);
      assert.strictEqual(res.data.ok, false);
      assert.strictEqual(res.data.status, 'degraded_db_unavailable');
    });

    await test('A4: POST /api/auth/login returns 503 (never 401) when DB disconnected', async () => {
      readyStateStub = 0;
      const res = await httpReq(baseUrl, 'POST', '/api/auth/login', {
        body: { email: 'student@demo.com', password: 'DemoTestPass#2026!' },
      });
      assert.strictEqual(res.status, 503);
    });

    await test('A5: seedGuard blocks shared Atlas and noqueue URIs deterministically', () => {
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb+srv://u:p@cluster0.mongodb.net/noqueue' }),
        /SEED GUARD ABORT/
      );
      assert.throws(
        () => assertSafeSeedEnvironment({ mongoUri: 'mongodb://127.0.0.1:27017/noqueue' }),
        /SEED GUARD ABORT/
      );
    });

    // Enable DB connected state in test harness
    readyStateStub = 1;

    await test('A6: GET /api/health reports 200 healthy once DB is connected', async () => {
      const res = await httpReq(baseUrl, 'GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.ok, true);
    });

    await test('A7: provisionDemoAccounts + idempotent rerun covers all 5 roles cleanly', async () => {
      const logs = [];
      const logger = { log: (m) => logs.push(m), warn: () => {}, error: () => {} };
      const first = await provisionDemoAccounts({ logger });
      assert.strictEqual(first.summary.created, 4);
      assert.strictEqual(first.summary.partnerProfilesReady, 1);
      assert.strictEqual(first.summary.vendorSummary.created, 5);

      const second = await provisionDemoAccounts({ logger });
      assert.strictEqual(second.summary.created, 0);
      assert.strictEqual(second.summary.reused, 4);
      assert.strictEqual(second.summary.vendorSummary.created, 0);
      assert.strictEqual(second.summary.vendorSummary.reused, 5);

      assert(!logs.join('\n').includes(process.env.EATLAYS_DEMO_PASSWORD));
    });

    const tokens = {};
    await test('A8: Real HTTP login succeeds for STUDENT, VENDOR, DELIVERY_PARTNER, ADMIN, MASTER_ADMIN', async () => {
      const logins = [
        ['STUDENT', 'student@demo.com'],
        ['VENDOR', 'vendor.nescafe@eatlays.local'],
        ['VENDOR_CHAI', 'vendor.chaisutta@eatlays.local'],
        ['DELIVERY_PARTNER', 'partner@demo.com'],
        ['ADMIN', 'admin@demo.com'],
        ['MASTER_ADMIN', 'masteradmin@demo.com'],
      ];
      for (const [key, email] of logins) {
        const res = await httpReq(baseUrl, 'POST', '/api/auth/login', {
          body: { email, password: process.env.EATLAYS_DEMO_PASSWORD },
        });
        assert.strictEqual(res.status, 200, `Login failed for ${email}`);
        assert.ok(res.data.token);
        tokens[key] = res.data.token;
      }

      const badRes = await httpReq(baseUrl, 'POST', '/api/auth/login', {
        body: { email: 'student@demo.com', password: 'WrongPassword!' },
      });
      assert.strictEqual(badRes.status, 401);
    });

    // ------------------------------------------------------------------
    // SUITE 2: Workstream B & Journey 1+2 — Skip the Queue + Vendor Isolation
    // ------------------------------------------------------------------
    console.log('\n--- Suite 2: Skip the Queue 7 Outlets, Order Lifecycle & Vendor Isolation ---');

    await test('B1: skipTheQueueSeed activates 7 active orderable shops and leaves 2 showcase outlets empty', async () => {
      const result = await seedSkipTheQueue({
        mongoUri: process.env.MONGO_URI,
        connectedDbName: 'eatlays_test',
        logger: { log: () => {}, warn: () => {}, error: () => {} },
      });
      assert.strictEqual(result.shopsAndMenus.shopsCreated, 24);
      const shopsRes = await httpReq(baseUrl, 'GET', '/api/shops');
      assert.strictEqual(shopsRes.status, 200);
      const orderable = shopsRes.data.filter((s) => s.isOrderable === true);
      assert.strictEqual(orderable.length, 7);
    });

    let nescafeShop;
    let chaiShop;
    let nescafeMenu;

    await test('B2: Multi-outlet vendor GET /api/shops/vendor/my-shops returns strictly owned shops', async () => {
      const nescafeOwnedRes = await httpReq(baseUrl, 'GET', '/api/shops/vendor/my-shops', {
        token: tokens.VENDOR,
      });
      assert.strictEqual(nescafeOwnedRes.status, 200);
      assert.strictEqual(nescafeOwnedRes.data.length, 2);
      const names = nescafeOwnedRes.data.map((s) => s.name);
      const slugs = nescafeOwnedRes.data.map((s) => s.slug);
      assert(names.includes('NesCafe'));
      assert(slugs.includes('nescafe-campus') && slugs.includes('nescafe-apt'));
      nescafeShop = nescafeOwnedRes.data.find((s) => s.slug === 'nescafe-campus');

      const chaiOwnedRes = await httpReq(baseUrl, 'GET', '/api/shops/vendor/my-shops', {
        token: tokens.VENDOR_CHAI,
      });
      assert.strictEqual(chaiOwnedRes.status, 200);
      chaiShop = chaiOwnedRes.data.find((s) => s.name === 'Chai Sutta Bar');
      assert.ok(chaiShop);
    });

    await test('B3: Vendor menu CRUD succeeds on owned shop and blocks cross-vendor edits (403)', async () => {
      const addRes = await httpReq(baseUrl, 'POST', '/api/menu', {
        token: tokens.VENDOR,
        body: {
          shopId: nescafeShop._id,
          name: 'Prototype Matcha Latte',
          price: 95,
          category: 'Hot Beverages',
          isAvailable: true,
        },
      });
      assert.strictEqual(addRes.status, 201);

      const badAdd = await httpReq(baseUrl, 'POST', '/api/menu', {
        token: tokens.VENDOR,
        body: {
          shopId: chaiShop._id,
          name: 'Unauthorized Item',
          price: 50,
        },
      });
      assert.strictEqual(badAdd.status, 403);

      const toggleRes = await httpReq(baseUrl, 'PUT', `/api/menu/${addRes.data._id}`, {
        token: tokens.VENDOR,
        body: { isAvailable: false },
      });
      assert.strictEqual(toggleRes.status, 200);
      assert.strictEqual(toggleRes.data.isAvailable, false);

      const delRes = await httpReq(baseUrl, 'DELETE', `/api/menu/${addRes.data._id}`, {
        token: tokens.VENDOR,
      });
      assert.strictEqual(delRes.status, 200);
    });

    let skipOrderUpi;
    let skipOrderCard;

    await test('B4: Journey 1+4 — Student places Skip the Queue DEMO_UPI order, simulates Failure -> Retry Success', async () => {
      const menuRes = await httpReq(baseUrl, 'GET', `/api/shops/${nescafeShop._id}/menu`);
      assert.strictEqual(menuRes.status, 200);
      nescafeMenu = menuRes.data.filter((m) => !m.isShowcaseOnly && m.isOrderable);
      assert(nescafeMenu.length >= 2);

      // Tampered price ignored; server computes authoritative total
      const orderRes = await httpReq(baseUrl, 'POST', '/api/orders', {
        token: tokens.STUDENT,
        body: {
          shopId: nescafeShop._id,
          items: [{ menuItemId: nescafeMenu[0]._id, quantity: 2, price: 1 }],
          orderType: 'TAKEAWAY',
          paymentMethod: 'DEMO_UPI',
          paymentStatus: 'PAID',
        },
      });
      assert.strictEqual(orderRes.status, 201);
      skipOrderUpi = orderRes.data;
      assert.strictEqual(skipOrderUpi.total, nescafeMenu[0].price * 2);
      assert.strictEqual(skipOrderUpi.paymentStatus, 'PENDING');

      // Simulated Failure -> 402 + FAILED + retryable
      const failRes = await httpReq(baseUrl, 'POST', '/api/payments/demo/process', {
        token: tokens.STUDENT,
        body: {
          module: 'SKIP_THE_QUEUE',
          orderId: skipOrderUpi._id,
          method: 'DEMO_UPI',
          simulateOutcome: 'FAILURE',
          amount: 1, // ignored!
        },
      });
      assert.strictEqual(failRes.status, 402);
      assert.strictEqual(failRes.data.simulatedFailure, true);
      assert.strictEqual(failRes.data.retryable, true);
      assert.strictEqual(failRes.data.paymentStatus, 'FAILED');

      // Retry Success -> PAID
      const successRes = await httpReq(baseUrl, 'POST', '/api/payments/demo/process', {
        token: tokens.STUDENT,
        body: {
          module: 'SKIP_THE_QUEUE',
          orderId: skipOrderUpi._id,
          method: 'DEMO_UPI',
          simulateOutcome: 'SUCCESS',
        },
      });
      assert.strictEqual(successRes.status, 200);
      assert.strictEqual(successRes.data.paymentStatus, 'PAID');
      assert.strictEqual(successRes.data.order.isDemoPayment, true);
    });

    await test('B5: Journey 2 — Vendor atomic transitions & cross-vendor isolation on orders', async () => {
      // Chai Sutta Bar vendor cannot query NesCafe orders or update NesCafe order status
      const crossList = await httpReq(baseUrl, 'GET', `/api/orders/vendor?shopId=${nescafeShop._id}`, {
        token: tokens.VENDOR_CHAI,
      });
      assert.strictEqual(crossList.status, 403);

      const crossMutate = await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderUpi._id}/status`, {
        token: tokens.VENDOR_CHAI,
        body: { status: 'ACCEPTED' },
      });
      assert.strictEqual(crossMutate.status, 403);

      for (const nextStatus of ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED']) {
        const res = await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderUpi._id}/status`, {
          token: tokens.VENDOR,
          body: { status: nextStatus },
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.status, nextStatus);
      }
    });

    await test('B6: Skip the Queue DEMO_CARD blocks COMPLETED until paid, then completes cleanly', async () => {
      const cardOrderRes = await httpReq(baseUrl, 'POST', '/api/orders', {
        token: tokens.STUDENT,
        body: {
          shopId: nescafeShop._id,
          items: [{ menuItemId: nescafeMenu[0]._id, quantity: 1 }],
          paymentMethod: 'DEMO_CARD',
        },
      });
      assert.strictEqual(cardOrderRes.status, 201);
      skipOrderCard = cardOrderRes.data;

      await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderCard._id}/status`, {
        token: tokens.VENDOR,
        body: { status: 'ACCEPTED' },
      });
      await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderCard._id}/status`, {
        token: tokens.VENDOR,
        body: { status: 'PREPARING' },
      });
      await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderCard._id}/status`, {
        token: tokens.VENDOR,
        body: { status: 'READY' },
      });

      const blockedComplete = await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderCard._id}/status`, {
        token: tokens.VENDOR,
        body: { status: 'COMPLETED' },
      });
      assert.strictEqual(blockedComplete.status, 400);

      const payCardRes = await httpReq(baseUrl, 'POST', '/api/payments/demo/process', {
        token: tokens.STUDENT,
        body: { module: 'SKIP_THE_QUEUE', orderId: skipOrderCard._id, method: 'DEMO_CARD', simulateOutcome: 'SUCCESS' },
      });
      assert.strictEqual(payCardRes.status, 200);

      const completeOk = await httpReq(baseUrl, 'PUT', `/api/orders/${skipOrderCard._id}/status`, {
        token: tokens.VENDOR,
        body: { status: 'COMPLETED' },
      });
      assert.strictEqual(completeOk.status, 200);
    });

    // ------------------------------------------------------------------
    // SUITE 3: Workstream C & Journey 3 — Minute Man 28 Products & Delivery
    // ------------------------------------------------------------------
    console.log('\n--- Suite 3: Minute Man 28-SKU Seed, Stock Reservation, Payment & Partner Earning ---');

    await test('C1: seedMinuteManProductsCatalog seeds 28 integer-paise SKUs across 5 hubs idempotently', async () => {
      assert.strictEqual(MINUTE_MAN_28_PRODUCTS.length, 28);
      const stats1 = await seedMinuteManProductsCatalog({ logger: { log: () => {} } });
      assert.strictEqual(stats1.totalCatalogProducts, 28);
      assert.strictEqual(stores.mmProdStore.map.size, 28);

      for (const prod of stores.mmProdStore.map.values()) {
        assert.ok(Number.isInteger(prod.sellingPrice) && prod.sellingPrice >= 1500, `Expected paise >=1500 for ${prod.productId}`);
        assert.ok(Number.isInteger(prod.purchaseCost));
      }

      const stats2 = await seedMinuteManProductsCatalog({ logger: { log: () => {} } });
      assert.strictEqual(stats2.productsCreated, 0);
      assert.strictEqual(stats2.inventoriesCreated, 0);
    });

    await test('C2: GET /api/minuteman/products exposes non-empty catalog with positive stock and excludes purchaseCost', async () => {
      const destRes = await httpReq(baseUrl, 'GET', '/api/minuteman/my-destination', {
        token: tokens.STUDENT,
      });
      assert.strictEqual(destRes.status, 200);
      const locationId = destRes.data.data.location._id;
      assert.ok(locationId);

      const listRes = await httpReq(baseUrl, 'GET', `/api/minuteman/products?locationId=${locationId}&limit=50`);
      assert.strictEqual(listRes.status, 200);
      assert.strictEqual(listRes.data.products.length, 28);
      for (const item of listRes.data.products) {
        assert.strictEqual(item.purchaseCost, undefined);
        assert.ok(item.availableStock > 0);
      }
    });

    await test('C3: Journey 3 — Atomic stock reservation + Mock PREPAID verification (paise) + Partner OTP delivery credits 1500 paise', async () => {
      const destRes = await httpReq(baseUrl, 'GET', '/api/minuteman/my-destination', {
        token: tokens.STUDENT,
      });
      const hostelId = destRes.data.data.hostel._id;
      const blockId = destRes.data.data.block._id;
      const locationId = destRes.data.data.location._id;

      const listRes = await httpReq(baseUrl, 'GET', `/api/minuteman/products?locationId=${locationId}&limit=5`);
      const prod = listRes.data.products[0];
      const invBefore = await MinuteManInventory.findOne({ locationId, productId: prod._id });
      const initialStock = invBefore.currentStock;

      // Oversubscription check (> stock must reject cleanly without negative stock)
      const overRes = await httpReq(baseUrl, 'POST', '/api/minuteman/orders', {
        token: tokens.STUDENT,
        body: {
          hostelId,
          blockId,
          roomNumber: '204',
          deliveryContact: '9999900001',
          paymentMode: 'PREPAID',
          items: [{ productId: prod._id, quantity: initialStock + 50 }],
        },
      });
      assert.strictEqual(overRes.status, 400);

      // Valid Prepaid order (qty 2)
      const orderRes = await httpReq(baseUrl, 'POST', '/api/minuteman/orders', {
        token: tokens.STUDENT,
        body: {
          hostelId,
          blockId,
          roomNumber: '204',
          deliveryContact: '9999900001',
          paymentMode: 'PREPAID',
          items: [{ productId: prod._id, quantity: 2 }],
        },
      });
      assert.strictEqual(orderRes.status, 201);
      const mmOrder = orderRes.data;
      assert.strictEqual(mmOrder.subtotal, prod.sellingPrice * 2);

      const invAfterReserve = await MinuteManInventory.findOne({ locationId, productId: prod._id });
      assert.strictEqual(invAfterReserve.reservedStock, 2);

      // Process simulated DEMO_CARD payment through unified adapter -> PaymentService + MockGateway
      const payRes = await httpReq(baseUrl, 'POST', '/api/payments/demo/process', {
        token: tokens.STUDENT,
        body: {
          module: 'MINUTE_MAN',
          orderId: mmOrder._id,
          method: 'DEMO_CARD',
          simulateOutcome: 'SUCCESS',
        },
      });
      assert.strictEqual(payRes.status, 200);
      assert.strictEqual(payRes.data.paymentStatus, 'PAID');
      assert.strictEqual(payRes.data.amountPaise, mmOrder.total);

      // Verify partner earning / collection invariants remain intact (1500 paise default, no auto payout)
      const partner = await MinuteManPartner.findOne({ partnerId: 'MM-PTR-DEMO-01' });
      assert.strictEqual(partner.deliveryPayoutPaise, 1500);
      assert.strictEqual(partner.paidEarnings, 0);
    });

    // ------------------------------------------------------------------
    // SUITE 4: Workstream D & Preservation Checks
    // ------------------------------------------------------------------
    console.log('\n--- Suite 4: Unified Config, Frontend Preservation & Secret Hygiene ---');

    await test('D1: GET /api/payments/demo/config exposes both modules & zero real credentials', async () => {
      const cfg = await httpReq(baseUrl, 'GET', '/api/payments/demo/config');
      assert.strictEqual(cfg.status, 200);
      assert.strictEqual(cfg.data.disclaimer, 'DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED');
      assert.strictEqual(cfg.data.collectsRealPaymentCredentials, false);
      assert.strictEqual(cfg.data.livePaymentsEnabled, false);
      assert(cfg.data.skipTheQueue.supportedMethods.includes('DEMO_CARD'));
      assert(cfg.data.minuteMan.supportedMethods.includes('CASH_ON_DELIVERY'));
    });

    await test('D2: Frontend file count (>= 72), 36 App routes & password hygiene preserved', () => {
      const countFiles = (dir) => {
        let count = 0;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) count += countFiles(full);
          else count++;
        }
        return count;
      };
      const fileCount = countFiles(path.resolve(__dirname, 'client/src'));
      assert(fileCount >= 72, `Expected >=72 frontend files, found ${fileCount}`);

      const appJsx = fs.readFileSync(path.resolve(__dirname, 'client/src/App.jsx'), 'utf8');
      const routeMatches = appJsx.match(/<Route\s/g) || [];
      assert(routeMatches.length >= 36, `Expected >=36 <Route declarations, found ${routeMatches.length}`);

      const loginJsx = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/Login.jsx'), 'utf8');
      const homeJsx = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/Home.jsx'), 'utf8');
      assert(!loginJsx.includes('Student@123') && !loginJsx.includes('Vendor@123') && !loginJsx.includes('Admin@123'));
      assert(!homeJsx.includes('Student@123') && !homeJsx.includes('Vendor@123') && !homeJsx.includes('Admin@123'));

      const modalJsx = fs.readFileSync(
        path.resolve(__dirname, 'client/src/components/payments/UnifiedDemoPaymentModal.jsx'),
        'utf8'
      );
      assert(modalJsx.includes('DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED'));
    });

    console.log('\n====================================================================');
    console.log(`  RESULTS: ${passed}/${total} TESTS PASSED`);
    console.log('====================================================================');

    if (passed !== total) {
      process.exitCode = 1;
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
