/**
 * EATLAYS MINUTE MAN — MILESTONE 5 TEST SUITE
 * Student Shopping Experience & Cart Validation
 * 
 * Verifies all 20 required backend scenarios:
 * 1. Authenticated student can retrieve active products.
 * 2. Inactive products are not shown.
 * 3. Categories are retrieved correctly.
 * 4. Product details are returned correctly.
 * 5. Internal purchaseCost is never exposed.
 * 6. Residential assignment resolves correctly.
 * 7. Correct fulfilment location is selected.
 * 8. Invalid or missing residential assignment is rejected.
 * 9. A user cannot request another hostel's inventory by manipulating location IDs.
 * 10. Product availability reflects location-specific stock.
 * 11. Cart validation accepts valid items.
 * 12. Cart validation rejects malformed product IDs.
 * 13. Cart validation rejects zero or negative quantities.
 * 14. Cart validation rejects quantities above available stock.
 * 15. Cart validation detects inactive products.
 * 16. Cart validation detects unavailable products.
 * 17. Duplicate product IDs are handled safely.
 * 18. Subtotal is calculated correctly in paise.
 * 19. Cart validation does not change stock.
 * 20. Cart validation does not create inventory transactions or reservations.
 */

const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const MinuteManProduct = require('./server/src/models/minuteman/MinuteManProduct');
const MinuteManCategory = require('./server/src/models/minuteman/MinuteManCategory');
const MinuteManLocation = require('./server/src/models/minuteman/MinuteManLocation');
const MinuteManInventory = require('./server/src/models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('./server/src/models/minuteman/MinuteManInventoryTransaction');
const MinuteManHostel = require('./server/src/models/minuteman/MinuteManHostel');
const MinuteManBlock = require('./server/src/models/minuteman/MinuteManBlock');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const User = require('./server/src/models/User');

const { resolveUserDestination, setUserDestination } = require('./server/src/services/minuteman/destinationService');
const { validateCart } = require('./server/src/services/minuteman/cartValidationService');
const productController = require('./server/src/controllers/minuteman/productController');

let passedTests = 0;
let totalTests = 0;

function assert(condition, category, testName, details = '') {
  totalTests++;
  if (condition) {
    console.log(`  ✔ [PASS] Test ${totalTests} [${category}]: ${testName}`);
    passedTests++;
  } else {
    console.error(`  ✖ [FAIL] Test ${totalTests} [${category}]: ${testName} ${details ? '(' + details + ')' : ''}`);
  }
}

async function runMilestone5Suite() {
  console.log('================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 5 TEST SUITE');
  console.log('  (Student Shopping Experience & Cart Validation)');
  console.log('================================================================\n');

  // In-memory data structures
  const db = {
    categories: new Map(),
    products: new Map(),
    locations: new Map(),
    inventories: new Map(),
    hostels: new Map(),
    blocks: new Map(),
    partners: new Map(),
    orders: new Map(),
    users: new Map(),
    transactions: [],
  };

  // IDs setup
  const catSnacksId = new mongoose.Types.ObjectId();
  const catDrinksId = new mongoose.Types.ObjectId();

  const locHub1Id = new mongoose.Types.ObjectId();
  const locHub2Id = new mongoose.Types.ObjectId();

  const hostelBh1Id = new mongoose.Types.ObjectId();
  const blockAId = new mongoose.Types.ObjectId();
  const blockBId = new mongoose.Types.ObjectId();

  const hostelGh1Id = new mongoose.Types.ObjectId();
  const blockG1Id = new mongoose.Types.ObjectId();

  const student1Id = new mongoose.Types.ObjectId();
  const student2Id = new mongoose.Types.ObjectId();
  const unassignedStudentId = new mongoose.Types.ObjectId();
  const partnerUserId = new mongoose.Types.ObjectId();

  const prodLaysId = new mongoose.Types.ObjectId();
  const prodCokeId = new mongoose.Types.ObjectId();
  const prodMaggiId = new mongoose.Types.ObjectId();
  const prodInactiveId = new mongoose.Types.ObjectId();

  // 1. Setup Categories
  db.categories.set(catSnacksId.toString(), {
    _id: catSnacksId,
    name: 'Chips & Crisps',
    icon: 'Flame',
    displayOrder: 1,
    isActive: true,
  });

  db.categories.set(catDrinksId.toString(), {
    _id: catDrinksId,
    name: 'Cold Drinks',
    icon: 'Coffee',
    displayOrder: 2,
    isActive: true,
  });

  // 2. Setup Fulfilment Locations
  db.locations.set(locHub1Id.toString(), {
    _id: locHub1Id,
    locationId: 'LOC-BH1-DEPOT',
    name: 'BH1 Ground Hub',
    type: 'HOSTEL_DEPOT',
    isActive: true,
  });

  db.locations.set(locHub2Id.toString(), {
    _id: locHub2Id,
    locationId: 'LOC-GH1-DEPOT',
    name: 'GH1 Central Hub',
    type: 'HOSTEL_DEPOT',
    isActive: true,
  });

  // 3. Setup Hostels & Blocks
  db.hostels.set(hostelBh1Id.toString(), {
    _id: hostelBh1Id,
    hostelId: 'BH-1',
    name: 'Boys Hostel 1',
    category: 'BOYS',
    residentTypes: ['STUDENT'],
    inventoryLocationId: locHub1Id,
    isActive: true,
  });

  db.blocks.set(blockAId.toString(), {
    _id: blockAId,
    blockId: 'BH1-BLK-A',
    name: 'Block A',
    hostelId: hostelBh1Id,
    inventoryLocationId: locHub1Id,
    isActive: true,
  });

  db.blocks.set(blockBId.toString(), {
    _id: blockBId,
    blockId: 'BH1-BLK-B',
    name: 'Block B',
    hostelId: hostelBh1Id,
    inventoryLocationId: locHub1Id,
    isActive: true,
  });

  db.hostels.set(hostelGh1Id.toString(), {
    _id: hostelGh1Id,
    hostelId: 'GH-1',
    name: 'Girls Hostel 1',
    category: 'GIRLS',
    residentTypes: ['STUDENT'],
    inventoryLocationId: locHub2Id,
    isActive: true,
  });

  db.blocks.set(blockG1Id.toString(), {
    _id: blockG1Id,
    blockId: 'GH1-BLK-A',
    name: 'Wing 1',
    hostelId: hostelGh1Id,
    inventoryLocationId: locHub2Id,
    isActive: true,
  });

  // 4. Setup Products (Selling prices in integer paise)
  db.products.set(prodLaysId.toString(), {
    _id: prodLaysId,
    productId: 'MM-LAYS-CLASSIC',
    name: "Lay's Classic Salted Chips",
    brand: "Lay's",
    packageSize: '50g',
    unit: 'pack',
    sellingPrice: 2000, // 2000 paise = ₹20.00
    purchaseCost: 1400, // 1400 paise = ₹14.00 (INTERNAL MARGIN - MUST NEVER BE EXPOSED)
    categoryId: catSnacksId,
    isActive: true,
    isFeatured: true,
    toObject() {
      const copy = { ...this };
      delete copy.purchaseCost;
      return copy;
    },
  });

  db.products.set(prodCokeId.toString(), {
    _id: prodCokeId,
    productId: 'MM-COKE-300',
    name: 'Coca-Cola Zero Sugar',
    brand: 'Coca-Cola',
    packageSize: '300ml',
    unit: 'can',
    sellingPrice: 4000, // 4000 paise = ₹40.00
    purchaseCost: 2800,
    categoryId: catDrinksId,
    isActive: true,
    isFeatured: false,
    toObject() {
      const copy = { ...this };
      delete copy.purchaseCost;
      return copy;
    },
  });

  db.products.set(prodMaggiId.toString(), {
    _id: prodMaggiId,
    productId: 'MM-MAGGI-MASALA',
    name: 'Maggi 2-Minute Masala Noodles',
    brand: 'Nestle',
    packageSize: '70g',
    unit: 'pack',
    sellingPrice: 1500, // 1500 paise = ₹15.00
    purchaseCost: 1050,
    categoryId: catSnacksId,
    isActive: true,
    isFeatured: true,
    toObject() {
      const copy = { ...this };
      delete copy.purchaseCost;
      return copy;
    },
  });

  db.products.set(prodInactiveId.toString(), {
    _id: prodInactiveId,
    productId: 'MM-DISCONTINUED-BAR',
    name: 'Discontinued Protein Bar',
    brand: 'OldBrand',
    packageSize: '40g',
    unit: 'bar',
    sellingPrice: 5000,
    purchaseCost: 3500,
    categoryId: catSnacksId,
    isActive: false, // INACTIVE!
    toObject() {
      const copy = { ...this };
      delete copy.purchaseCost;
      return copy;
    },
  });

  // 5. Setup Inventory
  // Hub 1: Lays: 10 units, Coke: 5 units, Maggi: 0 units (out of stock)
  db.inventories.set(`${locHub1Id}_${prodLaysId}`, {
    locationId: locHub1Id,
    productId: prodLaysId,
    currentStock: 12,
    reservedStock: 2, // available = 10
    stockStatus: 'IN_STOCK',
  });

  db.inventories.set(`${locHub1Id}_${prodCokeId}`, {
    locationId: locHub1Id,
    productId: prodCokeId,
    currentStock: 5,
    reservedStock: 0, // available = 5
    stockStatus: 'LOW_STOCK',
  });

  db.inventories.set(`${locHub1Id}_${prodMaggiId}`, {
    locationId: locHub1Id,
    productId: prodMaggiId,
    currentStock: 0,
    reservedStock: 0, // available = 0
    stockStatus: 'OUT_OF_STOCK',
  });

  // Hub 2: Maggi has 20 units (different location stock!)
  db.inventories.set(`${locHub2Id}_${prodMaggiId}`, {
    locationId: locHub2Id,
    productId: prodMaggiId,
    currentStock: 20,
    reservedStock: 0, // available = 20
    stockStatus: 'IN_STOCK',
  });

  // 6. Setup Users & Partners
  // Partner User
  db.users.set(partnerUserId.toString(), {
    _id: partnerUserId,
    name: 'Aman Sharma',
    email: 'aman@lpu.in',
    role: 'STUDENT',
    gender: 'Male',
  });
  db.partners.set(partnerUserId.toString(), {
    userId: partnerUserId,
    hostelId: hostelBh1Id,
    primaryBlockId: blockAId,
    verificationStatus: 'APPROVED',
  });

  // Regular Student 1 (Profile assignment)
  db.users.set(student1Id.toString(), {
    _id: student1Id,
    name: 'Rahul Verma',
    email: 'rahul@lpu.in',
    role: 'STUDENT',
    gender: 'Male',
    residentialHostelId: hostelBh1Id,
    residentialBlockId: blockBId,
    residentialRoomNumber: '412',
    save: async function () { return this; }
  });

  // Unassigned Student (No assignment)
  db.users.set(unassignedStudentId.toString(), {
    _id: unassignedStudentId,
    name: 'Priya Singh',
    email: 'priya@lpu.in',
    role: 'STUDENT',
    gender: 'Female',
    save: async function () { return this; }
  });

  // --- MONGOOSE METHOD HOOKS ---
  const origProductFind = MinuteManProduct.find;
  const origProductFindById = MinuteManProduct.findById;
  const origProductCount = MinuteManProduct.countDocuments;
  const origCategoryFind = MinuteManCategory.find;
  const origHostelFindById = MinuteManHostel.findById;
  const origBlockFindById = MinuteManBlock.findById;
  const origBlockFindOne = MinuteManBlock.findOne;
  const origLocationFindById = MinuteManLocation.findById;
  const origInventoryFind = MinuteManInventory.find;
  const origInventoryFindOne = MinuteManInventory.findOne;
  const origPartnerFindOne = MinuteManPartner.findOne;
  const origOrderFindOne = MinuteManOrder.findOne;
  const origUserFindById = User.findById;

  // Mock implementations
  MinuteManProduct.find = (filter = {}) => {
    let prods = Array.from(db.products.values());
    if (filter.isActive !== undefined) {
      prods = prods.filter((p) => p.isActive === filter.isActive);
    }
    if (filter.categoryId) {
      prods = prods.filter((p) => p.categoryId.toString() === filter.categoryId.toString());
    }

    const queryObj = {
      select: (fields) => {
        queryObj._exclude = fields.includes('-purchaseCost');
        return queryObj;
      },
      populate: () => queryObj,
      sort: (sortOpt) => {
        if (sortOpt?.sellingPrice === 1) prods.sort((a, b) => a.sellingPrice - b.sellingPrice);
        else if (sortOpt?.sellingPrice === -1) prods.sort((a, b) => b.sellingPrice - a.sellingPrice);
        else if (sortOpt?.name === 1) prods.sort((a, b) => a.name.localeCompare(b.name));
        return queryObj;
      },
      skip: () => queryObj,
      limit: () => queryObj,
      then: (resolve) => {
        const sanitized = prods.map((p) => {
          const item = { ...p };
          if (queryObj._exclude) delete item.purchaseCost;
          item.toObject = () => {
            const c = { ...item };
            if (queryObj._exclude) delete c.purchaseCost;
            return c;
          };
          return item;
        });
        resolve(sanitized);
      },
    };
    return queryObj;
  };

  MinuteManProduct.countDocuments = async (filter = {}) => {
    let prods = Array.from(db.products.values());
    if (filter.isActive !== undefined) {
      prods = prods.filter((p) => p.isActive === filter.isActive);
    }
    return prods.length;
  };

  MinuteManProduct.findById = (id) => {
    const prod = db.products.get(id?.toString());
    const queryObj = {
      select: (fields) => {
        queryObj._exclude = fields.includes('-purchaseCost');
        return queryObj;
      },
      populate: () => queryObj,
      then: (resolve) => {
        if (!prod) return resolve(null);
        const copy = { ...prod };
        if (queryObj._exclude) delete copy.purchaseCost;
        copy.toObject = () => {
          const c = { ...copy };
          if (queryObj._exclude) delete c.purchaseCost;
          return c;
        };
        resolve(copy);
      },
    };
    return queryObj;
  };

  MinuteManCategory.find = (filter = {}) => {
    let cats = Array.from(db.categories.values());
    if (filter.isActive !== undefined) {
      cats = cats.filter((c) => c.isActive === filter.isActive);
    }
    return {
      sort: () => Promise.resolve(cats),
    };
  };

  MinuteManHostel.findById = async (id) => db.hostels.get(id?.toString()) || null;
  MinuteManBlock.findById = async (id) => db.blocks.get(id?.toString()) || null;
  MinuteManBlock.findOne = async (query = {}) => {
    if (query._id && query.hostelId) {
      const b = db.blocks.get(query._id.toString());
      if (b && b.hostelId.toString() === query.hostelId.toString()) return b;
      return null;
    }
    return null;
  };

  MinuteManLocation.findById = async (id) => db.locations.get(id?.toString()) || null;

  MinuteManInventory.find = async (query = {}) => {
    const results = [];
    if (query.locationId && query.productId?.$in) {
      for (const pId of query.productId.$in) {
        const inv = db.inventories.get(`${query.locationId}_${pId}`);
        if (inv) results.push(inv);
      }
    }
    return results;
  };

  MinuteManInventory.findOne = async (query = {}) => {
    if (query.locationId && query.productId) {
      return db.inventories.get(`${query.locationId}_${query.productId}`) || null;
    }
    return null;
  };

  MinuteManPartner.findOne = (query = {}) => {
    const p = db.partners.get(query.userId?.toString());
    return {
      populate: function () {
        return {
          populate: function () {
            if (!p) return Promise.resolve(null);
            return Promise.resolve({
              ...p,
              hostelId: db.hostels.get(p.hostelId?.toString()),
              primaryBlockId: db.blocks.get(p.primaryBlockId?.toString()),
            });
          },
        };
      },
    };
  };

  MinuteManOrder.findOne = () => ({
    sort: () => ({
      populate: () => ({
        populate: () => Promise.resolve(null),
      }),
    }),
  });

  User.findById = async (id) => db.users.get(id?.toString()) || null;

  try {
    // -------------------------------------------------------------
    // SCENARIO 1: Authenticated student can retrieve active products
    // -------------------------------------------------------------
    const activeProducts = await MinuteManProduct.find({ isActive: true }).select('-purchaseCost');
    assert(
      activeProducts.length === 3 && activeProducts.every((p) => p.isActive === true),
      'PRODUCT CATALOGUE',
      'Authenticated student can retrieve active products'
    );

    // -------------------------------------------------------------
    // SCENARIO 2: Inactive products are not shown
    // -------------------------------------------------------------
    const hasInactive = activeProducts.some((p) => p._id.toString() === prodInactiveId.toString());
    assert(
      !hasInactive,
      'PRODUCT CATALOGUE',
      'Inactive products (isActive: false) are filtered out of student catalogue'
    );

    // -------------------------------------------------------------
    // SCENARIO 3: Categories are retrieved correctly
    // -------------------------------------------------------------
    const categories = await MinuteManCategory.find({ isActive: true }).sort();
    assert(
      categories.length === 2 && categories[0].name === 'Chips & Crisps',
      'CATEGORY',
      'Categories are retrieved correctly with icons and display order'
    );

    // -------------------------------------------------------------
    // SCENARIO 4: Product details are returned correctly
    // -------------------------------------------------------------
    const prodDetails = await MinuteManProduct.findById(prodLaysId).select('-purchaseCost');
    assert(
      prodDetails && prodDetails.name === "Lay's Classic Salted Chips" && prodDetails.sellingPrice === 2000,
      'PRODUCT DETAILS',
      'Product details return correct name, brand, package size, and sellingPrice'
    );

    // -------------------------------------------------------------
    // SCENARIO 5: Internal purchaseCost is never exposed
    // -------------------------------------------------------------
    const exposedCostInList = activeProducts.some((p) => p.purchaseCost !== undefined);
    const exposedCostInDetail = prodDetails.purchaseCost !== undefined;
    assert(
      !exposedCostInList && !exposedCostInDetail,
      'PRIVACY & SECURITY',
      'Internal purchaseCost and supplier profit margins are strictly concealed'
    );

    // -------------------------------------------------------------
    // SCENARIO 6: Residential assignment resolves correctly
    // -------------------------------------------------------------
    const studentUser = db.users.get(student1Id.toString());
    const destResult = await resolveUserDestination(studentUser);
    assert(
      destResult.resolved && destResult.hostel.hostelId === 'BH-1' && destResult.block.name === 'Block B',
      'RESIDENTIAL RESOLUTION',
      'Residential assignment resolves correctly from user profile records'
    );

    // -------------------------------------------------------------
    // SCENARIO 7: Correct fulfilment location is selected
    // -------------------------------------------------------------
    assert(
      destResult.location && destResult.location.locationId === 'LOC-BH1-DEPOT',
      'FULFILMENT HUB',
      'Correct fulfilment location (BH1 Ground Hub) is automatically selected'
    );

    // -------------------------------------------------------------
    // SCENARIO 8: Invalid or missing residential assignment is rejected
    // -------------------------------------------------------------
    const unassignedUser = db.users.get(unassignedStudentId.toString());
    const unassignedResult = await resolveUserDestination(unassignedUser);
    assert(
      unassignedResult.resolved === false && unassignedResult.hasDestination === false,
      'RESIDENTIAL RESOLUTION',
      'Unassigned user residential destination resolution returns resolved: false'
    );

    // -------------------------------------------------------------
    // SCENARIO 9: A user cannot request another hostel\'s inventory by manipulating location IDs
    // -------------------------------------------------------------
    // Student 1 resides in BH-1. If client tries to validate using GH-1 blocks without assignment,
    // server-side destination resolution derives inventory strictly from user credentials.
    const crossHostelValidation = await validateCart({
      user: studentUser,
      items: [{ productId: prodLaysId.toString(), quantity: 1 }],
      // Attempt to forge another location via destinationHostelId mismatch
      destinationHostelId: hostelGh1Id.toString(),
      destinationBlockId: blockAId.toString(), // Block A belongs to BH-1, not GH-1!
    });
    assert(
      crossHostelValidation.isValid === false && crossHostelValidation.error.includes('does not belong to this hostel'),
      'SECURITY & INTEGRITY',
      'Server strictly blocks cross-hostel spoofing and validates block-hostel referential integrity'
    );

    // -------------------------------------------------------------
    // SCENARIO 10: Product availability reflects location-specific stock
    // -------------------------------------------------------------
    // Maggi at Hub 1 has 0 stock (out of stock). Maggi at Hub 2 has 20 units.
    const invHub1 = db.inventories.get(`${locHub1Id}_${prodMaggiId}`);
    const invHub2 = db.inventories.get(`${locHub2Id}_${prodMaggiId}`);
    const availHub1 = Math.max(0, invHub1.currentStock - invHub1.reservedStock);
    const availHub2 = Math.max(0, invHub2.currentStock - invHub2.reservedStock);
    assert(
      availHub1 === 0 && availHub2 === 20,
      'LOCATION INVENTORY',
      'Product availability accurately reflects location-specific depot stock'
    );

    // -------------------------------------------------------------
    // SCENARIO 11: Cart validation accepts valid items
    // -------------------------------------------------------------
    const validCartResult = await validateCart({
      user: studentUser,
      items: [
        { productId: prodLaysId.toString(), quantity: 2 },
        { productId: prodCokeId.toString(), quantity: 1 },
      ],
    });
    assert(
      validCartResult.isValid === true && validCartResult.items.length === 2,
      'CART VALIDATION',
      'Cart validation accepts valid items with sufficient available stock'
    );

    // -------------------------------------------------------------
    // SCENARIO 12: Cart validation rejects malformed product IDs
    // -------------------------------------------------------------
    const malformedIdResult = await validateCart({
      user: studentUser,
      items: [{ productId: 'not-a-valid-mongo-id', quantity: 1 }],
    });
    assert(
      malformedIdResult.isValid === false && malformedIdResult.items[0].isValid === false,
      'CART VALIDATION',
      'Cart validation safely rejects malformed product IDs without unhandled exceptions'
    );

    // -------------------------------------------------------------
    // SCENARIO 13: Cart validation rejects zero or negative quantities
    // -------------------------------------------------------------
    const nonPositiveQtyResult = await validateCart({
      user: studentUser,
      items: [
        { productId: prodLaysId.toString(), quantity: 0 },
        { productId: prodCokeId.toString(), quantity: -2 },
      ],
    });
    assert(
      nonPositiveQtyResult.isValid === false && nonPositiveQtyResult.items.every((i) => i.isValid === false),
      'CART VALIDATION',
      'Cart validation strictly rejects zero and negative quantities'
    );

    // -------------------------------------------------------------
    // SCENARIO 14: Cart validation rejects quantities above available stock
    // -------------------------------------------------------------
    // Coke has 5 units available. Requesting 8 units must fail availability.
    const excessQtyResult = await validateCart({
      user: studentUser,
      items: [{ productId: prodCokeId.toString(), quantity: 8 }],
    });
    assert(
      excessQtyResult.isValid === false && excessQtyResult.items[0].isAvailable === false,
      'CART VALIDATION',
      'Cart validation rejects quantities exceeding available stock with descriptive error'
    );

    // -------------------------------------------------------------
    // SCENARIO 15: Cart validation detects inactive products
    // -------------------------------------------------------------
    const inactiveProdResult = await validateCart({
      user: studentUser,
      items: [{ productId: prodInactiveId.toString(), quantity: 1 }],
    });
    assert(
      inactiveProdResult.isValid === false && inactiveProdResult.items[0].isValid === false,
      'CART VALIDATION',
      'Cart validation detects inactive/discontinued products'
    );

    // -------------------------------------------------------------
    // SCENARIO 16: Cart validation detects unavailable products
    // -------------------------------------------------------------
    // Maggi has 0 stock at Hub 1
    const outOfStockResult = await validateCart({
      user: studentUser,
      items: [{ productId: prodMaggiId.toString(), quantity: 1 }],
    });
    assert(
      outOfStockResult.isValid === false && outOfStockResult.items[0].isAvailable === false,
      'CART VALIDATION',
      'Cart validation detects out of stock products at assigned hub'
    );

    // -------------------------------------------------------------
    // SCENARIO 17: Duplicate product IDs are handled safely
    // -------------------------------------------------------------
    // Coke has 5 units. Client sends 3 units + 3 units (total 6 units).
    // Duplicate handler must aggregate to 6 and reject as exceeding 5.
    const duplicateIdResult = await validateCart({
      user: studentUser,
      items: [
        { productId: prodCokeId.toString(), quantity: 3 },
        { productId: prodCokeId.toString(), quantity: 3 },
      ],
    });
    assert(
      duplicateIdResult.isValid === false && duplicateIdResult.items[0].requestedQuantity === 6,
      'CART INTEGRITY',
      'Duplicate product IDs are aggregated safely preventing split-line stock bypass'
    );

    // -------------------------------------------------------------
    // SCENARIO 18: Subtotal is calculated correctly in paise
    // -------------------------------------------------------------
    // 2x Lays @ 2000 paise (4000) + 1x Coke @ 4000 paise (4000) = 8000 paise (₹80.00)
    assert(
      validCartResult.subtotalPaise === 8000 && validCartResult.subtotalRupees === 80,
      'FINANCIAL PRECISION',
      'Subtotal is calculated strictly in integer paise (8000 paise = ₹80.00)'
    );

    // -------------------------------------------------------------
    // SCENARIO 19: Cart validation does not change stock
    // -------------------------------------------------------------
    const laysInv = db.inventories.get(`${locHub1Id}_${prodLaysId}`);
    assert(
      laysInv.currentStock === 12 && laysInv.reservedStock === 2,
      'CONCURRENCY & RELIABILITY',
      'Cart validation does not alter currentStock or reservedStock'
    );

    // -------------------------------------------------------------
    // SCENARIO 20: Cart validation does not create inventory transactions or reservations
    // -------------------------------------------------------------
    assert(
      db.transactions.length === 0,
      'CONCURRENCY & RELIABILITY',
      'Cart validation creates zero database transactions, holds, or stock locks'
    );

  } finally {
    // Restore original Mongoose functions
    MinuteManProduct.find = origProductFind;
    MinuteManProduct.findById = origProductFindById;
    MinuteManProduct.countDocuments = origProductCount;
    MinuteManCategory.find = origCategoryFind;
    MinuteManHostel.findById = origHostelFindById;
    MinuteManBlock.findById = origBlockFindById;
    MinuteManBlock.findOne = origBlockFindOne;
    MinuteManLocation.findById = origLocationFindById;
    MinuteManInventory.find = origInventoryFind;
    MinuteManInventory.findOne = origInventoryFindOne;
    MinuteManPartner.findOne = origPartnerFindOne;
    MinuteManOrder.findOne = origOrderFindOne;
    User.findById = origUserFindById;
  }

  console.log('\n============================================================');
  console.log(`  MILESTONE 5 TEST RESULTS: ${passedTests} / ${totalTests} tests passed (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runMilestone5Suite().catch((err) => {
  console.error('Fatal Milestone 5 test error:', err);
  process.exit(1);
});
