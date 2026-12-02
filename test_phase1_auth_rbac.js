/**
 * EatLays — Phase 1: Shared Authentication, RBAC & Platform Access Foundation
 * Verification Suite (Auth Security Unit Tests + Live Express HTTP Integration Tests)
 *
 * SAFETY: Strictly isolated in-memory persistence doubles; zero MongoDB Atlas ('noqueue') connections or writes.
 */

const path = require('path');
const fs = require('fs');
const http = require('http');
const assert = require('assert');
const crypto = require('crypto');

// Ensure server node_modules are resolvable
module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.MINUTEMAN_TEST_MODE = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'eatlays_phase1_isolated_test_secret_2026';

// Database safety assertion: verify we never point an active mongoose connection at shared Atlas 'noqueue'
if (mongoose.connection.readyState === 1 && mongoose.connection.host?.includes('mongodb.net')) {
  throw new Error('ABORT: Live Atlas connection detected during isolated Phase 1 test suite.');
}

const User = require('./server/src/models/User');
const ConsentRecord = require('./server/src/models/ConsentRecord');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManHostel = require('./server/src/models/minuteman/MinuteManHostel');
const MinuteManBlock = require('./server/src/models/minuteman/MinuteManBlock');
const MinuteManAssignment = require('./server/src/models/minuteman/MinuteManAssignment');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManCollection = require('./server/src/models/minuteman/MinuteManCollection');
const MinuteManRefund = require('./server/src/models/minuteman/MinuteManRefund');
const MinuteManSettlementBatch = require('./server/src/models/minuteman/MinuteManSettlementBatch');
const MinuteManReconciliation = require('./server/src/models/minuteman/MinuteManReconciliation');
const MinuteManSetting = require('./server/src/models/minuteman/MinuteManSetting');

const SettlementService = require('./server/src/services/minuteman/settlements/settlementService');
const PartnerService = require('./server/src/services/minuteman/partnerService');
const CollectionService = require('./server/src/services/minuteman/payments/collectionService');
const authController = require('./server/src/controllers/authController');
const { protect, authorizeAdmin, authorizeMasterAdmin, authorizeVendor, authorizePartner } = require('./server/src/middleware/authMiddleware');

// Route modules mounted under test Express server
const authRoutes = require('./server/src/routes/authRoutes');
const profileRoutes = require('./server/src/routes/profileRoutes');
const shopRoutes = require('./server/src/routes/shopRoutes');
const menuRoutes = require('./server/src/routes/menuRoutes');
const adminRoutes = require('./server/src/routes/adminRoutes');
const mmAdminRoutes = require('./server/src/routes/minuteman/adminRoutes');
const mmPartnerRoutes = require('./server/src/routes/minuteman/partnerRoutes');
const mmSettlementRoutes = require('./server/src/routes/minuteman/settlementRoutes');
const mmCollectionRoutes = require('./server/src/routes/minuteman/collectionRoutes');
const mmPaymentRoutes = require('./server/src/routes/minuteman/paymentRoutes');
const mmRefundRoutes = require('./server/src/routes/minuteman/refundRoutes');
const mmReconciliationRoutes = require('./server/src/routes/minuteman/reconciliationRoutes');
const mmOrderRoutes = require('./server/src/routes/minuteman/orderRoutes');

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

// Helper to wrap plain user object with Mongoose-like methods (.toObject, .matchPassword, .save)
function wrapUserDoc(raw, store) {
  if (!raw) return null;
  const doc = {
    ...raw,
    async matchPassword(candidate) {
      return bcrypt.compare(candidate, raw.password);
    },
    toObject() {
      return { ...raw };
    },
    async save() {
      if (this.password && this.password !== raw.password) {
        const salt = await bcrypt.genSalt(10);
        raw.password = await bcrypt.hash(this.password, salt);
      }
      Object.assign(raw, {
        name: this.name,
        role: this.role,
        isActive: this.isActive,
        tokenVersion: this.tokenVersion,
        profileImage: this.profileImage,
        department: this.department,
        college: this.college,
        age: this.age,
        gender: this.gender,
        registrationNumber: this.registrationNumber,
      });
      store.set(raw._id.toString(), raw);
      return wrapUserDoc(raw, store);
    },
  };
  return doc;
}

function makeChainQuery(value) {
  return {
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    limit() { return this; },
    skip() { return this; },
    lean() { return Promise.resolve(value); },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
  };
}

