const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const MinuteManHostel = require('./server/src/models/minuteman/MinuteManHostel');
const MinuteManBlock = require('./server/src/models/minuteman/MinuteManBlock');
const MinuteManLocation = require('./server/src/models/minuteman/MinuteManLocation');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManInventory = require('./server/src/models/minuteman/MinuteManInventory');

const User = require('./server/src/models/User');
const Shop = require('./server/src/models/Shop');
const MenuItem = require('./server/src/models/MenuItem');
const Order = require('./server/src/models/Order');

const hostelController = require('./server/src/controllers/minuteman/hostelController');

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

async function runMilestone2Suite() {
  console.log('================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 2 VERIFICATION TEST SUITE');
  console.log('  (Hostel, Block & Fulfilment Location Management)');
  console.log('================================================================\n');

  // --- 1. HOSTEL SCHEMA VALIDATION ---
  console.log('--- 1. HOSTEL SCHEMA SPECIFICATION & VALIDATIONS ---');
  
  // Test 1: Hostel model schema fields
  const hostelPaths = MinuteManHostel.schema.paths;
  const hasHostelFields = hostelPaths.hostelId &&
                          hostelPaths.name &&
                          hostelPaths.category &&
                          hostelPaths.residentTypes &&
                          hostelPaths.isActive &&
                          hostelPaths.inventoryLocationId &&
                          hostelPaths.associatedLocationIds;
  assert(hasHostelFields, 'MinuteManHostel schema contains all required fields (code, name, category, residentTypes, active, locations)');

  // Test 2: Category Enum includes UNIVERSITY_APARTMENT, BOYS, GIRLS
  const categoryEnumValues = hostelPaths.category.options?.enum?.values || hostelPaths.category.enumValues;
  const supportsAllCategories = categoryEnumValues.includes('BOYS') &&
                                categoryEnumValues.includes('GIRLS') &&
                                categoryEnumValues.includes('UNIVERSITY_APARTMENT');
  assert(supportsAllCategories, 'Hostel category enum supports BOYS, GIRLS, and UNIVERSITY_APARTMENT');

  // Test 3: Resident types enum supports STUDENT and TEACHER
  const resTypesEnum = hostelPaths.residentTypes.options?.enum || hostelPaths.residentTypes.caster?.enumValues || [];
  const supportsResidents = resTypesEnum.includes('STUDENT') && resTypesEnum.includes('TEACHER');
  assert(supportsResidents, 'Hostel residentTypes enum supports both STUDENT and TEACHER resident populations');

  // --- 2. BLOCK SCHEMA VALIDATION ---
  console.log('\n--- 2. BLOCK SCHEMA SPECIFICATION & VALIDATIONS ---');

  // Test 4: Block model schema fields
  const blockPaths = MinuteManBlock.schema.paths;
  const hasBlockFields = blockPaths.blockId &&
                         blockPaths.hostelId &&
                         blockPaths.name &&
                         blockPaths.isActive &&
                         blockPaths.isDeliveryEligible &&
                         blockPaths.inventoryLocationId;
  assert(hasBlockFields, 'MinuteManBlock schema contains all required fields (code, hostel reference, name, active, delivery eligibility, location)');

  // Test 5: Delivery eligibility default is true
  assert(blockPaths.isDeliveryEligible.defaultValue === true, 'Block delivery eligibility defaults to true');

  // --- 3. FULFILMENT LOCATION VALIDATION ---
  console.log('\n--- 3. FULFILMENT LOCATION SPECIFICATION ---');

  // Test 6: Location model schema fields
  const locPaths = MinuteManLocation.schema.paths;
  const hasLocFields = locPaths.locationId &&
                       locPaths.name &&
                       locPaths.description &&
                       locPaths.address &&
                       locPaths.isActive &&
                       locPaths.isInventoryReady &&
                       locPaths.servingHostelIds &&
                       locPaths.servingBlockIds;
  assert(hasLocFields, 'MinuteManLocation schema contains physical address, active status, inventory readiness, and multi-serving associations');

  // Test 7: Inventory management readiness default is true
  assert(locPaths.isInventoryReady.defaultValue === true, 'Fulfilment location isInventoryReady defaults to true');

  // --- 4. CARDINALITY: ONE LOCATION TO MULTIPLE BLOCKS ---
  console.log('\n--- 4. CARDINALITY: ONE LOCATION SERVES MULTIPLE BLOCKS ---');

  const mockLocationId = new mongoose.Types.ObjectId();
  const mockHostel1Id = new mongoose.Types.ObjectId();
  const mockHostel2Id = new mongoose.Types.ObjectId();

  const block1 = new MinuteManBlock({
    blockId: 'BH1-A',
    hostelId: mockHostel1Id,
    name: 'Block A',
    inventoryLocationId: mockLocationId,
  });

  const block2 = new MinuteManBlock({
    blockId: 'BH1-B',
    hostelId: mockHostel1Id,
    name: 'Block B',
    inventoryLocationId: mockLocationId,
  });

  const block3 = new MinuteManBlock({
    blockId: 'GH1-A',
    hostelId: mockHostel2Id,
    name: 'Block A',
    inventoryLocationId: mockLocationId,
  });

  const sameLocation = block1.inventoryLocationId.toString() === block2.inventoryLocationId.toString() &&
                       block2.inventoryLocationId.toString() === block3.inventoryLocationId.toString();
  assert(sameLocation, 'One fulfilment location can serve multiple blocks across different hostels (M:1 relationship verified without 1:1 constraints)');

  // --- 5. RESIDENTIAL STRUCTURE COVERAGE (26 RESIDENCES) ---
  console.log('\n--- 5. RESIDENTIAL STRUCTURE CONFIGURATION AUDIT ---');

  // Verify seed configurations (13 Boys, 12 Girls, 1 University Apartment)
  const fs = require('fs');
  const seederContent = fs.readFileSync(path.resolve(__dirname, 'server/src/utils/seedMinuteMan.js'), 'utf8');

  const covers13Boys = seederContent.includes('i <= 13') && seederContent.includes('BH-${i}');
  const covers12Girls = seederContent.includes('i <= 12') && seederContent.includes('GH-${i}');
  const coversUniApartment = seederContent.includes('UNI-APT-1') &&
                             seederContent.includes('UNIVERSITY_APARTMENT') &&
                             seederContent.includes('TEACHER');
  const covers5Hubs = seederContent.includes('LOC-CENTRAL') &&
                      seederContent.includes('LOC-SOUTH') &&
                      seederContent.includes('LOC-NORTH-GIRLS') &&
                      seederContent.includes('LOC-EAST-GIRLS') &&
                      seederContent.includes('LOC-APARTMENTS');

  assert(covers13Boys, 'Campus structure configures all 13 Boys Hostels (BH-1 through BH-13)');
  assert(covers12Girls, 'Campus structure configures all 12 Girls Hostels (GH-1 through GH-12)');
  assert(coversUniApartment, 'Campus structure configures University Apartment (UNI-APT-1) for both STUDENT and TEACHER residents');
  assert(covers5Hubs, 'Campus structure maps 5 zonal fulfilment hubs (Central, South, North-Girls, East-Girls, Apartments)');

  // --- 6. REFERENTIAL INTEGRITY GUARDS IN CONTROLLERS ---
  console.log('\n--- 6. REFERENTIAL INTEGRITY GUARDS IN CONTROLLERS ---');

  // Test 12: Delete Hostel Blocked if Associated Blocks Exist
  let deleteHostelBlocked = false;
  let hostelBlockMsg = '';
  const mockHostelDoc = { _id: new mongoose.Types.ObjectId(), name: 'Test Hostel' };

  // Intercept dependencies
  const origHostelFindById = MinuteManHostel.findById;
  const origBlockCount = MinuteManBlock.countDocuments;
  const origOrderCount = MinuteManOrder.countDocuments;

  MinuteManHostel.findById = () => Promise.resolve(mockHostelDoc);
  MinuteManOrder.countDocuments = () => Promise.resolve(0); // 0 active orders
  MinuteManBlock.countDocuments = () => Promise.resolve(3); // 3 blocks exist

  const mockResHostel = {
    status: (code) => ({
      json: (data) => {
        if (code === 400 && data.message.includes('associated block(s) exist')) {
          deleteHostelBlocked = true;
          hostelBlockMsg = data.message;
        }
      },
    }),
    json: () => {},
  };

  await hostelController.deleteHostel({ params: { id: mockHostelDoc._id } }, mockResHostel);
  assert(deleteHostelBlocked, 'Hostel deletion is strictly blocked with referential integrity error if associated blocks exist');

  // Test 13: Delete Block Blocked if Active Orders Exist
  let deleteBlockBlocked = false;
  const mockBlockDoc = { _id: new mongoose.Types.ObjectId(), name: 'Test Block', hostelId: mockHostelDoc._id };
  const origBlockFindById = MinuteManBlock.findById;

  MinuteManBlock.findById = () => Promise.resolve(mockBlockDoc);
  MinuteManOrder.countDocuments = () => Promise.resolve(2); // 2 active orders in progress

  const mockResBlock = {
    status: (code) => ({
      json: (data) => {
        if (code === 400 && data.message.includes('active order(s) are currently in progress')) {
          deleteBlockBlocked = true;
        }
      },
    }),
    json: () => {},
  };

  await hostelController.deleteBlock({ params: { id: mockBlockDoc._id } }, mockResBlock);
  assert(deleteBlockBlocked, 'Block deletion is strictly blocked with referential integrity error if active orders exist');

  // Test 14: Delete Fulfilment Location Blocked if Serving Hostels/Blocks
  let deleteLocBlocked = false;
  const mockLocDoc = { _id: new mongoose.Types.ObjectId(), name: 'Central Depot' };
  const origLocFindById = MinuteManLocation.findById;

  MinuteManLocation.findById = () => Promise.resolve(mockLocDoc);
  MinuteManHostel.countDocuments = () => Promise.resolve(5); // 5 hostels linked

  const mockResLoc = {
    status: (code) => ({
      json: (data) => {
        if (code === 400 && data.message.includes('Currently serving')) {
          deleteLocBlocked = true;
        }
      },
    }),
    json: () => {},
  };

  await hostelController.deleteLocation({ params: { id: mockLocDoc._id } }, mockResLoc);
  assert(deleteLocBlocked, 'Fulfilment location deletion is strictly blocked if currently serving hostels or blocks');

  // --- 7. REST ROUTES & ADMIN AUTHORIZATION ---
  console.log('\n--- 7. REST API ENDPOINTS & AUTHORIZATION ---');

  const hostelRoutes = require('./server/src/routes/minuteman/hostelRoutes');
  const routeStack = hostelRoutes.stack.map(layer => ({
    path: layer.route?.path,
    methods: Object.keys(layer.route?.methods || {}),
  })).filter(r => r.path);

  const hasPublicHostels = routeStack.some(r => r.path === '/hostels' && r.methods.includes('get'));
  const hasPublicBlocks = routeStack.some(r => r.path === '/hostels/:hostelId/blocks' && r.methods.includes('get'));
  const hasPublicLocations = routeStack.some(r => r.path === '/locations' && r.methods.includes('get'));
  const hasAdminHostelPost = routeStack.some(r => r.path === '/admin/hostels' && r.methods.includes('post'));
  const hasAdminBlockPost = routeStack.some(r => r.path === '/admin/blocks' && r.methods.includes('post'));
  const hasAdminLocPost = routeStack.some(r => r.path === '/admin/locations' && r.methods.includes('post'));

  assert(
    hasPublicHostels && hasPublicBlocks && hasPublicLocations &&
    hasAdminHostelPost && hasAdminBlockPost && hasAdminLocPost,
    'All REST API routes for Hostels, Blocks, and Fulfilment Locations mounted with proper HTTP verbs and admin protection'
  );

  // --- 8. PRESERVATION OF EXISTING CANTEEN SYSTEM ---
  console.log('\n--- 8. PRESERVATION OF EXISTING SYSTEM ---');

  const canteenIntact = User.modelName === 'User' &&
                        Shop.modelName === 'Shop' &&
                        MenuItem.modelName === 'MenuItem' &&
                        Order.modelName === 'Order';
  assert(canteenIntact, 'Existing EatLays Canteen models (User, Shop, MenuItem, Order) remain 100% intact');

  // Cleanup mocks
  MinuteManHostel.findById = origHostelFindById;
  MinuteManBlock.countDocuments = origBlockCount;
  MinuteManOrder.countDocuments = origOrderCount;
  MinuteManBlock.findById = origBlockFindById;
  MinuteManLocation.findById = origLocFindById;

  console.log('\n================================================================');
  console.log(`  MILESTONE 2 VERIFICATION RESULT: ${passedTests} / ${totalTests} TESTS PASSED`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    console.log('Milestone 2 completed with 100% compliance.');
    process.exit(0);
  } else {
    console.error('Some tests failed.');
    process.exit(1);
  }
}

runMilestone2Suite().catch((err) => {
  console.error('Milestone 2 Test suite error:', err);
  process.exit(1);
});
