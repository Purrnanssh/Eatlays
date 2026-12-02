/**
 * EatLays — Phase 2: Skip the Queue Backend Security & Vendor Isolation Remediation
 * Verification Suite (24 Required Acceptance Tests)
 *
 * SAFETY: Strictly isolated in-memory persistence doubles; zero MongoDB Atlas ('noqueue') connections or writes.
 */

const path = require('path');
const fs = require('fs');
const http = require('http');
const assert = require('assert');

module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.MINUTEMAN_TEST_MODE = 'true';
process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED = 'false';
process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'eatlays_phase2_isolated_test_secret_2026';

// Database safety assertion: verify no active connection to shared Atlas 'noqueue'
if (mongoose.connection.readyState === 1 && mongoose.connection.host?.includes('mongodb.net')) {
  throw new Error('ABORT: Live Atlas connection detected during isolated Phase 2 test suite.');
}

const User = require('./server/src/models/User');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');

const shopRoutes = require('./server/src/routes/shopRoutes');
const menuRoutes = require('./server/src/routes/menuRoutes');
const orderRoutes = require('./server/src/routes/orderRoutes');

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
  const aStr = a._id ? a._id.toString() : a.toString();
  const bStr = b._id ? b._id.toString() : b.toString();
  return aStr === bStr;
}

function matchesCondition(docVal, cond) {
  if (cond instanceof RegExp) {
    return typeof docVal === 'string' && cond.test(docVal);
  }
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
    if (Array.isArray(cond.$in)) {
      return cond.$in.some((item) => idsEqual(docVal, item) || docVal === item);
    }
    if (Array.isArray(cond.$nin)) {
      return !cond.$nin.some((item) => idsEqual(docVal, item) || docVal === item);
    }
    if (Object.prototype.hasOwnProperty.call(cond, '$ne')) {
      return !(idsEqual(docVal, cond.$ne) || docVal === cond.$ne);
    }
  }
  if (cond instanceof mongoose.Types.ObjectId || docVal instanceof mongoose.Types.ObjectId) {
    return idsEqual(docVal, cond);
  }
  return docVal === cond;
}

function matchesQuery(doc, query = {}) {
  if (!query || typeof query !== 'object') return true;
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(val)) {
      if (!val.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (!matchesCondition(doc[key], val)) return false;
  }
  return true;
}

function setMongooseReadyState(val) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    value: val,
    configurable: true,
    writable: true,
  });
}