function setMongooseReadyState(val) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    value: val,
    configurable: true,
    writable: true,
  });
}

async function runPhase1Suite() {
  console.log('\n====================================================================');
  console.log('  EATLAYS PHASE 1 — AUTHENTICATION, RBAC & ACCESS VERIFICATION SUITE');
  console.log('====================================================================\n');

  const usersStore = new Map();
  const shopsStore = new Map();
  const partnersStore = new Map();
  const mmOrdersStore = new Map();
  const createdFiles = [];

  const passHash = await bcrypt.hash('StrongPass@123', 10);

  const ids = {
    student: new mongoose.Types.ObjectId(),
    otherStudent: new mongoose.Types.ObjectId(),
    vendor: new mongoose.Types.ObjectId(),
    otherVendor: new mongoose.Types.ObjectId(),
    shop: new mongoose.Types.ObjectId(),
    otherShop: new mongoose.Types.ObjectId(),
    partnerUser: new mongoose.Types.ObjectId(),
    partnerDoc: new mongoose.Types.ObjectId(),
    otherPartnerUser: new mongoose.Types.ObjectId(),
    otherPartnerDoc: new mongoose.Types.ObjectId(),
    admin: new mongoose.Types.ObjectId(),
    masterAdmin: new mongoose.Types.ObjectId(),
    deactivated: new mongoose.Types.ObjectId(),
    invalidRoleUser: new mongoose.Types.ObjectId(),
    hostel: new mongoose.Types.ObjectId(),
    block: new mongoose.Types.ObjectId(),
    mmOrder: new mongoose.Types.ObjectId(),
    otherPartnerOrder: new mongoose.Types.ObjectId(),
  };

  const seedUsers = [
    { _id: ids.student, name: 'Test Student', email: 'student.p1@test.local', password: passHash, role: 'STUDENT', isActive: true, tokenVersion: 0, registrationNumber: 'REGP101' },
    { _id: ids.otherStudent, name: 'Other Student', email: 'other.student.p1@test.local', password: passHash, role: 'STUDENT', isActive: true, tokenVersion: 0, registrationNumber: 'REGP102' },
    { _id: ids.vendor, name: 'Test Vendor', email: 'cafe.p1@test.local', password: passHash, role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.shop },
    { _id: ids.otherVendor, name: 'Other Vendor', email: 'other.cafe@test.local', password: passHash, role: 'VENDOR', isActive: true, tokenVersion: 0, outletId: ids.otherShop },
    { _id: ids.partnerUser, name: 'Test Partner', email: 'partner.p1@test.local', password: passHash, role: 'DELIVERY_PARTNER', isActive: true, tokenVersion: 0 },
    { _id: ids.otherPartnerUser, name: 'Other Partner', email: 'other.partner@test.local', password: passHash, role: 'DELIVERY_PARTNER', isActive: true, tokenVersion: 0 },
    { _id: ids.admin, name: 'Ops Admin', email: 'admin.p1@test.local', password: passHash, role: 'ADMIN', isActive: true, tokenVersion: 0 },
    { _id: ids.masterAdmin, name: 'Master Admin', email: 'master.p1@test.local', password: passHash, role: 'MASTER_ADMIN', isActive: true, tokenVersion: 0 },
    { _id: ids.deactivated, name: 'Deactivated User', email: 'disabled.p1@test.local', password: passHash, role: 'STUDENT', isActive: false, tokenVersion: 0 },
    { _id: ids.invalidRoleUser, name: 'Corrupted Role User', email: 'badrole.p1@test.local', password: passHash, role: 'SUPER_HACKER', isActive: true, tokenVersion: 0 },
  ];
  seedUsers.forEach((u) => usersStore.set(u._id.toString(), { ...u }));

  shopsStore.set(ids.shop.toString(), { _id: ids.shop, name: 'Test Shop', collegeId: new mongoose.Types.ObjectId(), foodCourtId: new mongoose.Types.ObjectId(), vendorId: ids.vendor });
  shopsStore.set(ids.otherShop.toString(), { _id: ids.otherShop, name: 'Other Shop', collegeId: new mongoose.Types.ObjectId(), foodCourtId: new mongoose.Types.ObjectId(), vendorId: ids.otherVendor });

  partnersStore.set(ids.partnerUser.toString(), {
    _id: ids.partnerDoc,
    userId: ids.partnerUser,
    studentId: 'STU-PTR-1',
    hostelId: ids.hostel,
    primaryBlockId: ids.block,
    applicationStatus: 'APPROVED',
    verificationStatus: 'APPROVED',
    isSuspended: false,
    isActive: true,
    isOnline: true,
    totalDeliveries: 3,
    totalEarnings: 4500,
    paidEarnings: 1500,
    rating: 4.9,
    toObject() { return { ...this }; },
  });
  partnersStore.set(ids.otherPartnerUser.toString(), {
    _id: ids.otherPartnerDoc,
    userId: ids.otherPartnerUser,
    studentId: 'STU-PTR-2',
    hostelId: ids.hostel,
    primaryBlockId: ids.block,
    applicationStatus: 'APPROVED',
    verificationStatus: 'APPROVED',
    isSuspended: false,
    isActive: true,
    isOnline: true,
    toObject() { return { ...this }; },
  });

  mmOrdersStore.set(ids.mmOrder.toString(), {
    _id: ids.mmOrder,
    orderNumber: 'MM-900001',
    studentId: ids.student,
    assignedPartnerId: ids.partnerDoc,
    orderStatus: 'OUT_FOR_DELIVERY',
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PENDING',
    total: 15000,
    deliveryOtp: '4321',
    toObject() { return { ...this }; },
    async save() { return this; },
  });
  mmOrdersStore.set(ids.otherPartnerOrder.toString(), {
    _id: ids.otherPartnerOrder,
    orderNumber: 'MM-900002',
    studentId: ids.otherStudent,
    assignedPartnerId: ids.otherPartnerDoc,
    orderStatus: 'ACCEPTED',
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PENDING',
    total: 20000,
    toObject() { return { ...this }; },
    async save() { return this; },
  });

  // Save originals and stub Mongoose model query methods in memory
  const originals = {
    UserFindOne: User.findOne,
    UserFindById: User.findById,
    UserCreate: User.create,
    UserCount: User.countDocuments,
    ConsentCreate: ConsentRecord.create,
    ShopFind: Shop.find,
    ShopFindById: Shop.findById,
    ShopCount: Shop.countDocuments,
    MenuFindById: MenuItem.findById,
    OrderCount: Order.countDocuments,
    PartnerFindOne: MinuteManPartner.findOne,
    PartnerFindById: MinuteManPartner.findById,
    PartnerFind: MinuteManPartner.find,
    MMOrderFind: MinuteManOrder.find,
    MMOrderFindById: MinuteManOrder.findById,
    MMOrderCount: MinuteManOrder.countDocuments,
    MMHostelFindById: MinuteManHostel.findById,
    MMBlockFindOne: MinuteManBlock.findOne,
    CollectionAmount: CollectionService.getCollectionAmount,
    SettingFindOne: MinuteManSetting.findOne,
  };

  User.findOne = (q = {}) => {
    for (const u of usersStore.values()) {
      if (q.email && u.email === q.email) return makeChainQuery(wrapUserDoc(u, usersStore));
      if (q.registrationNumber && u.registrationNumber === q.registrationNumber) return makeChainQuery(wrapUserDoc(u, usersStore));
      if (q.teacherUID && u.teacherUID === q.teacherUID) return makeChainQuery(wrapUserDoc(u, usersStore));
    }
    return makeChainQuery(null);
  };
  User.findById = (id) => {
    const raw = id ? usersStore.get(id.toString()) : null;
    return makeChainQuery(wrapUserDoc(raw, usersStore));
  };
  User.create = async (data) => {
    const newId = new mongoose.Types.ObjectId();
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(data.password, salt);
    const stored = { ...data, _id: newId, password: hashedPassword };
    usersStore.set(newId.toString(), stored);
    return wrapUserDoc(stored, usersStore);
  };
  User.countDocuments = async () => usersStore.size;
  ConsentRecord.create = async (arr) => arr;
  Shop.find = (q = {}) => {
    const matches = Array.from(shopsStore.values()).filter((s) =>
      q.vendorId ? s.vendorId?.toString() === q.vendorId?.toString() : true
    );
    return makeChainQuery(matches);
  };
  Shop.findById = (id) => makeChainQuery(shopsStore.get(id?.toString()) || null);
  Shop.countDocuments = async () => shopsStore.size;
  Order.countDocuments = async () => mmOrdersStore.size;
  MenuItem.findById = (id) => {
    if (id?.toString() === ids.otherShop.toString()) {
      return makeChainQuery({ _id: id, shopId: ids.otherShop, name: 'Foreign Dish', save: async function () { return this; } });
    }
    return makeChainQuery({ _id: id || new mongoose.Types.ObjectId(), shopId: ids.shop, name: 'Own Dish', save: async function () { return this; } });
  };
  MinuteManPartner.findOne = (q = {}) => {
    if (q.userId) return makeChainQuery(partnersStore.get(q.userId.toString()) || null);
    return makeChainQuery(null);
  };
  MinuteManPartner.findById = (id) => {
    for (const p of partnersStore.values()) {
      if (p._id.toString() === id?.toString()) {
        return makeChainQuery({
          ...p,
          async save() {
            partnersStore.set(this.userId.toString(), this);
            return this;
          },
        });
      }
    }
    return makeChainQuery(null);
  };
  MinuteManPartner.find = () => makeChainQuery(Array.from(partnersStore.values()));
  MinuteManOrder.find = () => makeChainQuery([]);
  MinuteManOrder.findById = (id) => makeChainQuery(mmOrdersStore.get(id?.toString()) || null);
  MinuteManOrder.countDocuments = async () => mmOrdersStore.size;
  MinuteManHostel.findById = (id) => makeChainQuery({ _id: id, name: 'BH-1', isActive: true, category: 'BOYS' });
  MinuteManBlock.findOne = (q) => makeChainQuery({ _id: q._id, hostelId: q.hostelId, name: 'Block A', isActive: true, isDeliveryEligible: true });
  CollectionService.getCollectionAmount = async (orderId) => ({
    orderId,
    amountPaise: 15000,
    amountRupees: '150.00',
  });
  MinuteManSetting.findOne = () => makeChainQuery({ maxActiveOrdersPerPartner: 2 });

  // Build real Express application mounting real Phase 1 and financial route modules
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/shops', shopRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/minuteman', mmAdminRoutes);
  app.use('/api/minuteman', mmPartnerRoutes);
  app.use('/api/minuteman', mmSettlementRoutes);
  app.use('/api/minuteman', mmCollectionRoutes);
  app.use('/api/minuteman', mmPaymentRoutes);
  app.use('/api/minuteman', mmRefundRoutes);
  app.use('/api/minuteman', mmReconciliationRoutes);
  app.use('/api/minuteman', mmOrderRoutes);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function apiRequest(method, urlPath, { token, body, formData } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let fetchBody;
    if (formData) {
      fetchBody = formData;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify(body);
    }
    const response = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: fetchBody });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) {}
    return { status: response.status, json, text };
  }

  try {
    // =========================================================================
    // SECTION 1: AUTHENTICATION SECURITY & FAIL-CLOSED GUARANTEES
    // =========================================================================
    console.log('--- Section 1: Authentication Security & Fail-Closed Tests ---');

    await runTest('Database disconnected rejects login fail-closed (503) — blocks shivansh, demo, and vendor substring emails', async () => {
      setMongooseReadyState(0);
      for (const email of ['shivanshteotia1803@gmail.com', 'student@demo.com', 'admin@demo.com', 'fakevendor@evil.com']) {
        const res = await apiRequest('POST', '/api/auth/login', { body: { email, password: 'anything' } });
        assert.strictEqual(res.status, 503, `Expected 503 for ${email} while DB disconnected, got ${res.status}`);
      }
      setMongooseReadyState(1);
    });

    await runTest('Vendor substring bypass rejected even when DB is connected (email="hacker_vendor@test.local")', async () => {
      setMongooseReadyState(1);
      const res = await apiRequest('POST', '/api/auth/login', {
        body: { email: 'hacker_vendor@test.local', password: 'StrongPass@123' },
      });
      assert.strictEqual(res.status, 401);
    });

    await runTest('Login rejects missing password (400), missing user (401), and wrong password (401)', async () => {
      setMongooseReadyState(1);
      const missingPwd = await apiRequest('POST', '/api/auth/login', { body: { email: 'student.p1@test.local' } });
      assert.strictEqual(missingPwd.status, 400);

      const unknownUser = await apiRequest('POST', '/api/auth/login', { body: { email: 'nobody@test.local', password: 'StrongPass@123' } });
      assert.strictEqual(unknownUser.status, 401);

      const wrongPwd = await apiRequest('POST', '/api/auth/login', { body: { email: 'student.p1@test.local', password: 'WrongPassword!' } });
      assert.strictEqual(wrongPwd.status, 401);
    });

    await runTest('Login rejects deactivated account (403) and invalid role (403)', async () => {
      setMongooseReadyState(1);
      const disabledRes = await apiRequest('POST', '/api/auth/login', {
        body: { email: 'disabled.p1@test.local', password: 'StrongPass@123' },
      });
      assert.strictEqual(disabledRes.status, 403);

      const badRoleRes = await apiRequest('POST', '/api/auth/login', {
        body: { email: 'badrole.p1@test.local', password: 'StrongPass@123' },
      });
      assert.strictEqual(badRoleRes.status, 403);
    });

    await runTest('Public registration blocks privileged & operational role self-assignment (403)', async () => {
      setMongooseReadyState(1);
      for (const badRole of ['ADMIN', 'MASTER_ADMIN', 'VENDOR', 'DELIVERY_PARTNER']) {
        const res = await apiRequest('POST', '/api/auth/register', {
          body: {
            name: 'Attacker',
            email: `attacker_${badRole}@test.local`,
            password: 'Password@123',
            role: badRole,
            termsAccepted: true,
            privacyPolicyAcknowledged: true,
          },
        });
        assert.strictEqual(res.status, 403, `Registration with role=${badRole} must return 403, got ${res.status}`);
      }
    });

    await runTest('Public registration succeeds for STUDENT default with hashed password & works with login', async () => {
      setMongooseReadyState(1);
      const regRes = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: 'Fresh Campus Member',
          email: 'fresh.member@test.local',
          password: 'FreshPass@123',
          termsAccepted: true,
          privacyPolicyAcknowledged: true,
        },
      });
      assert.strictEqual(regRes.status, 201);
      assert.strictEqual(regRes.json.role, 'STUDENT');
      assert.ok(regRes.json.token);

      const loginRes = await apiRequest('POST', '/api/auth/login', {
        body: { email: 'fresh.member@test.local', password: 'FreshPass@123' },
      });
      assert.strictEqual(loginRes.status, 200);
      assert.strictEqual(loginRes.json.role, 'STUDENT');
    });

    await runTest('Middleware protect rejects missing/invalid/expired/non-ObjectId/synthetic JWTs cleanly', async () => {
      setMongooseReadyState(1);
      // No token
      assert.strictEqual((await apiRequest('GET', '/api/auth/me')).status, 401);
      // Invalid signature
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: 'invalid.jwt.token' })).status, 401);
      // Expired JWT
      const expiredToken = jwt.sign({ id: ids.student.toString() }, process.env.JWT_SECRET, { expiresIn: '-10s' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: expiredToken })).status, 401);
      // Missing / non-ObjectId subject (blocks old demo_ tokens)
      const noSub = jwt.sign({ role: 'ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: noSub })).status, 401);
      const demoSub = jwt.sign({ id: 'demo_12345', role: 'MASTER_ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: demoSub })).status, 401);
      // Synthetic hardcoded IDs removed: must return 401 when not in DB (and 503 when DB down)
      for (const legacyHardcodedId of ['6a997c4daf5b10ed047932fb', '6a99796e658e0c61760c4d2c', '6a99796e658e0c61760c4d2b']) {
        const synToken = jwt.sign({ id: legacyHardcodedId, role: 'ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
        assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: synToken })).status, 401);
      }
      // DB down fails closed 503 even with valid signed token
      const validStuToken = jwt.sign({ id: ids.student.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
      setMongooseReadyState(0);
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: validStuToken })).status, 503);
      setMongooseReadyState(1);
    });

    await runTest('Middleware protect rejects deleted user (401), deactivated user (403), and rotated tokenVersion (401)', async () => {
      setMongooseReadyState(1);
      const deletedToken = jwt.sign({ id: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: deletedToken })).status, 401);

      const disabledToken = jwt.sign({ id: ids.deactivated.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: disabledToken })).status, 403);

      const badRoleToken = jwt.sign({ id: ids.invalidRoleUser.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
      assert.strictEqual((await apiRequest('GET', '/api/auth/me', { token: badRoleToken })).status, 403);

      // Simulate password change incrementing tokenVersion -> previous token rejected
      const staleToken = jwt.sign({ id: ids.student.toString(), tokenVersion: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });
      const pwdRes = await apiRequest('PUT', '/api/profile', {
        token: staleToken,
        body: { password: 'NewRotatedPassword@123' },
      });
      assert.strictEqual(pwdRes.status, 200);
      const retryAfterRotate = await apiRequest('GET', '/api/auth/me', { token: staleToken });
      assert.strictEqual(retryAfterRotate.status, 401);
      // Restore student password & tokenVersion for matrix tests
      const stu = usersStore.get(ids.student.toString());
      stu.password = passHash;
      stu.tokenVersion = 0;
    });

    // =========================================================================
    // SECTION 2: REAL HTTP LOGIN + ROLE AUTHORIZATION MATRIX & OWNERSHIP
    // =========================================================================
    console.log('\n--- Section 2: HTTP Role Authorization Matrix & Ownership Tests ---');

    const loginTokens = {};
    for (const [roleKey, email] of [
      ['STUDENT', 'student.p1@test.local'],
      ['OTHER_STUDENT', 'other.student.p1@test.local'],
      ['VENDOR', 'cafe.p1@test.local'],
      ['DELIVERY_PARTNER', 'partner.p1@test.local'],
      ['ADMIN', 'admin.p1@test.local'],
      ['MASTER_ADMIN', 'master.p1@test.local'],
    ]) {
      const loginRes = await apiRequest('POST', '/api/auth/login', {
        body: { email, password: 'StrongPass@123' },
      });
      assert.strictEqual(loginRes.status, 200, `Login for ${roleKey} must return 200`);
      loginTokens[roleKey] = loginRes.json.token;
    }

    await runTest('RBAC Matrix: STUDENT blocked from ADMIN, MASTER_ADMIN, VENDOR, and DELIVERY_PARTNER routes', async () => {
      const t = loginTokens.STUDENT;
      assert.strictEqual((await apiRequest('GET', '/api/profile', { token: t })).status, 200);
      assert.strictEqual((await apiRequest('GET', '/api/admin/dashboard', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/financial/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/shops/my-shop', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/partner/orders/active', { token: t })).status, 404);
    });

    await runTest('RBAC Matrix: VENDOR allowed own shop, blocked from foreign menu, ADMIN, MASTER_ADMIN, and PARTNER routes', async () => {
      const t = loginTokens.VENDOR;
      assert.strictEqual((await apiRequest('GET', '/api/shops/my-shop', { token: t })).status, 200);
      // Cross-vendor ownership rejection
      assert.strictEqual((await apiRequest('PUT', `/api/menu/${ids.otherShop}`, { token: t, body: { name: 'Hacked' } })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/admin/dashboard', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/financial/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/partner/orders/active', { token: t })).status, 403);
    });

    await runTest('RBAC Matrix: DELIVERY_PARTNER allowed own active orders, blocked from foreign orders, ADMIN, VENDOR & financial routes', async () => {
      const t = loginTokens.DELIVERY_PARTNER;
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/partner/orders/active', { token: t })).status, 200);
      // Cross-partner order ownership rejection
      assert.strictEqual(
        (await apiRequest('PUT', `/api/minuteman/partner/orders/${ids.otherPartnerOrder}/status`, { token: t, body: { nextStatus: 'PICKED_UP' } })).status,
        403
      );
      assert.strictEqual((await apiRequest('GET', '/api/admin/dashboard', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/financial/overview', { token: t })).status, 403);
      assert.strictEqual((await apiRequest('GET', '/api/shops/my-shop', { token: t })).status, 403);
    });

    await runTest('Collection amount endpoint enforces student/assigned-partner/admin ownership (blocks unrelated student)', async () => {
      const ownerRes = await apiRequest('GET', `/api/minuteman/collections/amount/${ids.mmOrder}`, { token: loginTokens.STUDENT });
      assert.strictEqual(ownerRes.status, 200);

      const partnerRes = await apiRequest('GET', `/api/minuteman/collections/amount/${ids.mmOrder}`, { token: loginTokens.DELIVERY_PARTNER });
      assert.strictEqual(partnerRes.status, 200);

      const unrelatedRes = await apiRequest('GET', `/api/minuteman/collections/amount/${ids.mmOrder}`, { token: loginTokens.OTHER_STUDENT });
      assert.strictEqual(unrelatedRes.status, 403);
    });

    await runTest('RBAC Matrix: Ordinary ADMIN allowed ops admin, DENIED (403) on ALL Master Admin financial endpoints', async () => {
      const t = loginTokens.ADMIN;
      assert.strictEqual((await apiRequest('GET', '/api/admin/dashboard', { token: t })).status, 200);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/partners', { token: t })).status, 200);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/partner/orders/active', { token: t })).status, 403);

      for (const ep of [
        '/api/minuteman/admin/financial/overview',
        '/api/minuteman/admin/collections',
        '/api/minuteman/admin/payments',
        '/api/minuteman/admin/refunds',
        '/api/minuteman/admin/earnings',
        '/api/minuteman/admin/settlements',
        '/api/minuteman/admin/settlements/health',
        '/api/minuteman/admin/reconciliation',
      ]) {
        const res = await apiRequest('GET', ep, { token: t });
        assert.strictEqual(res.status, 403, `Expected 403 for ADMIN on ${ep}, got ${res.status}`);
      }
    });

    await runTest('RBAC Matrix: MASTER_ADMIN accesses unified admin dashboard & Minute Man order inspection', async () => {
      const t = loginTokens.MASTER_ADMIN;
      assert.strictEqual((await apiRequest('GET', '/api/admin/dashboard', { token: t })).status, 200);
      assert.strictEqual((await apiRequest('GET', '/api/minuteman/admin/partners', { token: t })).status, 200);
      const orderRes = await apiRequest('GET', `/api/minuteman/orders/${ids.mmOrder}`, { token: t });
      assert.strictEqual(orderRes.status, 200);
    });

    await runTest('Partner approval promotes campus STUDENT account to persisted DELIVERY_PARTNER role cleanly', async () => {
      const candidateUserId = new mongoose.Types.ObjectId();
      const candidatePartnerId = new mongoose.Types.ObjectId();
      usersStore.set(candidateUserId.toString(), {
        _id: candidateUserId,
        name: 'Applicant Student',
        email: 'applicant@test.local',
        password: passHash,
        role: 'STUDENT',
        isActive: true,
        tokenVersion: 0,
      });
      partnersStore.set(candidateUserId.toString(), {
        _id: candidatePartnerId,
        userId: candidateUserId,
        studentId: 'STU-NEW',
        hostelId: ids.hostel,
        primaryBlockId: ids.block,
        applicationStatus: 'PENDING',
        verificationStatus: 'PENDING',
        isSuspended: false,
        isActive: true,
        async save() {
          partnersStore.set(candidateUserId.toString(), this);
          return this;
        },
      });

      await PartnerService.adminApprovePartner(candidatePartnerId.toString(), ids.admin.toString());
      const promotedUser = usersStore.get(candidateUserId.toString());
      assert.strictEqual(promotedUser.role, 'DELIVERY_PARTNER');
    });

    // =========================================================================
    // SECTION 3: SETTLEMENT HEALTH ROUTE SHADOWING & PROFILE UPLOAD CONTRACT
    // =========================================================================
    console.log('\n--- Section 3: Settlement Health Route & HTTP Profile Upload Tests ---');

    await runTest('Settlement health route /api/minuteman/admin/settlements/health reaches getSettlementHealth (NOT shadowed by /:id)', async () => {
      const origVerify = SettlementService.verifyTransactionCapability;
      SettlementService.verifyTransactionCapability = async () => ({
        capable: true,
        reason: 'Mock healthy capability verified',
        topology: 'TestReplicaSet',
        deploymentRequirement: 'None',
      });

      try {
        const res = await apiRequest('GET', '/api/minuteman/admin/settlements/health', {
          token: loginTokens.MASTER_ADMIN,
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.json.capable, true);
        assert.strictEqual(res.json.topology, 'TestReplicaSet');
      } finally {
        SettlementService.verifyTransactionCapability = origVerify;
      }
    });

    await runTest('Profile upload accepts canonical "image" and backward-compatible "profileImage" multipart uploads', async () => {
      // Minimal valid 1x1 PNG bytes
      const pngBytes = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );

      // 1. Upload via canonical field "image" with malicious path filename
      const fd1 = new FormData();
      fd1.append('image', new Blob([pngBytes], { type: 'image/png' }), '../../evil_payload.png');
      const res1 = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fd1,
      });
      assert.strictEqual(res1.status, 200, `Canonical "image" upload failed: ${res1.text}`);
      assert.ok(res1.json.imageUrl.startsWith('/uploads/profiles/profile-'));
      assert.ok(res1.json.imageUrl.endsWith('.png'));
      assert.ok(!res1.json.imageUrl.includes('evil_payload'));
      const file1Path = path.join(__dirname, 'public', res1.json.imageUrl);
      assert.ok(fs.existsSync(file1Path), 'Uploaded file 1 must exist on disk');
      createdFiles.push(file1Path);

      // 2. Upload via legacy field "profileImage" and confirm replacement unlinks previous file
      const fd2 = new FormData();
      fd2.append('profileImage', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' }), 'avatar.jpg');
      const res2 = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fd2,
      });
      assert.strictEqual(res2.status, 200, `Legacy "profileImage" upload failed: ${res2.text}`);
      assert.ok(res2.json.imageUrl.endsWith('.jpg'));
      assert.strictEqual(fs.existsSync(file1Path), false, 'Replaced previous avatar should be unlinked from disk');
      const file2Path = path.join(__dirname, 'public', res2.json.imageUrl);
      assert.ok(fs.existsSync(file2Path), 'Uploaded file 2 must exist on disk');
      createdFiles.push(file2Path);
    });

    await runTest('Profile upload rejects invalid extension, mismatched MIME type, and empty upload with 400', async () => {
      // Malicious script masquerading with image MIME
      const fdBadExt = new FormData();
      fdBadExt.append('image', new Blob(['alert(1)'], { type: 'image/png' }), 'exploit.html');
      const resBadExt = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fdBadExt,
      });
      assert.strictEqual(resBadExt.status, 400);

      // PNG extension with octet-stream MIME
      const fdBadMime = new FormData();
      fdBadMime.append('image', new Blob(['binary'], { type: 'application/octet-stream' }), 'binary.png');
      const resBadMime = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fdBadMime,
      });
      assert.strictEqual(resBadMime.status, 400);

      // Unexpected field name
      const fdWrongField = new FormData();
      fdWrongField.append('avatar', new Blob([Buffer.from('img')], { type: 'image/png' }), 'pic.png');
      const resWrongField = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fdWrongField,
      });
      assert.strictEqual(resWrongField.status, 400);

      // Empty upload
      const fdEmpty = new FormData();
      const resEmpty = await apiRequest('POST', '/api/profile/image', {
        token: loginTokens.STUDENT,
        formData: fdEmpty,
      });
      assert.strictEqual(resEmpty.status, 400);
    });
  } finally {
    // Cleanup temporary disk uploads
    for (const filePath of createdFiles) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (e) {}
    }

    // Restore stubs
    User.findOne = originals.UserFindOne;
    User.findById = originals.UserFindById;
    User.create = originals.UserCreate;
    User.countDocuments = originals.UserCount;
    ConsentRecord.create = originals.ConsentCreate;
    Shop.find = originals.ShopFind;
    Shop.findById = originals.ShopFindById;
    Shop.countDocuments = originals.ShopCount;
    MenuItem.findById = originals.MenuFindById;
    Order.countDocuments = originals.OrderCount;
    MinuteManPartner.findOne = originals.PartnerFindOne;
    MinuteManPartner.findById = originals.PartnerFindById;
    MinuteManPartner.find = originals.PartnerFind;
    MinuteManOrder.find = originals.MMOrderFind;
    MinuteManOrder.findById = originals.MMOrderFindById;
    MinuteManOrder.countDocuments = originals.MMOrderCount;
    MinuteManHostel.findById = originals.MMHostelFindById;
    MinuteManBlock.findOne = originals.MMBlockFindOne;
    CollectionService.getCollectionAmount = originals.CollectionAmount;
    MinuteManSetting.findOne = originals.SettingFindOne;
    setMongooseReadyState(0);

    await new Promise((resolve) => server.close(resolve));
  }

  console.log('\n====================================================================');
  console.log(`  PHASE 1 AUTH & RBAC RESULT: ${passed} / ${testIdx} TESTS PASSED (${failed} FAILED)`);
  console.log('====================================================================\n');
  process.exit(failed > 0 ? 1 : 0);
}

runPhase1Suite().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
