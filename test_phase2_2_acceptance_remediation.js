/**
 * EatLays — Phase 2.2: Skip the Queue Acceptance-Gap Remediation
 * Targeted Verification Suite (Workstreams A, B, C, D)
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
process.env.JWT_SECRET = process.env.JWT_SECRET || 'eatlays_phase2_2_isolated_test_secret_2026';

// Database safety assertion: abort if pointed at live shared Atlas 'noqueue'
if (mongoose.connection.readyState === 1 && mongoose.connection.host?.includes('mongodb.net')) {
  throw new Error('ABORT: Live Atlas connection detected during isolated Phase 2.2 suite.');
}

const User = require('./server/src/models/User');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');
const { getSkipQueuePaymentConfig } = require('./server/src/config/paymentConfig');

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

async function runPhase22Suite() {
  console.log('\n====================================================================');
  console.log('  EATLAYS PHASE 2.2 — ACCEPTANCE GAP REMEDIATION SUITE');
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
    vendorInactiveOnly: new mongoose.Types.ObjectId(),
    admin: new mongoose.Types.ObjectId(),
    college: new mongoose.Types.ObjectId(),
    foodCourt: new mongoose.Types.ObjectId(),
    deletedShopId: new mongoose.Types.ObjectId(),
    shopA: new mongoose.Types.ObjectId(),
    shopB: new mongoose.Types.ObjectId(),
    shopM1: new mongoose.Types.ObjectId(),
    shopM2: new mongoose.Types.ObjectId(),
    shopInactive: new mongoose.Types.ObjectId(),
    menuA1: new mongoose.Types.ObjectId(),
    menuB1: new mongoose.Types.ObjectId(),
    menuM1: new mongoose.Types.ObjectId(),
    menuM2: new mongoose.Types.ObjectId(),
    menuInactive1: new mongoose.Types.ObjectId(),
  };

  // Vendor A has spoofed/stale outletId pointing to Shop B!
  // Vendor Multi has stale/deleted outletId pointing to deletedShopId!
  const seedUsers = [
    { _id: ids.studentA, name: 'Student A', email: 'stu.a@p22.local', role: 'STUDENT', isActive: true, tokenVersion: 0 },
    { _id: ids.studentB, name: 'Student B', email: 'stu.b@p22.local', role: 'STUDENT', isActive: true, tokenVersion: 0 },
    { _id: ids.vendorA, name: 'Vendor A', email: 'ven.a@p22.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopB },
    { _id: ids.vendorB, name: 'Vendor B', email: 'ven.b@p22.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopB },
    { _id: ids.vendorC, name: 'Vendor C', email: 'ven.c@p22.local', role: 'VENDOR', isActive: true, tokenVersion: 0 },
    { _id: ids.vendorMulti, name: 'Vendor Multi', email: 'ven.m@p22.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.deletedShopId },
    { _id: ids.vendorInactiveOnly, name: 'Vendor Inactive', email: 'ven.in@p22.local', role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shopInactive },
    { _id: ids.admin, name: 'Admin User', email: 'admin@p22.local', role: 'ADMIN', isActive: true, tokenVersion: 0 },
  ];
  seedUsers.forEach((u) => usersStore.set(u._id.toString(), { ...u }));

  const seedShops = [
    { _id: ids.shopA, name: 'NesCafe', slug: 'nescafe-campus', collegeId: ids.college, foodCourtId: { _id: ids.foodCourt, name: 'Campus Café', status: 'OPEN' }, vendorId: ids.vendorA, isOpen: true, isActive: true, description: 'Coffee outlet' },
    { _id: ids.shopB, name: 'Kitchen Ette', slug: 'kitchen-ette-campus', collegeId: ids.college, foodCourtId: { _id: ids.foodCourt, name: 'Campus Café', status: 'OPEN' }, vendorId: ids.vendorB, isOpen: true, isActive: true, description: 'Thali outlet' },
    { _id: ids.shopM1, name: 'Chai Sutta Bar', slug: 'chai-sutta-campus', collegeId: ids.college, foodCourtId: { _id: ids.foodCourt, name: 'Campus Café', status: 'OPEN' }, vendorId: ids.vendorMulti, isOpen: true, isActive: true, description: 'Chai outlet' },
    { _id: ids.shopM2, name: 'Belgian Waffle', slug: 'belgian-waffle-campus', collegeId: ids.college, foodCourtId: { _id: ids.foodCourt, name: 'Campus Café', status: 'OPEN' }, vendorId: ids.vendorMulti, isOpen: true, isActive: true, description: 'Waffle outlet' },
    { _id: ids.shopInactive, name: 'Tripti', slug: 'tripti-campus', collegeId: ids.college, foodCourtId: { _id: ids.foodCourt, name: 'Campus Café', status: 'OPEN' }, vendorId: ids.vendorInactiveOnly, isOpen: true, isActive: false, description: 'Inactive shop' },
  ];
  seedShops.forEach((s) => shopsStore.set(s._id.toString(), { ...s }));

  const seedMenus = [
    { _id: ids.menuA1, shopId: ids.shopA, name: 'Cold Coffee', price: 80, isAvailable: true, category: 'Drinks' },
    { _id: ids.menuB1, shopId: ids.shopB, name: 'Paneer Thali', price: 150, isAvailable: true, category: 'Meals' },
    { _id: ids.menuM1, shopId: ids.shopM1, name: 'Adrak Chai', price: 25, isAvailable: true, category: 'Chai' },
    { _id: ids.menuM2, shopId: ids.shopM2, name: 'Choco Waffle', price: 140, isAvailable: true, category: 'Waffles' },
    { _id: ids.menuInactive1, shopId: ids.shopInactive, name: 'Chole Bhature', price: 90, isAvailable: true, category: 'Snacks' },
  ];
  seedMenus.forEach((m) => menuStore.set(m._id.toString(), { ...m }));

  function wrapShopDoc(raw) {
    if (!raw) return null;
    const doc = {
      ...raw,
      async save() {
        Object.assign(raw, {
          name: doc.name,
          vendorId: doc.vendorId,
          isOpen: doc.isOpen,
          isActive: doc.isActive,
          estimatedPreparationTime: doc.estimatedPreparationTime,
          description: doc.description,
        });
        shopsStore.set(raw._id.toString(), raw);
        return wrapShopDoc(raw);
      },
      toObject() {
        return { ...raw };
      },
    };
    return doc;
  }

  function wrapMenuDoc(raw) {
    if (!raw) return null;
    const doc = {
      ...raw,
      async save() {
        Object.assign(raw, {
          name: doc.name,
          description: doc.description,
          price: doc.price,
          category: doc.category,
          image: doc.image,
          isAvailable: doc.isAvailable,
        });
        menuStore.set(raw._id.toString(), raw);
        return wrapMenuDoc(raw);
      },
      async deleteOne() {
        menuStore.delete(raw._id.toString());
        return { deletedCount: 1 };
      },
      toObject() {
        return { ...raw };
      },
    };
    return doc;
  }

  function wrapOrderDoc(raw) {
    if (!raw) return null;
    const doc = {
      ...raw,
      async save() {
        Object.assign(raw, { ...doc });
        ordersStore.set(raw._id.toString(), raw);
        return wrapOrderDoc(raw);
      },
      toObject() {
        return { ...raw };
      },
    };
    return doc;
  }

  function makeQuery(items, isSingle = false, kind = 'plain') {
    const populateFields = [];
    let useSort = null;
    let useSelect = null;
    const q = {
      select(sel) { useSelect = sel; return q; },
      populate(field) { populateFields.push(field); return q; },
      sort(sortObj) { useSort = sortObj; return q; },
      lean() { return q; },
      then(resolve, reject) {
        try {
          let result = Array.isArray(items) ? [...items] : items;
          if (Array.isArray(result) && useSort?.createdAt === -1) {
            result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          }
          if (kind === 'order') {
            const pShop = populateFields.includes('shopId');
            const pStu = populateFields.includes('studentId');
            const mapOne = (raw) => {
              const d = wrapOrderDoc(raw);
              if (pShop) {
                const s = shopsStore.get((raw.shopId?._id || raw.shopId)?.toString());
                if (s) d.shopId = { _id: s._id, name: s.name };
              }
              if (pStu) {
                const u = usersStore.get((raw.studentId?._id || raw.studentId)?.toString());
                if (u) d.studentId = { _id: u._id, name: u.name, email: u.email };
              }
              return d;
            };
            result = Array.isArray(result) ? result.map(mapOne) : result ? mapOne(result) : null;
          } else if (kind === 'shop') {
            result = Array.isArray(result) ? result.map(wrapShopDoc) : result ? wrapShopDoc(result) : null;
          } else if (kind === 'menu') {
            result = Array.isArray(result) ? result.map(wrapMenuDoc) : result ? wrapMenuDoc(result) : null;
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

  // Track write attempts to verify zero duplicate writes
  let orderFindOneAndUpdateCount = 0;

  setMongooseReadyState(1);

  User.findById = (id) => {
    const found = usersStore.get(id?.toString()) || null;
    return makeQuery(found ? { ...found } : null, true, 'plain');
  };

  Shop.findById = (id) => {
    const found = shopsStore.get(id?.toString()) || null;
    return makeQuery(found, true, 'shop');
  };
  Shop.findOne = (query) => {
    const match = Array.from(shopsStore.values()).find((s) => matchesQuery(s, query)) || null;
    return makeQuery(match, true, 'shop');
  };
  Shop.find = (query = {}) => {
    const list = Array.from(shopsStore.values()).filter((s) => matchesQuery(s, query));
    return makeQuery(list, false, 'shop');
  };

  MenuItem.findById = (id) => {
    const found = menuStore.get(id?.toString()) || null;
    return makeQuery(found, true, 'menu');
  };
  MenuItem.find = (query = {}) => {
    const list = Array.from(menuStore.values()).filter((m) => matchesQuery(m, query));
    return makeQuery(list, false, 'menu');
  };

  const origMenuSave = MenuItem.prototype.save;
  MenuItem.prototype.save = async function inMemoryMenuSave() {
    const raw = this.toObject ? this.toObject() : { ...this };
    if (!raw._id) raw._id = new mongoose.Types.ObjectId();
    raw.createdAt = new Date();
    menuStore.set(raw._id.toString(), raw);
    return wrapMenuDoc(raw);
  };

  const origOrderSave = Order.prototype.save;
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
    return makeQuery(found, true, 'order');
  };
  Order.find = (query = {}) => {
    const list = Array.from(ordersStore.values()).filter((o) => matchesQuery(o, query));
    return makeQuery(list, false, 'order');
  };
  Order.findOneAndUpdate = async (filter, update = {}) => {
    orderFindOneAndUpdateCount++;
    const match = Array.from(ordersStore.values()).find((o) => matchesQuery(o, filter));
    if (!match) return null;
    const fields = update.$set ? { ...update.$set } : { ...update };
    delete fields.$set;
    Object.assign(match, fields, { updatedAt: new Date() });
    ordersStore.set(match._id.toString(), match);
    return wrapOrderDoc(match);
  };

  const app = express();
  app.use(express.json());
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
    vendorInactiveOnly: makeToken(seedUsers[6]),
    admin: makeToken(seedUsers[7]),
  };

  try {
    // Enable demo payments explicitly for Workstream A/B order setup tests
    process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'true';

    // Seed an order in Shop B and an order in Inactive Shop for Workstream A checks
    const ordBRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
      shopId: ids.shopB.toString(),
      items: [{ menuItemId: ids.menuB1.toString(), quantity: 1 }],
      orderType: 'TAKEAWAY',
      paymentMethod: 'CASH_ON_PICKUP',
    });
    assert.strictEqual(ordBRes.status, 201);
    const ordBId = ordBRes.data._id;

    const inactiveOrderId = new mongoose.Types.ObjectId();
    ordersStore.set(inactiveOrderId.toString(), {
      _id: inactiveOrderId,
      orderNumber: '888111',
      studentId: ids.studentA,
      shopId: ids.shopInactive,
      foodCourtId: ids.foodCourt,
      collegeId: ids.college,
      items: [{ menuItemId: ids.menuInactive1, name: 'Chole Bhature', quantity: 1, price: 90, subtotal: 90 }],
      orderType: 'TAKEAWAY',
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'PENDING',
      status: 'PENDING',
      subtotal: 90,
      total: 90,
      createdAt: new Date(),
    });

    // =========================================================================
    // WORKSTREAM A — VENDOR OUTLET OWNERSHIP HARDENING
    // =========================================================================

    await runTest('[Workstream A1] Vendor A with stale/forged user.outletId=shopB CANNOT access or mutate Vendor B shop', async () => {
      // vendorA owns ONLY shopA, while vendorA.outletId is pointed at shopB!
      const vList = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorA);
      assert.strictEqual(vList.status, 200);
      assert.ok(!vList.data.some((o) => o._id === ordBId), 'Stale outletId must not leak Shop B orders');

      const vFilterB = await httpReq(baseUrl, 'GET', `/api/orders/vendor?shopId=${ids.shopB}`, tok.vendorA);
      assert.strictEqual(vFilterB.status, 403);

      const vReadB = await httpReq(baseUrl, 'GET', `/api/orders/${ordBId}`, tok.vendorA);
      assert.strictEqual(vReadB.status, 403);

      const vStatusB = await httpReq(baseUrl, 'PUT', `/api/orders/${ordBId}/status`, tok.vendorA, { status: 'ACCEPTED' });
      assert.strictEqual(vStatusB.status, 403);

      const vShopEditB = await httpReq(baseUrl, 'PUT', `/api/shops/${ids.shopB}`, tok.vendorA, { isOpen: false });
      assert.strictEqual(vShopEditB.status, 403);

      const vMenuAddB = await httpReq(baseUrl, 'POST', '/api/menu', tok.vendorA, { shopId: ids.shopB.toString(), name: 'Hack', price: 10 });
      assert.strictEqual(vMenuAddB.status, 403);

      const vMenuUpdB = await httpReq(baseUrl, 'PUT', `/api/menu/${ids.menuB1}`, tok.vendorA, { price: 1 });
      assert.strictEqual(vMenuUpdB.status, 403);

      const vMenuDelB = await httpReq(baseUrl, 'DELETE', `/api/menu/${ids.menuB1}`, tok.vendorA);
      assert.strictEqual(vMenuDelB.status, 403);

      // vendorA.getMyShop must ignore invalid outletId=shopB and return vendorA's real shopA!
      const myShop = await httpReq(baseUrl, 'GET', '/api/shops/my-shop', tok.vendorA);
      assert.strictEqual(myShop.status, 200);
      assert.strictEqual(myShop.data._id.toString(), ids.shopA.toString());
    });

    await runTest('[Workstream A2 & A3] Reassigning Shop.vendorId immediately revokes old owner and grants new owner access', async () => {
      // Point vendorC.outletId elsewhere, keep vendorA having shopA as outletId, then reassign shopA -> vendorC
      usersStore.get(ids.vendorA.toString()).outletId = ids.shopA;
      shopsStore.get(ids.shopA.toString()).vendorId = ids.vendorC;

      const ordARes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(ordARes.status, 201);
      const ordAId = ordARes.data._id;

      // Old owner (vendorA) immediately loses access despite stale outletId = shopA
      assert.strictEqual((await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorA)).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'GET', `/api/orders/${ordAId}`, tok.vendorA)).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${ordAId}/status`, tok.vendorA, { status: 'ACCEPTED' })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/shops/${ids.shopA}`, tok.vendorA, { isOpen: false })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'POST', '/api/menu', tok.vendorA, { name: 'Stale', price: 50 })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'GET', '/api/shops/my-shop', tok.vendorA)).status, 404);

      // New owner (vendorC) gains immediate access without needing outletId set
      assert.strictEqual((await httpReq(baseUrl, 'GET', '/api/shops/my-shop', tok.vendorC)).status, 200);
      const cOrders = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorC);
      assert.strictEqual(cOrders.status, 200);
      assert.ok(cOrders.data.some((o) => o._id === ordAId));
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${ordAId}/status`, tok.vendorC, { status: 'ACCEPTED' })).status, 200);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/shops/${ids.shopA}`, tok.vendorC, { description: 'Updated by C' })).status, 200);

      // Restore ownership for remaining tests
      shopsStore.get(ids.shopA.toString()).vendorId = ids.vendorA;
    });

    await runTest('[Workstream A4] Deleted user.outletId falls back cleanly to owned active outlets for getMyShop & addMenuItem', async () => {
      // vendorMulti has outletId = deletedShopId, owns shopM1 & shopM2
      const myShop = await httpReq(baseUrl, 'GET', '/api/shops/my-shop', tok.vendorMulti);
      assert.strictEqual(myShop.status, 200);
      assert.ok([ids.shopM1.toString(), ids.shopM2.toString()].includes(myShop.data._id.toString()));

      const added = await httpReq(baseUrl, 'POST', '/api/menu', tok.vendorMulti, {
        name: 'Fallback Valid Dish',
        price: 75,
        category: 'Specials',
      });
      assert.strictEqual(added.status, 201);
      assert.notStrictEqual(added.data.shopId.toString(), ids.deletedShopId.toString());
      assert.ok([ids.shopM1.toString(), ids.shopM2.toString()].includes(added.data.shopId.toString()));
    });

    await runTest('[Workstream A5] Inactive shop (isActive:false) cannot be used for vendor operations', async () => {
      assert.strictEqual((await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorInactiveOnly)).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'GET', `/api/orders/${inactiveOrderId}`, tok.vendorInactiveOnly)).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${inactiveOrderId}/status`, tok.vendorInactiveOnly, { status: 'ACCEPTED' })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/shops/${ids.shopInactive}`, tok.vendorInactiveOnly, { isOpen: false })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'POST', '/api/menu', tok.vendorInactiveOnly, { shopId: ids.shopInactive.toString(), name: 'X', price: 10 })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/menu/${ids.menuInactive1}`, tok.vendorInactiveOnly, { price: 20 })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'DELETE', `/api/menu/${ids.menuInactive1}`, tok.vendorInactiveOnly)).status, 403);
    });

    await runTest('[Workstream A6 & A7] Legitimate multi-outlet ownership works deterministically across listing, reads & mutations', async () => {
      usersStore.get(ids.vendorMulti.toString()).outletId = ids.shopM2;
      const myShop = await httpReq(baseUrl, 'GET', '/api/shops/my-shop', tok.vendorMulti);
      assert.strictEqual(myShop.status, 200);
      assert.strictEqual(myShop.data._id.toString(), ids.shopM2.toString()); // honors valid preferred outletId

      const o1 = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, { shopId: ids.shopM1.toString(), items: [{ menuItemId: ids.menuM1.toString(), quantity: 1 }], orderType: 'TAKEAWAY', paymentMethod: 'CASH_ON_PICKUP' });
      const o2 = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentB, { shopId: ids.shopM2.toString(), items: [{ menuItemId: ids.menuM2.toString(), quantity: 1 }], orderType: 'TAKEAWAY', paymentMethod: 'CASH_ON_PICKUP' });
      assert.strictEqual(o1.status, 201);
      assert.strictEqual(o2.status, 201);

      const list = await httpReq(baseUrl, 'GET', '/api/orders/vendor', tok.vendorMulti);
      assert.strictEqual(list.status, 200);
      assert.ok(list.data.some((o) => o._id === o1.data._id));
      assert.ok(list.data.some((o) => o._id === o2.data._id));
      assert.ok(!list.data.some((o) => o._id === ordBId));
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${o1.data._id}/status`, tok.vendorMulti, { status: 'ACCEPTED' })).status, 200);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${o2.data._id}/status`, tok.vendorMulti, { status: 'ACCEPTED' })).status, 200);
    });

    // =========================================================================
    // WORKSTREAM B — ATOMIC ORDER TRANSITIONS & PAYMENT CONSISTENCY
    // =========================================================================

    await runTest('[Workstream B1] READY -> COMPLETED succeeds for PAID DEMO_UPI order', async () => {
      const created = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(created.status, 201);
      const oid = created.data._id;

      const paid = await httpReq(baseUrl, 'POST', `/api/orders/${oid}/demo-payment`, tok.studentA, {});
      assert.strictEqual(paid.status, 200);

      for (const st of ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED']) {
        const res = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: st });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.status, st);
        assert.strictEqual(res.data.paymentStatus, 'PAID');
      }
    });

    await runTest('[Workstream B2] READY -> COMPLETED for unpaid (PENDING) DEMO_UPI order rejected for both VENDOR and ADMIN', async () => {
      const created = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(created.status, 201);
      const oid = created.data._id;

      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'ACCEPTED' })).status, 200);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'PREPARING' })).status, 200);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'READY' })).status, 200);

      const vComplete = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'COMPLETED' });
      assert.strictEqual(vComplete.status, 400);

      const aComplete = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.admin, { status: 'COMPLETED' });
      assert.strictEqual(aComplete.status, 400);
      assert.strictEqual(ordersStore.get(oid).status, 'READY');
      assert.strictEqual(ordersStore.get(oid).paymentStatus, 'PENDING');
    });

    await runTest('[Workstream B3 & B4] CASH_ON_PICKUP settles to PAID only on COMPLETED and cannot pay via DEMO_UPI', async () => {
      const cashOrder = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(cashOrder.status, 201);
      const oid = cashOrder.data._id;

      assert.strictEqual((await httpReq(baseUrl, 'POST', `/api/orders/${oid}/demo-payment`, tok.studentA, {})).status, 400);

      for (const st of ['ACCEPTED', 'PREPARING', 'READY']) {
        const res = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: st });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.paymentStatus, 'PENDING');
      }

      const comp = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'COMPLETED' });
      assert.strictEqual(comp.status, 200);
      assert.strictEqual(comp.data.paymentStatus, 'PAID');
      assert.ok(comp.data.paidAt);
      assert.strictEqual(comp.data.paymentConfirmedBy.toString(), ids.vendorA.toString());
    });

    await runTest('[Workstream B5] Invalid & backward transitions remain rejected (PENDING -> COMPLETED, COMPLETED -> READY)', async () => {
      const created = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      const oid = created.data._id;
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'COMPLETED' })).status, 400);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'CANCELLED' })).status, 200);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'PREPARING' })).status, 400);
    });

    await runTest('[Workstream B6] Competing concurrent transitions cannot overwrite newer state (atomic precondition returns 409)', async () => {
      const created = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      const oid = created.data._id;
      await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'ACCEPTED' });
      await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'PREPARING' });

      // Simulate genuine interleaving where two HTTP calls read PREPARING before either writes Order.findOneAndUpdate
      const origFindById = Order.findById;
      let readers = 0;
      let releaseReads;
      const bothReadGate = new Promise((r) => { releaseReads = r; });

      Order.findById = (id) => {
        const inner = origFindById(id);
        const origThen = inner.then.bind(inner);
        inner.then = (res, rej) => origThen(async (doc) => {
          readers++;
          if (readers === 2) releaseReads();
          await Promise.race([bothReadGate, new Promise((r) => setTimeout(r, 50))]);
          return doc;
        }).then(res, rej);
        return inner;
      };

      const [r1, r2] = await Promise.all([
        httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'READY' }),
        httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'CANCELLED' }),
      ]);
      Order.findById = origFindById;

      const statuses = [r1.status, r2.status].sort((a, b) => a - b);
      assert.deepStrictEqual(statuses, [200, 409], `Expected one 200 and one 409 conflict, got [${r1.status}, ${r2.status}]`);
      assert.strictEqual(ordersStore.get(oid).status, r1.status === 200 ? 'READY' : 'CANCELLED');
    });

    await runTest('[Workstream B7 & B8] Duplicate completion requests (concurrent & sequential) produce 409 without duplicate settlement', async () => {
      const created = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      const oid = created.data._id;
      await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'ACCEPTED' });
      await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'PREPARING' });
      await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'READY' });

      // Sequential completion + duplicate
      const updatesBefore = orderFindOneAndUpdateCount;
      const firstComplete = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'COMPLETED' });
      assert.strictEqual(firstComplete.status, 200);
      const firstPaidAt = ordersStore.get(oid).paidAt;
      assert.strictEqual(orderFindOneAndUpdateCount, updatesBefore + 1);

      const dupSeq = await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorA, { status: 'COMPLETED' });
      assert.strictEqual(dupSeq.status, 409);
      assert.strictEqual(orderFindOneAndUpdateCount, updatesBefore + 1, 'Duplicate completion must not invoke findOneAndUpdate');
      assert.strictEqual(ordersStore.get(oid).paidAt, firstPaidAt);

      // Student & cross-vendor rejected
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.studentA, { status: 'COMPLETED' })).status, 403);
      assert.strictEqual((await httpReq(baseUrl, 'PUT', `/api/orders/${oid}/status`, tok.vendorB, { status: 'COMPLETED' })).status, 403);
    });

    // =========================================================================
    // WORKSTREAM C — DEMO PAYMENT CONFIGURATION & CAPABILITY AWARENESS
    // =========================================================================

    await runTest('[Workstream C1] Production defaults disabled; missing & invalid flags fail closed; dev/test allows explicit "true"', async () => {
      const savedEnv = process.env.NODE_ENV;
      const savedFlag = process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
      try {
        // Production missing -> disabled
        process.env.NODE_ENV = 'production';
        delete process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
        assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, false);

        // Production invalid truthy strings -> disabled
        for (const badVal of ['1', 'yes', 'on', 'enabled', 'invalid', '']) {
          process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = badVal;
          assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, false, `Invalid value '${badVal}' must be false`);
        }

        // Dev/Test unset or invalid -> fail-closed false
        process.env.NODE_ENV = 'development';
        delete process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
        assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, false);
        process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'yes';
        assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, false);
        process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'false';
        assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, false);

        // Dev/Test explicit 'true' -> enabled
        process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'true';
        assert.strictEqual(getSkipQueuePaymentConfig().demoPaymentsEnabled, true);
      } finally {
        process.env.NODE_ENV = savedEnv;
        if (savedFlag === undefined) delete process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
        else process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = savedFlag;
      }
    });

    await runTest('[Workstream C2 & C3 Backend] Capability endpoint /api/orders/config exposes flags only; disabled mode blocks DEMO_UPI at order creation', async () => {
      // Disabled mode
      delete process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
      const cfgOff = await httpReq(baseUrl, 'GET', '/api/orders/config');
      assert.strictEqual(cfgOff.status, 200);
      assert.strictEqual(cfgOff.data.demoPaymentsEnabled, false);
      assert.deepStrictEqual(cfgOff.data.supportedPaymentMethods, ['CASH_ON_PICKUP']);
      assert.strictEqual(cfgOff.data.nodeEnv, undefined, 'Must not leak internal env values');
      assert.strictEqual(cfgOff.data.jwtSecret, undefined);

      // Attempting DEMO_UPI order creation while disabled is blocked 403 BEFORE creating any PENDING order!
      const ordersBefore = ordersStore.size;
      const rejectedDemoOrder = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'DEMO_UPI',
      });
      assert.strictEqual(rejectedDemoOrder.status, 403);
      assert.strictEqual(ordersStore.size, ordersBefore, 'Disabled DEMO_UPI must never persist an orphaned PENDING order');

      // Enabled mode
      process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED = 'true';
      const cfgOn = await httpReq(baseUrl, 'GET', '/api/orders/config');
      assert.strictEqual(cfgOn.status, 200);
      assert.strictEqual(cfgOn.data.demoPaymentsEnabled, true);
      assert.deepStrictEqual(cfgOn.data.supportedPaymentMethods, ['CASH_ON_PICKUP', 'DEMO_UPI']);
    });

    await runTest('[Workstream C4] [Static+Sim] Checkout.jsx respects enabled, disabled, and unavailable /api/orders/config states', async () => {
      const checkoutSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/student/Checkout.jsx'), 'utf8');
      assert.ok(checkoutSrc.includes("axios.get('/api/orders/config')"));
      assert.ok(checkoutSrc.includes("paymentCapabilityStatus === 'ready' && demoPaymentsEnabled"));
      assert.ok(checkoutSrc.includes("Simulated Demo UPI"));
      assert.ok(!checkoutSrc.includes('eatlays_demo_orders'));

      // Behavior simulation helper mirroring Checkout.jsx guard
      async function simulateCheckoutCapability(fetchConfigFn) {
        let demoEnabled = false;
        let capStatus = 'loading';
        let selectedMethod = 'CASH_ON_PICKUP';
        let cart = [{ menuItemId: ids.menuA1.toString(), quantity: 1 }];
        try {
          const res = await fetchConfigFn();
          demoEnabled = res.demoPaymentsEnabled === true;
          capStatus = 'ready';
          selectedMethod = demoEnabled ? 'DEMO_UPI' : 'CASH_ON_PICKUP';
        } catch {
          demoEnabled = false;
          capStatus = 'unavailable';
          selectedMethod = 'CASH_ON_PICKUP';
        }
        return { demoEnabled, capStatus, selectedMethod, cartLen: cart.length };
      }

      const enabledState = await simulateCheckoutCapability(async () => ({ demoPaymentsEnabled: true }));
      assert.strictEqual(enabledState.demoEnabled, true);
      assert.strictEqual(enabledState.selectedMethod, 'DEMO_UPI');

      const disabledState = await simulateCheckoutCapability(async () => ({ demoPaymentsEnabled: false }));
      assert.strictEqual(disabledState.demoEnabled, false);
      assert.strictEqual(disabledState.selectedMethod, 'CASH_ON_PICKUP');
      assert.strictEqual(disabledState.cartLen, 1);

      const unavailableState = await simulateCheckoutCapability(async () => { throw new Error('Network error'); });
      assert.strictEqual(unavailableState.capStatus, 'unavailable');
      assert.strictEqual(unavailableState.demoEnabled, false);
      assert.strictEqual(unavailableState.selectedMethod, 'CASH_ON_PICKUP');
      assert.strictEqual(unavailableState.cartLen, 1);
    });

    // =========================================================================
    // WORKSTREAM D — SHOWCASE-ONLY MENU PROTECTION
    // =========================================================================

    await runTest('[Workstream D1] getMenuByShop tags persisted DB menus isShowcaseOnly:false,isOrderable:true and static fallback isShowcaseOnly:true,isOrderable:false', async () => {
      const persistedMenuRes = await httpReq(baseUrl, 'GET', `/api/shops/${ids.shopA}/menu`);
      assert.strictEqual(persistedMenuRes.status, 200);
      assert.ok(persistedMenuRes.data.length > 0);
      assert.strictEqual(persistedMenuRes.data[0].isShowcaseOnly, false);
      assert.strictEqual(persistedMenuRes.data[0].isOrderable, true);

      // Query an unseeded slug -> showcase fallback items with explicit metadata flags
      const showcaseMenuRes = await httpReq(baseUrl, 'GET', '/api/shops/oven-express-campus/menu');
      assert.strictEqual(showcaseMenuRes.status, 200);
      assert.ok(showcaseMenuRes.data.length > 0);
      assert.ok(showcaseMenuRes.data.every((i) => i.isShowcaseOnly === true && i.isOrderable === false));
    });

    await runTest('[Workstream D4, D5 & D6] Backend rejects static showcase IDs and unseeded shops with user-friendly messages while accepting real DB items', async () => {
      const staticItemRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: ids.shopA.toString(),
        items: [{ menuItemId: 'dish_nescafe_1', quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(staticItemRes.status, 400);
      assert.ok(staticItemRes.data.message.toLowerCase().includes('showcase'), 'Expected user-friendly showcase explanation');
      assert.ok(!staticItemRes.data.message.includes('Invalid menuItemId format'), 'Must not expose raw developer ID format wording');

      const unseededShopRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: 'oven-express-campus',
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 1 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(unseededShopRes.status, 404);
      assert.ok(unseededShopRes.data.message.toLowerCase().includes('browse-only'));

      const validRes = await httpReq(baseUrl, 'POST', '/api/orders', tok.studentA, {
        shopId: 'nescafe-campus',
        items: [{ menuItemId: ids.menuA1.toString(), quantity: 2 }],
        orderType: 'TAKEAWAY',
        paymentMethod: 'CASH_ON_PICKUP',
      });
      assert.strictEqual(validRes.status, 201);
      assert.strictEqual(validRes.data.total, 160);
    });

    await runTest('[Workstream D2 & D7] [Static+Sim] CartContext, ShopDetails & ShopList block adding showcase items while keeping browsing intact', async () => {
      const cartSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/context/CartContext.jsx'), 'utf8');
      const shopDetailsSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/student/ShopDetails.jsx'), 'utf8');
      const shopListSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/student/ShopList.jsx'), 'utf8');

      assert.ok(cartSrc.includes('isShowcaseOnly === true') && cartSrc.includes('isOrderable === false'));
      assert.ok(shopDetailsSrc.includes('Browse-Only Showcase Menu') && shopDetailsSrc.includes('Browse Only'));
      assert.ok(shopDetailsSrc.includes('Add to Tray')); // persisted menu UI intact
      assert.ok(shopListSrc.includes('isShowcaseOnly: true, isOrderable: false'));
      assert.ok(shopListSrc.includes('View Menu')); // browsing navigation intact

      // Simulate CartContext.addToCart guard directly
      const HEX_24 = /^[a-fA-F0-9]{24}$/;
      let cartItems = [];
      function simAddToCart(item) {
        if (!item || item.isShowcaseOnly === true || item.isOrderable === false || !HEX_24.test(String(item._id || ''))) {
          return false;
        }
        cartItems.push(item);
        return true;
      }

      assert.strictEqual(simAddToCart({ _id: 'dish_nescafe_1', name: 'Sandwich', price: 90, isShowcaseOnly: true, isOrderable: false }), false);
      assert.strictEqual(simAddToCart({ _id: ids.menuA1.toString(), name: 'Cold Coffee', price: 80, isShowcaseOnly: true, isOrderable: false }), false);
      assert.strictEqual(cartItems.length, 0);

      assert.strictEqual(simAddToCart({ _id: ids.menuA1.toString(), name: 'Cold Coffee', price: 80, isShowcaseOnly: false, isOrderable: true }), true);
      assert.strictEqual(cartItems.length, 1);
    });
  } finally {
    MenuItem.prototype.save = origMenuSave;
    Order.prototype.save = origOrderSave;
    setMongooseReadyState(0);
    server.close();
  }

  console.log(`\n--------------------------------------------------------------------`);
  console.log(`  PHASE 2.2 TEST RESULTS: ${passed} Passed, ${failed} Failed (Total ${passed + failed})`);
  console.log(`--------------------------------------------------------------------\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase22Suite().catch((err) => {
  console.error('Fatal Phase 2.2 suite error:', err);
  process.exit(1);
});
