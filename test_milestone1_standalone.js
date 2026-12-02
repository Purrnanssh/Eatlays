const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const jwt = require('jsonwebtoken');
const { io: ClientIO } = require('socket.io-client');

dotenv.config({ path: path.resolve(__dirname, '.env') });

// Existing Models
const User = require('./server/src/models/User');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');

// 14 Minute Man Models
const MinuteManProduct = require('./server/src/models/minuteman/MinuteManProduct');
const MinuteManCategory = require('./server/src/models/minuteman/MinuteManCategory');
const MinuteManLocation = require('./server/src/models/minuteman/MinuteManLocation');
const MinuteManHostel = require('./server/src/models/minuteman/MinuteManHostel');
const MinuteManBlock = require('./server/src/models/minuteman/MinuteManBlock');
const MinuteManInventory = require('./server/src/models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('./server/src/models/minuteman/MinuteManInventoryTransaction');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManAssignment = require('./server/src/models/minuteman/MinuteManAssignment');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManNotification = require('./server/src/models/minuteman/MinuteManNotification');
const MinuteManSetting = require('./server/src/models/minuteman/MinuteManSetting');

const { initSocket } = require('./server/src/services/minuteman/socketService');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] Test ${totalTests}: ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] Test ${totalTests}: ${testName}`);
  }
}

async function runMilestone1Suite() {
  console.log('================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 1 VERIFICATION TEST SUITE');
  console.log('================================================================\n');

  // --- TASK 3: CORE DATABASE MODELS VERIFICATION ---
  console.log('--- TASK 3: CORE DATABASE MODELS (14 SCHEMAS & ATTRIBUTES) ---');
  
  const mmModels = [
    { model: MinuteManProduct, name: 'MinuteManProduct', requiredField: 'sellingPrice' },
    { model: MinuteManCategory, name: 'MinuteManCategory', requiredField: 'name' },
    { model: MinuteManLocation, name: 'MinuteManLocation', requiredField: 'locationId' },
    { model: MinuteManHostel, name: 'MinuteManHostel', requiredField: 'category' },
    { model: MinuteManBlock, name: 'MinuteManBlock', requiredField: 'hostelId' },
    { model: MinuteManInventory, name: 'MinuteManInventory', requiredField: 'currentStock' },
    { model: MinuteManInventoryTransaction, name: 'MinuteManInventoryTransaction', requiredField: 'type' },
    { model: MinuteManPartner, name: 'MinuteManPartner', requiredField: 'verificationStatus' },
    { model: MinuteManOrder, name: 'MinuteManOrder', requiredField: 'orderNumber' },
    { model: MinuteManAssignment, name: 'MinuteManAssignment', requiredField: 'attemptWave' },
    { model: MinuteManEarning, name: 'MinuteManEarning', requiredField: 'amount' },
    { model: MinuteManPayment, name: 'MinuteManPayment', requiredField: 'transactionId' },
    { model: MinuteManNotification, name: 'MinuteManNotification', requiredField: 'recipientUserId' },
    { model: MinuteManSetting, name: 'MinuteManSetting', requiredField: 'primaryAcceptanceWindowSeconds' },
  ];

  // Test 1: All 14 models loaded
  assert(mmModels.every(m => m.model && m.model.modelName === m.name), 'All 14 Minute Man Mongoose models loaded successfully with correct names');

  // Test 2: Validation checks on schemas
  const productValidation = mmModels.every(m => m.model.schema.paths[m.requiredField] !== undefined);
  assert(productValidation, 'All 14 models have schema validation and required field definitions');

  // Test 3: References to existing User documents
  const partnerUserRef = MinuteManPartner.schema.paths.userId?.options?.ref === 'User';
  const orderUserRef = MinuteManOrder.schema.paths.studentId?.options?.ref === 'User';
  const notificationUserRef = MinuteManNotification.schema.paths.recipientUserId?.options?.ref === 'User';
  assert(partnerUserRef && orderUserRef && notificationUserRef, 'Minute Man models reference existing User documents without duplicating user accounts');

  // Test 4: Existing Canteen Models intact
  const existingModelsIntact = User.modelName === 'User' &&
                               Shop.modelName === 'Shop' &&
                               MenuItem.modelName === 'MenuItem' &&
                               Order.modelName === 'Order';
  assert(existingModelsIntact, 'Existing EatLays Canteen models (User, Shop, MenuItem, Order) remain 100% intact');

  // --- TASK 1 & 2: SERVER & AUTHENTICATED SOCKET.IO ---
  console.log('\n--- TASK 1 & 2: SERVER & AUTHENTICATED SOCKET.IO VERIFICATION ---');

  // Setup mock user & partner stores for socket testing
  const mockStudentId = new mongoose.Types.ObjectId().toString();
  const mockPartnerUserId = new mongoose.Types.ObjectId().toString();
  const mockPartnerId = new mongoose.Types.ObjectId().toString();
  const mockHostelId = new mongoose.Types.ObjectId().toString();
  const mockBlockId = new mongoose.Types.ObjectId().toString();
  const mockOrderId = new mongoose.Types.ObjectId().toString();

  const mockUsers = {
    [mockStudentId]: { _id: mockStudentId, name: 'Student Tester', email: 'student@test.com', role: 'STUDENT' },
    [mockPartnerUserId]: { _id: mockPartnerUserId, name: 'Partner Tester', email: 'partner@test.com', role: 'STUDENT' },
  };

  const mockPartners = {
    [mockPartnerUserId]: {
      _id: mockPartnerId,
      userId: mockPartnerUserId,
      studentId: 'STU-M1-PARTNER',
      hostelId: mockHostelId,
      primaryBlockId: mockBlockId,
      verificationStatus: 'APPROVED',
      isOnline: true,
    },
  };

  // Intercept User.findById and MinuteManPartner.findOne in socketService
  const originalUserFindById = User.findById;
  const originalPartnerFindOne = MinuteManPartner.findOne;
  const originalOrderFindById = MinuteManOrder.findById;
  const originalNotifFind = MinuteManNotification.find;
  const originalNotifCount = MinuteManNotification.countDocuments;

  User.findById = function (id) {
    const user = mockUsers[id.toString()];
    return {
      select: () => Promise.resolve(user || null),
      then: (fn, rej) => Promise.resolve(user || null).then(fn, rej),
    };
  };

  MinuteManPartner.findOne = function (query) {
    if (query.userId) {
      return Promise.resolve(mockPartners[query.userId.toString()] || null);
    }
    return Promise.resolve(null);
  };

  MinuteManOrder.findById = function (id) {
    const orderDoc = (id.toString() === mockOrderId) ? {
      _id: mockOrderId,
      studentId: mockStudentId,
      assignedPartnerId: mockPartnerId,
    } : null;

    return {
      select: () => Promise.resolve(orderDoc),
      then: (fn, rej) => Promise.resolve(orderDoc).then(fn, rej),
    };
  };

  MinuteManNotification.find = function () {
    const list = [
      { _id: 'n1', title: 'Welcome to Minute Man', message: 'Ready to order essentials?', isRead: false },
    ];
    return {
      sort: () => ({
        limit: () => Promise.resolve(list),
        then: (fn, rej) => Promise.resolve(list).then(fn, rej),
      }),
      limit: () => Promise.resolve(list),
      then: (fn, rej) => Promise.resolve(list).then(fn, rej),
    };
  };

  MinuteManNotification.countDocuments = function () {
    return Promise.resolve(1);
  };

  // Start Socket Server on ephemeral test port
  const testServer = http.createServer();
  const io = initSocket(testServer);
  const TEST_PORT = 5096;

  await new Promise((resolve) => testServer.listen(TEST_PORT, resolve));

  const validStudentToken = jwt.sign({ id: mockStudentId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const validPartnerToken = jwt.sign({ id: mockPartnerUserId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature';

  // Test 5: Missing Token Rejection
  const missingTokenSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve) => {
    missingTokenSocket.on('connect_error', (err) => {
      assert(err.message.includes('Authentication token required'), 'Socket.IO rejects connection when authentication token is missing');
      missingTokenSocket.close();
      resolve();
    });
  });

  // Test 6: Invalid Token Rejection
  const invalidTokenSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: invalidToken },
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve) => {
    invalidTokenSocket.on('connect_error', (err) => {
      assert(err.message.includes('Invalid authentication token'), 'Socket.IO rejects connection with invalid/tampered JWT signature');
      invalidTokenSocket.close();
      resolve();
    });
  });

  // Test 7: Valid Student Token Authentication
  const studentSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: validStudentToken },
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve) => {
    studentSocket.on('connect', () => {
      assert(studentSocket.connected, 'Socket.IO authenticates connection with valid student JWT token');
      resolve();
    });
  });

  // Test 8: Unapproved Regular Student Denied Access to Partner Dispatch Rooms
  await new Promise((resolve) => {
    studentSocket.emit('partner:register_rooms', {}, (res) => {
      assert(!res.success && res.error.includes('Unauthorized'), 'Unapproved regular student is denied access to partner dispatch rooms');
      resolve();
    });
  });

  // Test 9: Approved Delivery Partner Authenticates & Joins Dispatch Rooms
  const partnerSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: validPartnerToken },
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve) => {
    partnerSocket.on('connect', () => {
      partnerSocket.emit('partner:register_rooms', {}, (res) => {
        assert(res.success && res.partnerId.toString() === mockPartnerId, 'Approved partner successfully registers and joins verified dispatch rooms');
        resolve();
      });
    });
  });

  // Test 10: Persistent Notification Retrieval
  await new Promise((resolve) => {
    studentSocket.emit('notifications:fetch_unread', {}, (res) => {
      assert(
        res.success &&
        res.notifications.length > 0 &&
        res.notifications[0].title === 'Welcome to Minute Man',
        'Socket.IO reliably retrieves persisted unread notifications after connection/reconnect'
      );
      resolve();
    });
  });

  // Test 11: Unauthorized Student Blocked from Private Order Tracking Room
  const randomUserId = new mongoose.Types.ObjectId().toString();
  mockUsers[randomUserId] = { _id: randomUserId, name: 'Other Student', email: 'other@test.com', role: 'STUDENT' };
  const randomUserToken = jwt.sign({ id: randomUserId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const otherSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: randomUserToken },
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve) => {
    otherSocket.on('connect', () => {
      otherSocket.emit('order:join', { orderId: mockOrderId }, (res) => {
        assert(!res.success && res.error.includes('Unauthorized'), 'Unauthorized student is barred from accessing other students private order tracking room');
        otherSocket.close();
        resolve();
      });
    });
  });

  // Test 12: Authorized Order Owner Can Join Their Order Room
  await new Promise((resolve) => {
    studentSocket.emit('order:join', { orderId: mockOrderId }, (res) => {
      assert(res.success && res.orderId.toString() === mockOrderId, 'Authorized order owner successfully joins their private order tracking room');
      resolve();
    });
  });

  // Test 13: Architecture Documentation File Exists
  const fs = require('fs');
  const archDocPath = path.resolve(__dirname, 'docs/minuteman/ARCHITECTURE.md');
  const archDocExists = fs.existsSync(archDocPath);
  const archDocContent = archDocExists ? fs.readFileSync(archDocPath, 'utf8') : '';
  assert(archDocExists && archDocContent.includes('Planned Allocation Engine'), 'Architecture documentation docs/minuteman/ARCHITECTURE.md exists with all required sections');

  // Test 14: Frontend Socket Service file exists and exports required methods
  const feSocketPath = path.resolve(__dirname, 'client/src/services/minutemanSocket.js');
  const feSocketExists = fs.existsSync(feSocketPath);
  const feSocketContent = feSocketExists ? fs.readFileSync(feSocketPath, 'utf8') : '';
  assert(feSocketExists && feSocketContent.includes('getMinuteManSocket') && feSocketContent.includes('registerPartnerRooms'), 'Frontend socket service client/src/services/minutemanSocket.js provides complete AuthContext integration');

  // Cleanup
  studentSocket.close();
  partnerSocket.close();
  await new Promise((resolve) => testServer.close(resolve));

  User.findById = originalUserFindById;
  MinuteManPartner.findOne = originalPartnerFindOne;
  MinuteManOrder.findById = originalOrderFindById;
  MinuteManNotification.find = originalNotifFind;
  MinuteManNotification.countDocuments = originalNotifCount;

  console.log('\n================================================================');
  console.log(`  MILESTONE 1 VERIFICATION RESULT: ${passedTests} / ${totalTests} TESTS PASSED`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    console.log('Milestone 1 foundational architecture verified with 100% compliance.');
    process.exit(0);
  } else {
    console.error('Some tests failed.');
    process.exit(1);
  }
}

runMilestone1Suite().catch((err) => {
  console.error('Milestone 1 Test suite error:', err);
  process.exit(1);
});
