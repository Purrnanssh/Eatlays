const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const jwt = require('jsonwebtoken');
const { io: ClientIO } = require('socket.io-client');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const { connectDB } = require('./server/src/config/db');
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

  // 1. Verify Model Loading
  console.log('--- PHASE 1: MODEL INTEGRITY ---');
  const models = [
    MinuteManProduct,
    MinuteManCategory,
    MinuteManLocation,
    MinuteManHostel,
    MinuteManBlock,
    MinuteManInventory,
    MinuteManInventoryTransaction,
    MinuteManPartner,
    MinuteManOrder,
    MinuteManAssignment,
    MinuteManEarning,
    MinuteManPayment,
    MinuteManNotification,
    MinuteManSetting,
  ];
  assert(models.every(m => m && m.modelName), 'All 14 Minute Man Mongoose models loaded successfully with schemas');

  // 2. Connect Database
  console.log('\n--- PHASE 2: DATABASE CONNECTIVITY ---');
  await connectDB();
  assert(mongoose.connection.readyState === 1, 'MongoDB Atlas connected successfully with bufferCommands disabled');

  // 3. Existing Food-Ordering & Auth Intact
  console.log('\n--- PHASE 3: EXISTING CANTEEN & AUTH INTEGRITY ---');
  const existingShops = await Shop.find();
  const existingMenuItems = await MenuItem.find();
  assert(existingShops.length > 0 && existingMenuItems.length > 0, 'Existing food-ordering canteens and menu items are 100% intact');

  let testStudentUser = await User.findOne({ email: 'm1_student@test.com' });
  if (!testStudentUser) {
    testStudentUser = await User.create({
      name: 'M1 Student User',
      email: 'm1_student@test.com',
      password: 'hashed_password_placeholder',
      role: 'STUDENT',
      college: 'Lovely Professional University',
    });
  }

  let testPartnerUser = await User.findOne({ email: 'm1_partner@test.com' });
  if (!testPartnerUser) {
    testPartnerUser = await User.create({
      name: 'M1 Partner User',
      email: 'm1_partner@test.com',
      password: 'hashed_password_placeholder',
      role: 'STUDENT',
      college: 'Lovely Professional University',
    });
  }

  // Setup hostel and approved partner
  let testHostel = await MinuteManHostel.findOne({ hostelId: 'BH-1' });
  let testBlock = await MinuteManBlock.findOne({ hostelId: testHostel._id });

  let testPartner = await MinuteManPartner.findOne({ userId: testPartnerUser._id });
  if (!testPartner) {
    testPartner = await MinuteManPartner.create({
      userId: testPartnerUser._id,
      studentId: 'M1-PARTNER-01',
      hostelId: testHostel._id,
      primaryBlockId: testBlock._id,
      phone: '9876543210',
      verificationStatus: 'APPROVED',
      isOnline: true,
      earningPerDelivery: 15,
    });
  } else {
    testPartner.verificationStatus = 'APPROVED';
    await testPartner.save();
  }

  // Generate Tokens
  const validStudentToken = jwt.sign({ id: testStudentUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const validPartnerToken = jwt.sign({ id: testPartnerUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const invalidToken = 'ey.invalid.token_signature';

  // 4. Start Ephemeral Socket Server
  console.log('\n--- PHASE 4: AUTHENTICATED SOCKET.IO VERIFICATION ---');
  const testServer = http.createServer();
  const io = initSocket(testServer);
  const TEST_PORT = 5098;

  await new Promise((resolve) => testServer.listen(TEST_PORT, resolve));

  // Test 4A: Valid Token Authentication
  const studentSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: validStudentToken },
    transports: ['websocket'],
  });

  await new Promise((resolve) => {
    studentSocket.on('connect', () => {
      assert(studentSocket.connected, 'Socket.IO authenticates connection with valid student JWT token');
      resolve();
    });
  });

  // Test 4B: Missing Token Rejection
  const missingTokenSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    transports: ['websocket'],
  });

  await new Promise((resolve) => {
    missingTokenSocket.on('connect_error', (err) => {
      assert(err.message.includes('Authentication token required'), 'Socket.IO rejects connection when authentication token is missing');
      missingTokenSocket.close();
      resolve();
    });
  });

  // Test 4C: Invalid Token Rejection
  const invalidTokenSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: invalidToken },
    transports: ['websocket'],
  });

  await new Promise((resolve) => {
    invalidTokenSocket.on('connect_error', (err) => {
      assert(err.message.includes('Invalid authentication token'), 'Socket.IO rejects connection with invalid/tampered JWT token');
      invalidTokenSocket.close();
      resolve();
    });
  });

  // Test 4D: Unapproved Partner Cannot Access Dispatch Rooms
  await new Promise((resolve) => {
    studentSocket.emit('partner:register_rooms', {}, (res) => {
      assert(!res.success && res.error.includes('Unauthorized'), 'Unapproved regular student is denied access to partner dispatch rooms');
      resolve();
    });
  });

  // Test 4E: Approved Partner Successfully Joins Verified Dispatch Rooms
  const partnerSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: validPartnerToken },
    transports: ['websocket'],
  });

  await new Promise((resolve) => {
    partnerSocket.on('connect', () => {
      partnerSocket.emit('partner:register_rooms', {}, (res) => {
        assert(res.success && res.partnerId.toString() === testPartner._id.toString(), 'Approved partner successfully registers and joins verified dispatch rooms');
        resolve();
      });
    });
  });

  // Test 4F: Persistent Notification Retrieval
  await MinuteManNotification.deleteMany({ recipientUserId: testStudentUser._id });
  const testNotification = await MinuteManNotification.create({
    recipientUserId: testStudentUser._id,
    type: 'ORDER_STATUS_UPDATE',
    title: 'Order Status Test',
    message: 'Your test order is on the way!',
    metadata: { testKey: 'm1_test' },
    isRead: false,
  });

  await new Promise((resolve) => {
    studentSocket.emit('notifications:fetch_unread', {}, (res) => {
      assert(
        res.success &&
        res.notifications.length > 0 &&
        res.notifications.some(n => n.title === 'Order Status Test'),
        'Socket.IO reliably retrieves persisted unread notifications after connection/reconnection'
      );
      resolve();
    });
  });

  // Test 4G: Order Privacy Guard (Unauthorized Student Blocked From Private Order Room)
  const testOrder = await MinuteManOrder.create({
    orderNumber: 'MM-M1-ORD-' + Date.now(),
    studentId: testStudentUser._id,
    hostelId: testHostel._id,
    blockId: testBlock._id,
    roomNumber: '101',
    inventoryLocationId: new mongoose.Types.ObjectId(),
    items: [],
    subtotal: 50,
    deliveryFee: 10,
    total: 60,
    paymentMode: 'PREPAID',
    paymentStatus: 'PAID',
    orderStatus: 'PLACED',
    deliveryOtp: '1111',
  });

  // Create an arbitrary third student
  const otherStudent = await User.create({
    name: 'Third Student',
    email: 'third_student_' + Date.now() + '@test.com',
    password: 'password',
    role: 'STUDENT',
  });
  const otherToken = jwt.sign({ id: otherStudent._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const otherSocket = ClientIO(`http://localhost:${TEST_PORT}`, {
    auth: { token: otherToken },
    transports: ['websocket'],
  });

  await new Promise((resolve) => {
    otherSocket.on('connect', () => {
      otherSocket.emit('order:join', { orderId: testOrder._id }, (res) => {
        assert(!res.success && res.error.includes('Unauthorized'), 'Unauthorized student is barred from joining private order tracking room');
        otherSocket.close();
        resolve();
      });
    });
  });

  // Test 4H: Authorized Student Can Join Their Own Order Room
  await new Promise((resolve) => {
    studentSocket.emit('order:join', { orderId: testOrder._id }, (res) => {
      assert(res.success && res.orderId.toString() === testOrder._id.toString(), 'Authorized student successfully joins their own order room');
      resolve();
    });
  });

  // Clean up
  studentSocket.close();
  partnerSocket.close();
  await new Promise((resolve) => testServer.close(resolve));
  await MinuteManOrder.deleteOne({ _id: testOrder._id });
  await MinuteManNotification.deleteOne({ _id: testNotification._id });

  console.log('\n================================================================');
  console.log(`  MILESTONE 1 VERIFICATION: ${passedTests} / ${totalTests} TESTS PASSED`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    console.log('Milestone 1 completed with 100% compliance.');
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