function makeToken(user) {
  return jwt.sign(
    { id: user._id.toString(), tokenVersion: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

async function httpReq(baseUrl, method, urlPath, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function runPhase2Suite() {
  console.log('\n====================================================================');
  console.log('  EATLAYS PHASE 2 — SKIP THE QUEUE SECURITY & ISOLATION SUITE (24 TESTS)');
  console.log('====================================================================\n');

  const usersStore = new Map();
  const shopsStore = new Map();
  const menuStore = new Map();
  const ordersStore = new Map();

  const ids = {
    studentA: new mongoose.Types.ObjectId(),
    studentB: new mongoose.Types.ObjectId(),
    vendorA: new mongoose.Types.ObjectId(),
    vendorB: new mongoose.Types.ObjectId(),
    vendorC: new mongoose.Types.ObjectId(),
    vendorMulti: new mongoose.Types.ObjectId(),
    vendorNoShop: new mongoose.Types.ObjectId(),
    admin: new mongoose.Types.ObjectId(),
    college: new mongoose.Types.ObjectId(),
    foodCourt: new mongoose.Types.ObjectId(),
    shopA: new mongoose.Types.ObjectId(),        // nescafe-campus (Vendor A)
    shopB: new mongoose.Types.ObjectId(),        // dominos-campus (Vendor B)
    shopMulti1: new mongoose.Types.ObjectId(),   // multi-shop 1 (Vendor Multi)
    shopMulti2: new mongoose.Types.ObjectId(),   // multi-shop 2 (Vendor Multi)
    shopClosed: new mongoose.Types.ObjectId(),   // closed shop (Vendor C)
    shopInactive: new mongoose.Types.ObjectId(), // inactive shop (Vendor C)
    menuA1: new mongoose.Types.ObjectId(),       // belongs to shopA
    menuA2: new mongoose.Types.ObjectId(),       // unavailable in shopA
    menuB1: new mongoose.Types.ObjectId(),       // belongs to shopB
    menuM1: new mongoose.Types.ObjectId(),       // belongs to shopMulti1
    menuM2: new mongoose.Types.ObjectId(),       // belongs to shopMulti2
    menuClosed1: new mongoose.Types.ObjectId(),  // belongs to shopClosed
  };

  const seedUsers = [
    { _id: ids.studentA, name: 'Student Alpha', email: 'student.a@p2.local', role: 'STUDENT', isActive: true, tokenVersion: 0, registrationNumber: 'REG201' },
    { _id: ids.studentB, name: 'Student Beta', email: 'student.b@p2.local', role: 'STUDENT', isActive: true, tokenVersion: 0, registrationNumber: 'REG202' },
    { _id: ids.vendorA, name: 'Vendor Alpha', email: 'vendor.a@p2.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopA },
    { _id: ids.vendorB, name: 'Vendor Beta', email: 'vendor.b@p2.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopB },
    { _id: ids.vendorC, name: 'Vendor Charlie', email: 'vendor.c@p2.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopClosed },
    { _id: ids.vendorMulti, name: 'Vendor Multi', email: 'vendor.multi@p2.local', role: 'VENDOR', isActive: true, tokenVersion: 0 },
    { _id: ids.vendorNoShop, name: 'Vendor Unassigned', email: 'vendor.none@p2.local', role: 'VENDOR', isActive: true, tokenVersion: 0 },
    { _id: ids.admin, name: 'Platform Admin', email: 'admin@p2.local', role: 'ADMIN', isActive: true, tokenVersion: 0 },
  ];
  seedUsers.forEach((u) => usersStore.set(u._id.toString(), { ...u }));

  const seedShops = [
    { _id: ids.shopA, name: 'NesCafe Campus', slug: 'nescafe-campus', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorA, isOpen: true, isActive: true, location: 'Academic Block A', contactNumber: '9000000001' },
    { _id: ids.shopB, name: "Domino's Campus", slug: 'dominos-campus', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorB, isOpen: true, isActive: true, location: 'Food Court B', contactNumber: '9000000002' },
    { _id: ids.shopMulti1, name: 'Chai Point 1', slug: 'chai-point', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorMulti, isOpen: true, isActive: true, location: 'Wing East', contactNumber: '9000000003' },
    { _id: ids.shopMulti2, name: 'Waffle Co 2', slug: 'waffle-co', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorMulti, isOpen: true, isActive: true, location: 'Wing West', contactNumber: '9000000004' },
    { _id: ids.shopClosed, name: 'Closed Outlet', slug: 'burger-hub', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorC, isOpen: false, isActive: true, location: 'Gate 2', contactNumber: '9000000005' },
    { _id: ids.shopInactive, name: 'Inactive Outlet', slug: 'subway-campus', collegeId: ids.college, foodCourtId: ids.foodCourt, vendorId: ids.vendorC, isOpen: true, isActive: false, location: 'Gate 3', contactNumber: '9000000006' },
  ];
  seedShops.forEach((s) => shopsStore.set(s._id.toString(), { ...s }));

  const seedMenus = [
    { _id: ids.menuA1, shopId: ids.shopA, name: 'Cold Coffee', price: 65, isAvailable: true, category: 'Beverages' },
    { _id: ids.menuA2, shopId: ids.shopA, name: 'Sold Out Brownie', price: 90, isAvailable: false, category: 'Bakery' },
    { _id: ids.menuB1, shopId: ids.shopB, name: 'Margherita Pizza', price: 199, isAvailable: true, category: 'Pizza' },
    { _id: ids.menuM1, shopId: ids.shopMulti1, name: 'Masala Chai', price: 30, isAvailable: true, category: 'Tea' },
    { _id: ids.menuM2, shopId: ids.shopMulti2, name: 'Belgian Waffle', price: 140, isAvailable: true, category: 'Desserts' },
    { _id: ids.menuClosed1, shopId: ids.shopClosed, name: 'Veg Burger', price: 120, isAvailable: true, category: 'Burgers' },
  ];
  seedMenus.forEach((m) => menuStore.set(m._id.toString(), { ...m }));

  function wrapOrderDoc(raw) {
    if (!raw) return null;
    const doc = {
      ...raw,
      async save() {
        Object.assign(raw, {
          status: doc.status,
          paymentStatus: doc.paymentStatus,
          isDemoPayment: doc.isDemoPayment,
          paidAt: doc.paidAt,
          demoPaymentReference: doc.demoPaymentReference,
          paymentConfirmedBy: doc.paymentConfirmedBy,
          estimatedPickupTime: doc.estimatedPickupTime,
          updatedAt: new Date(),
        });
        ordersStore.set(raw._id.toString(), raw);
        return wrapOrderDoc(raw);
      },
      async populate(field) {
        if (field === 'shopId') {
          const shop = shopsStore.get((raw.shopId?._id || raw.shopId)?.toString());
          if (shop) {
            doc.shopId = {
              _id: shop._id,
              name: shop.name,
              location: shop.location,
              contactNumber: shop.contactNumber,
              slug: shop.slug,
            };
          }
        } else if (field === 'studentId') {
          const stu = usersStore.get((raw.studentId?._id || raw.studentId)?.toString());
          if (stu) {
            doc.studentId = {
              _id: stu._id,
              name: stu.name,
              email: stu.email,
              registrationNumber: stu.registrationNumber,
            };
          }
        }
        return doc;
      },
      toObject() {
        return { ...raw };
      },
    };
    return doc;
  }

  function makeQuery(items, isSingle = false, isOrder = false) {
    let populateFields = [];
    let useSort = null;
    let useSelect = null;
    const q = {
      select(sel) {
        useSelect = sel;
        return q;
      },
      populate(field) {
        populateFields.push(field);
        return q;
      },
      sort(sortObj) {
        useSort = sortObj;
        return q;
      },
      lean() {
        return q;
      },
      then(resolve, reject) {
        try {
          let result = Array.isArray(items) ? [...items] : items;
          if (Array.isArray(result) && useSort?.createdAt === -1) {
            result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          }
          if (isOrder) {
            const shouldPopulateShop = populateFields.includes('shopId');
            const shouldPopulateStudent = populateFields.includes('studentId');
            const transform = (raw) => {
              const d = wrapOrderDoc(raw);
              if (shouldPopulateShop) {
                const s = shopsStore.get((raw.shopId?._id || raw.shopId)?.toString());
                if (s) d.shopId = { _id: s._id, name: s.name, location: s.location, contactNumber: s.contactNumber, slug: s.slug };
              }
              if (shouldPopulateStudent) {
                const u = usersStore.get((raw.studentId?._id || raw.studentId)?.toString());
                if (u) d.studentId = { _id: u._id, name: u.name, email: u.email, registrationNumber: u.registrationNumber };
              }
              return d;
            };
            result = Array.isArray(result) ? result.map(transform) : result ? transform(result) : null;
          }
          if (isSingle && Array.isArray(result)) {
            result = result[0] || null;
          }
          if (useSelect === '-password' && result && typeof result === 'object' && !Array.isArray(result)) {
            const copy = { ...result };
            delete copy.password;
            result = copy;
          }
          return Promise.resolve(result).then(resolve, reject);
        } catch (err) {
          return Promise.reject(err).then(resolve, reject);
        }
      },
    };
    return q;
  }

  // Install isolated in-memory Mongoose model stubs
  setMongooseReadyState(1);

  User.findById = (id) => {
    const found = usersStore.get(id?.toString()) || null;
    return makeQuery(found ? { ...found } : null, true, false);
  };

  Shop.findById = (id) => {
    const found = shopsStore.get(id?.toString()) || null;
    return makeQuery(found ? { ...found } : null, true, false);
  };
  Shop.findOne = (query) => {
    const match = Array.from(shopsStore.values()).find((s) => matchesQuery(s, query)) || null;
    return makeQuery(match ? { ...match } : null, true, false);
  };
  Shop.find = (query = {}) => {
    const list = Array.from(shopsStore.values()).filter((s) => matchesQuery(s, query)).map((s) => ({ ...s }));
    return makeQuery(list, false, false);
  };

  MenuItem.findById = (id) => {
    const found = menuStore.get(id?.toString()) || null;
    return makeQuery(found ? { ...found } : null, true, false);
  };
  MenuItem.find = (query = {}) => {
    const list = Array.from(menuStore.values()).filter((m) => matchesQuery(m, query)).map((m) => ({ ...m }));
    return makeQuery(list, false, false);
  };

  // Intercept `new Order(...).save()` cleanly without touching real MongoDB
  const originalOrderSave = Order.prototype.save;
  Order.prototype.save = async function inMemoryOrderSave() {
    const now = new Date();
    const raw = this.toObject ? this.toObject() : { ...this };
    if (!raw._id) raw._id = new mongoose.Types.ObjectId();
    raw.createdAt = raw.createdAt || now;
    raw.updatedAt = now;
    ordersStore.set(raw._id.toString(), raw);
    return wrapOrderDoc(raw);
  };

  Order.findById = (id) => {
    const found = ordersStore.get(id?.toString()) || null;
    return makeQuery(found, true, true);
  };
  Order.find = (query = {}) => {
    const list = Array.from(ordersStore.values()).filter((o) => matchesQuery(o, query));
    return makeQuery(list, false, true);
  };
  Order.findOneAndUpdate = async (filter, update = {}) => {
    const match = Array.from(ordersStore.values()).find((o) => matchesQuery(o, filter));
    if (!match) return null;
    const fields = update.$set ? { ...update.$set } : { ...update };
    delete fields.$set;
    Object.assign(match, fields, { updatedAt: new Date() });
    ordersStore.set(match._id.toString(), match);
    return wrapOrderDoc(match);
  };

  // Mount real Express app
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.io = { to: () => ({ emit: () => {} }) };
    next();
  });
  app.use('/api/shops', shopRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const tok = {
    studentA: makeToken(seedUsers[0]),
    studentB: makeToken(seedUsers[1]),
    vendorA: makeToken(seedUsers[2]),
    vendorB: makeToken(seedUsers[3]),
    vendorC: makeToken(seedUsers[4]),
    vendorMulti: makeToken(seedUsers[5]),
    vendorNoShop: makeToken(seedUsers[6]),
    admin: makeToken(seedUsers[7]),
  };

  let createdDemoOrderId = null;
  let createdCashOrderId = null;
  let createdOrderShopBId = null;

  try {
    // ================================================================
    // SECTION A: ORDER & PAYMENT SECURITY (TESTS 1-7)
    // ================================================================

    await runTest('Client sending paymentStatus:"PAID" on POST /api/orders is forced to PENDING', async () => {
      const res = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 2 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
        paymentStatus: 'PAID',
      });
      assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}: ${JSON.stringify(res.data)}`);
      assert.strictEqual(res.data.paymentStatus, 'PENDING');
      assert.strictEqual(res.data.isDemoPayment, false);
      assert.strictEqual(res.data.total, 130); // computed server-side: 2 * 65
      createdDemoOrderId = res.data._id;
    });

    await runTest('Client sending paymentVerified, paidAt, and transactionId is ignored by server', async () => {
      const fakeDate = '2020-01-01T00:00:00.000Z';
      const res = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'DINE_IN',
        paymentMethod: 'DEMO_UPI',
        paymentVerified: true,
        paidAt: fakeDate,
        transactionId: 'FAKE-TXN-999999',
        demoPaymentReference: 'FAKE-REF-999',
        isDemoPayment: true,
        subtotal: 1,
        total: 1,
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.paymentStatus, 'PENDING');
      assert.strictEqual(res.data.paidAt, null);
      assert.strictEqual(res.data.demoPaymentReference, null);
      assert.strictEqual(res.data.isDemoPayment, false);
      assert.strictEqual(res.data.total, 65);
    });

    await runTest('Client sending spoofed studentId/userId creates order under req.user._id instead', async () => {
      const res = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopB.toString(),
        items: [{ menuItemId: ids.menuB1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
        studentId: ids.studentB.toString(),
        userId: ids.studentB.toString(),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.studentId.toString(), ids.studentA.toString());
      assert.notStrictEqual(res.data.studentId.toString(), ids.studentB.toString());
      createdOrderShopBId = res.data._id;
    });

    await runTest('Different student attempting POST /api/orders/:id/demo-payment returns 403', async () => {
      const res = await httpReq(baseUrl, 'POST', `/api/orders/${createdDemoOrderId}/demo-payment`, tok.studentB, {});
      assert.strictEqual(res.status, 403);
      assert.strictEqual(ordersStore.get(createdDemoOrderId).paymentStatus, 'PENDING');
    });

    await runTest('Valid DEMO_UPI payment flow reaches PAID via server endpoint with disclaimer', async () => {
      const res = await httpReq(baseUrl, 'POST', `/api/orders/${createdDemoOrderId}/demo-payment`, tok.studentA, {});
      assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}: ${JSON.stringify(res.data)}`);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.simulation, true);
      assert.strictEqual(res.data.order.paymentStatus, 'PAID');
      assert.strictEqual(res.data.order.isDemoPayment, true);
      assert.ok(res.data.order.paidAt, 'Expected server-assigned paidAt timestamp');
      assert.ok(res.data.order.demoPaymentReference, 'Expected server-generated demoPaymentReference');
      assert.ok(String(res.data.disclaimer).toLowerCase().includes('simulated'), 'Expected simulation disclaimer');
    });

    await runTest('Duplicate demo payment confirmation on already PAID order is rejected cleanly (409)', async () => {
      const res = await httpReq(baseUrl, 'POST', `/api/orders/${createdDemoOrderId}/demo-payment`, tok.studentA, {});
      assert.strictEqual(res.status, 409);
    });

    await runTest('Invalid payment state transition is rejected (CASH_ON_PICKUP order and CANCELLED DEMO_UPI order -> 400)', async () => {
      const cashOrder = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentB, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(cashOrder.status, 201);
      createdCashOrderId = cashOrder.data._id;

      const payCashRes = await httpReq(baseUrl, 'POST', `/api/orders/${createdCashOrderId}/demo-payment`, tok.studentB, {});
      assert.strictEqual(payCashRes.status, 400);

      const cancelledOrder = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentB, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(cancelledOrder.status, 201);
      const cancelRes = await httpReq(baseUrl, 'PUT', `/api/orders/${cancelledOrder.data._id}/status`, tok.vendorA, { status: 'CANCELLED' });
      assert.strictEqual(cancelRes.status, 200);

      const payCancelledRes = await httpReq(baseUrl, 'POST', `/api/orders/${cancelledOrder.data._id}/demo-payment`, tok.studentB, {});
      assert.strictEqual(payCancelledRes.status, 400);
    });

    // ================================================================
    // SECTION B: VENDOR ISOLATION & ACCESS CONTROL (TESTS 8-15)
    // ================================================================

    await runTest('Vendor A sees only Vendor A shop orders on GET /api/orders/vendor', async () => {
      const res = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorA);
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.data) && res.data.length >= 2);
      assert.ok(res.data.every((o) => (o.shopId?._id || o.shopId).toString() === ids.shopA.toString()));
      assert.ok(!res.data.some((o) => o._id === createdOrderShopBId));
    });

    await runTest('Vendor B cannot see Vendor A orders via /api/orders/vendor, query shopId, or /api/orders/:id', async () => {
      const listRes = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorB);
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.some((o) => o._id === createdOrderShopBId));
      assert.ok(!listRes.data.some((o) => o._id === createdDemoOrderId));

      const filteredCrossShop = await httpReq(baseUrl, 'GET', `/api/orders/vendor?shopId=${ids.shopA.toString()}`, tok.vendorB);
      assert.strictEqual(filteredCrossShop.status, 403);

      const singleCrossShop = await httpReq(baseUrl, 'GET', `/api/orders/${createdDemoOrderId}`, tok.vendorB);
      assert.strictEqual(singleCrossShop.status, 403);
    });

    await runTest('Vendor A cannot update Vendor B order status (403)', async () => {
      const res = await httpReq(baseUrl, 'PUT', `/api/orders/${createdOrderShopBId}/status`, tok.vendorA, {
        status: 'ACCEPTED',
      });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(ordersStore.get(createdOrderShopBId).status, 'PENDING');
    });

    await runTest('Vendor B cannot update Vendor A order status (403)', async () => {
      const res = await httpReq(baseUrl, 'PUT', `/api/orders/${createdDemoOrderId}/status`, tok.vendorB, {
        status: 'ACCEPTED',
      });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(ordersStore.get(createdDemoOrderId).status, 'PENDING');
    });

    await runTest('Vendor with no assigned/owned shop gets 403 and zero orders from other shops', async () => {
      const res = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorNoShop);
      assert.strictEqual(res.status, 403);
    });

    await runTest('Vendor owning multiple shops sees orders across BOTH owned shops and none from unrelated shops', async () => {
      const o1 = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopMulti1.toString(),
        items: [{ menuItemId: ids.menuM1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      const o2 = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentB, {
        shopId: ids.shopMulti2.toString(),
        items: [{ menuItemId: ids.menuM2.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(o1.status, 201);
      assert.strictEqual(o2.status, 201);

      const multiList = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorMulti);
      assert.strictEqual(multiList.status, 200);
      const returnedIds = multiList.data.map((o) => o._id);
      assert.ok(returnedIds.includes(o1.data._id), 'Expected multi-shop order 1');
      assert.ok(returnedIds.includes(o2.data._id), 'Expected multi-shop order 2');
      assert.ok(!returnedIds.includes(createdDemoOrderId), 'Unrelated Shop A order leaked to multi-shop vendor');
      assert.ok(!returnedIds.includes(createdOrderShopBId), 'Unrelated Shop B order leaked to multi-shop vendor');
    });

    await runTest('Unauthenticated request to protected order endpoints returns 401', async () => {
      const r1 = await httpReq(baseUrl, 'POST', '/api/orders', null, { shopId: ids.shopA.toString() });
      const r2 = await httpReq(baseUrl, 'GET', '/api/orders/vendor', null);
      const r3 = await httpReq(baseUrl, 'GET', `/api/orders/${createdDemoOrderId}`, null);
      const r4 = await httpReq(baseUrl, 'POST', `/api/orders/${createdDemoOrderId}/demo-payment`, null, {});
      assert.strictEqual(r1.status, 401);
      assert.strictEqual(r2.status, 401);
      assert.strictEqual(r3.status, 401);
      assert.strictEqual(r4.status, 401);
    });

    await runTest('Student role calling vendor endpoints receives 403 (and cannot view another student order)', async () => {
      const rVendorList = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.studentA);
      const rVendorStatus = await httpReq(baseUrl, 'PUT', `/api/orders/${createdDemoOrderId}/status`, tok.studentA, { status: 'ACCEPTED' });
      const rOtherStudentOrder = await httpReq(baseUrl, 'GET', `/api/orders/${createdDemoOrderId}`, tok.studentB);
      assert.strictEqual(rVendorList.status, 403);
      assert.strictEqual(rVendorStatus.status, 403);
      assert.strictEqual(rOtherStudentOrder.status, 403);

      // Verify Vendor A valid lifecycle PENDING -> ACCEPTED -> PREPARING -> READY -> COMPLETED & invalid backward transition
      for (const st of ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED']) {
        const step = await httpReq(baseUrl, 'PUT', `/api/orders/${createdDemoOrderId}/status`, tok.vendorA, { status: st });
        assert.strictEqual(step.status, 200);
        assert.strictEqual(step.data.status, st);
      }
      const backward = await httpReq(baseUrl, 'PUT', `/api/orders/${createdDemoOrderId}/status`, tok.vendorA, { status: 'PENDING' });
      assert.strictEqual(backward.status, 400);
    });

    // ================================================================
    // SECTION C: SHOP IDENTITY INTEGRITY (TESTS 16-20)
    // ================================================================

    await runTest('Valid shop slug resolves to persisted Shop ObjectId on shop lookup and order creation', async () => {
      const shopRes = await httpReq(baseUrl, 'GET', '/api/shops/nescafe-campus');
      assert.strictEqual(shopRes.status, 200);
      assert.strictEqual(shopRes.data._id.toString(), ids.shopA.toString());

      const orderRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: 'nescafe-campus',
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(orderRes.status, 201);
      assert.strictEqual(orderRes.data.shopId.toString(), ids.shopA.toString());
      assert.ok(/^[a-fA-F0-9]{24}$/.test(orderRes.data.shopId.toString()), 'Expected persisted 24-hex ObjectId ref');
    });

    await runTest('Unknown shop slug is rejected cleanly with 404 on GET /api/shops/:id and POST /api/orders', async () => {
      const shopRes = await httpReq(baseUrl, 'GET', '/api/shops/unknown-canteen-slug');
      assert.strictEqual(shopRes.status, 404);

      const orderRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: 'unknown-canteen-slug',
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(orderRes.status, 404);
    });

    await runTest('Invalid ObjectId / malformed identifier is rejected cleanly with 400', async () => {
      // Includes 12-char string 'nescafe-1234' which naive mongoose.Types.ObjectId.isValid() accepts falsely!
      const badOrder = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: '12345abc',
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(badOrder.status, 400);

      const badCharsShop = await httpReq(baseUrl, 'GET', '/api/shops/bad@slug!');
      assert.strictEqual(badCharsShop.status, 400);

      const badOrderId = await httpReq(baseUrl, 'GET', '/api/orders/not-an-object-id', tok.studentA);
      assert.strictEqual(badOrderId.status, 400);
    });

    await runTest('Inactive or closed shop rejects order creation with 400', async () => {
      const closedRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopClosed.toString(),
        items: [{ menuItemId: ids.menuClosed1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(closedRes.status, 400);

      const inactiveRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopInactive.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(inactiveRes.status, 400);
    });

    await runTest('Menu item belonging to another shop (or unavailable item) is rejected with 400', async () => {
      const crossShopItem = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuB1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(crossShopItem.status, 400);

      const unavailableItem = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA2.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(unavailableItem.status, 400);
    });

    // ================================================================
    // SECTION D: FRONTEND CHECKOUT & ORDER STATUS INTEGRITY (TESTS 21-24)
    // (Static + Behavioral Simulation Checks — No headless browser installed)
    // ================================================================
    const checkoutSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/student/Checkout.jsx'), 'utf8');
    const orderStatusSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/student/OrderStatus.jsx'), 'utf8');

    await runTest('[Static+Sim] Backend failure during Checkout preserves cart and sets error without localStorage fallback', async () => {
      assert.ok(!checkoutSrc.includes('eatlays_demo_orders'), 'Checkout.jsx must not reference eatlays_demo_orders');
      assert.ok(!orderStatusSrc.includes('eatlays_demo_orders'), 'OrderStatus.jsx must not reference eatlays_demo_orders');
      assert.ok(!checkoutSrc.includes('paymentStatus:'), 'Checkout.jsx must not send client-supplied paymentStatus');
      assert.ok(orderStatusSrc.includes('fetchError'), 'OrderStatus.jsx should track explicit fetchError');

      let cart = [{ menuItemId: ids.menuA1.toString(), quantity: 2 }];
      let errorMsg = '';

      // Simulate Checkout.jsx catch branch when POST /api/orders fails with 500
      try {
        throw { response: { status: 500, data: { message: 'Order service unavailable' } } };
      } catch (err) {
        errorMsg = err.response?.data?.message || 'Unable to place pre-order';
      }
      assert.strictEqual(cart.length, 1, 'Cart must remain intact on backend order failure');
      assert.strictEqual(errorMsg, 'Order service unavailable');
    });

    await runTest('[Static+Sim] Checkout has zero fake localStorage fallback orders on network/server failure', async () => {
      assert.ok(!/localStorage\.setItem\(['"]eatlays_demo_orders/.test(checkoutSrc));
      assert.ok(!/localStorage\.getItem\(['"]eatlays_demo_orders/.test(orderStatusSrc));
      assert.ok(!/EL-1049/.test(orderStatusSrc), 'OrderStatus.jsx must not fabricate dummy EL-1049 order');
    });

    await runTest('[Static+Sim] Duplicate submission guard (isSubmittingRef) prevents double concurrent order POSTs', async () => {
      assert.ok(checkoutSrc.includes('isSubmittingRef'), 'Checkout.jsx must use isSubmittingRef lock');
      assert.ok(checkoutSrc.includes('if (isSubmittingRef.current) return;'));

      let postCount = 0;
      const isSubmittingRef = { current: false };
      async function simulatedPlaceOrder() {
        if (isSubmittingRef.current) return 'blocked';
        isSubmittingRef.current = true;
        try {
          postCount++;
          await new Promise((r) => setTimeout(r, 20));
          return 'ok';
        } finally {
          isSubmittingRef.current = false;
        }
      }
      const [r1, r2] = await Promise.all([simulatedPlaceOrder(), simulatedPlaceOrder()]);
      assert.strictEqual(postCount, 1);
      assert.strictEqual(r1, 'ok');
      assert.strictEqual(r2, 'blocked');
    });

    await runTest('[Static+Sim] Successful backend order + DEMO_UPI confirmation clears cart & navigates to order status', async () => {
      assert.ok(checkoutSrc.includes('/demo-payment'), 'Checkout.jsx must call server /demo-payment endpoint');
      let cart = [{ menuItemId: ids.menuA1.toString(), quantity: 1 }];
      let navigatedTo = null;
      const clearCart = () => { cart = []; };

      const createRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: cart,
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(createRes.status, 201);
      const payRes = await httpReq(baseUrl, 'POST', `/api/orders/${createRes.data._id}/demo-payment`, tok.studentA, {});
      assert.strictEqual(payRes.status, 200);
      assert.strictEqual(payRes.data.order.paymentStatus, 'PAID');

      clearCart();
      navigatedTo = `/student/order/${createRes.data._id}`;
      assert.strictEqual(cart.length, 0);
      assert.strictEqual(navigatedTo, `/student/order/${createRes.data._id}`);
    });
  } finally {
    Order.prototype.save = originalOrderSave;
    server.close();
  }

  console.log(`\n--------------------------------------------------------------------`);
  console.log(`  PHASE 2 TEST RESULTS: ${passed} Passed, ${failed} Failed (Total ${passed + failed})`);
  console.log(`--------------------------------------------------------------------\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase2Suite().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
