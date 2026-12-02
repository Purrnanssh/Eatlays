/**
 * EatLays — Minute Man Extended Prototype Grocery & Hostel Essentials Seeder
 *
 * Guarantees:
 *  - Enforces assertSafeSeedEnvironment() BEFORE connecting or writing (never Atlas `noqueue`).
 *  - Calls core Minute Man structure setup (settings, 5 hubs, 26 hostels, categories).
 *  - Idempotently seeds 28 products across Snacks, Beverages, Daily Essentials,
 *    Personal Care, and Hostel Essentials using canonical integer paise units.
 *  - Only initializes missing MinuteManInventory + PURCHASE ledger records;
 *    never overwrites active stock counts or reservations on rerun.
 */

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const MinuteManLocation = require('../models/minuteman/MinuteManLocation');
const MinuteManCategory = require('../models/minuteman/MinuteManCategory');
const MinuteManProduct = require('../models/minuteman/MinuteManProduct');
const MinuteManInventory = require('../models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('../models/minuteman/MinuteManInventoryTransaction');

const { assertSafeSeedEnvironment } = require('./seedGuard');
const { seedMinuteManData } = require('../utils/seedMinuteMan');

const ADDITIONAL_CATEGORIES = [
  {
    name: 'Daily Essentials',
    description: 'Milk, brown bread, spreads, and morning hostel staples',
    icon: 'Sun',
    displayOrder: 9,
  },
];

const MINUTE_MAN_28_PRODUCTS = [
  // Snacks (8)
  {
    productId: 'MM-PRD-001',
    name: "Lay's India's Magic Masala (50g)",
    category: 'Snacks & Munchies',
    sellingPrice: 2000,
    purchaseCost: 1500,
    unit: 'pack',
    packageSize: '50g',
    description: 'Spicy ridged potato chips packed with Indian spices.',
    image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 50,
  },
  {
    productId: 'MM-PRD-002',
    name: 'Kurkure Masala Munch (45g)',
    category: 'Snacks & Munchies',
    sellingPrice: 2000,
    purchaseCost: 1500,
    unit: 'pack',
    packageSize: '45g',
    description: 'Crispy puffed corn curls with signature chatpata flavour.',
    image: 'https://images.unsplash.com/photo-1621447504864-d8686e12698c?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 60,
  },
  {
    productId: 'MM-PRD-003',
    name: 'Maggi 2-Minute Masala Noodles (70g)',
    category: 'Instant Noodles & Quick Eats',
    sellingPrice: 1500,
    purchaseCost: 1100,
    unit: 'pack',
    packageSize: '70g',
    description: 'Iconic instant noodle snack with masala tastemaker.',
    image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 15,
    initialStock: 80,
  },
  {
    productId: 'MM-PRD-004',
    name: 'Nissin Cup Noodles Spicy Chicken (70g)',
    category: 'Instant Noodles & Quick Eats',
    sellingPrice: 5000,
    purchaseCost: 3800,
    unit: 'cup',
    packageSize: '70g',
    description: 'Just add hot water for quick noodles in your hostel room.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 40,
  },
  {
    productId: 'MM-PRD-009',
    name: 'Cadbury Oreo Original Vanilla Cookies (120g)',
    category: 'Biscuits & Bakery Treats',
    sellingPrice: 3500,
    purchaseCost: 2700,
    unit: 'pack',
    packageSize: '120g',
    description: 'Rich chocolate cookie sandwiches filled with vanilla cream.',
    image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 40,
  },
  {
    productId: 'MM-PRD-013',
    name: "Haldiram's Aloo Bhujia (150g)",
    category: 'Snacks & Munchies',
    sellingPrice: 4500,
    purchaseCost: 3400,
    unit: 'pack',
    packageSize: '150g',
    description: 'Crispy spiced potato and gram flour namkeen.',
    image: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 45,
  },
  {
    productId: 'MM-PRD-014',
    name: 'Britannia Good Day Butter Cookies (150g)',
    category: 'Biscuits & Bakery Treats',
    sellingPrice: 3500,
    purchaseCost: 2600,
    unit: 'pack',
    packageSize: '150g',
    description: 'Golden baked rich butter cookies for late-night chai.',
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 50,
  },
  {
    productId: 'MM-PRD-015',
    name: 'Act II Golden Sizzle Popcorn (99g)',
    category: 'Snacks & Munchies',
    sellingPrice: 4000,
    purchaseCost: 3000,
    unit: 'pack',
    packageSize: '99g',
    description: 'Butter-flavoured instant popcorn for study nights.',
    image: 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 40,
  },

  // Beverages (7)
  {
    productId: 'MM-PRD-005',
    name: 'Coca-Cola Zero Sugar Can (300ml)',
    category: 'Beverages & Cold Drinks',
    sellingPrice: 4000,
    purchaseCost: 3000,
    unit: 'can',
    packageSize: '300ml',
    description: 'Chilled refreshing zero-calorie cola beverage.',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 45,
  },
  {
    productId: 'MM-PRD-006',
    name: 'Nescafe Chilled Iced Latte (180ml)',
    category: 'Beverages & Cold Drinks',
    sellingPrice: 4500,
    purchaseCost: 3400,
    unit: 'can',
    packageSize: '180ml',
    description: 'Smooth and milky ready-to-drink chilled coffee boost.',
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 35,
  },
  {
    productId: 'MM-PRD-007',
    name: 'Bisleri Packaged Mineral Water (1L)',
    category: 'Packaged Water & Energy Drinks',
    sellingPrice: 2000,
    purchaseCost: 1400,
    unit: 'bottle',
    packageSize: '1L',
    description: 'Pure, mineral-enriched drinking water bottle.',
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 20,
    initialStock: 100,
  },
  {
    productId: 'MM-PRD-008',
    name: 'Sting Energy Drink (250ml)',
    category: 'Packaged Water & Energy Drinks',
    sellingPrice: 2000,
    purchaseCost: 1500,
    unit: 'bottle',
    packageSize: '250ml',
    description: 'Berry-flavoured high-energy drink.',
    image: 'https://images.unsplash.com/photo-1622543925917-763c34d1a86e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 15,
    initialStock: 75,
  },
  {
    productId: 'MM-PRD-016',
    name: 'Red Bull Energy Drink (250ml)',
    category: 'Packaged Water & Energy Drinks',
    sellingPrice: 12500,
    purchaseCost: 9800,
    unit: 'can',
    packageSize: '250ml',
    description: 'Vitalizes body and mind during exam marathons.',
    image: 'https://images.unsplash.com/photo-1613218222876-954978a4404e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 35,
  },
  {
    productId: 'MM-PRD-017',
    name: 'Real Mixed Fruit Juice Tetra (1L)',
    category: 'Beverages & Cold Drinks',
    sellingPrice: 11000,
    purchaseCost: 8600,
    unit: 'pack',
    packageSize: '1L',
    description: 'Refreshing blend of 9 fruit juices without added preservatives.',
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 30,
  },
  {
    productId: 'MM-PRD-018',
    name: 'Amul Kool Badam Milk (180ml)',
    category: 'Beverages & Cold Drinks',
    sellingPrice: 3000,
    purchaseCost: 2300,
    unit: 'bottle',
    packageSize: '180ml',
    description: 'Chilled sterilized flavoured almond milk drink.',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 45,
  },

  // Daily Essentials (5)
  {
    productId: 'MM-PRD-019',
    name: 'Amul Taaza Toned Milk (500ml)',
    category: 'Daily Essentials',
    sellingPrice: 3000,
    purchaseCost: 2500,
    unit: 'pack',
    packageSize: '500ml',
    description: 'UHT-treated fresh homogenized toned milk tetra pack.',
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 40,
  },
  {
    productId: 'MM-PRD-020',
    name: 'Harvest Gold Whole Wheat Brown Bread (400g)',
    category: 'Daily Essentials',
    sellingPrice: 5000,
    purchaseCost: 4000,
    unit: 'loaf',
    packageSize: '400g',
    description: 'Soft sliced brown bread loaf for hostel sandwiches.',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 30,
  },
  {
    productId: 'MM-PRD-021',
    name: 'Kissan Creamy Peanut Butter (200g)',
    category: 'Breakfast & Spreads',
    sellingPrice: 11500,
    purchaseCost: 9000,
    unit: 'jar',
    packageSize: '200g',
    description: 'High-protein roasted creamy peanut spread.',
    image: 'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 25,
  },
  {
    productId: 'MM-PRD-022',
    name: 'Nescafe Classic Instant Coffee Sachet Pack (25g)',
    category: 'Breakfast & Spreads',
    sellingPrice: 9000,
    purchaseCost: 7200,
    unit: 'jar',
    packageSize: '25g',
    description: 'Rich aromatic coffee powder for late-night study fuel.',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 6,
    initialStock: 30,
  },
  {
    productId: 'MM-PRD-023',
    name: 'Quaker Rolled Instant Oats (400g)',
    category: 'Daily Essentials',
    sellingPrice: 9500,
    purchaseCost: 7500,
    unit: 'pack',
    packageSize: '400g',
    description: '100% wholegrain heart-healthy quick-cook oats.',
    image: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 6,
    initialStock: 28,
  },

  // Personal Care (5)
  {
    productId: 'MM-PRD-010',
    name: 'Colgate MaxFresh Peppermint Toothpaste (80g)',
    category: 'Personal Care & Grooming',
    sellingPrice: 6500,
    purchaseCost: 5200,
    unit: 'tube',
    packageSize: '80g',
    description: 'Cooling crystals for long-lasting fresh breath and oral hygiene.',
    image: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 25,
  },
  {
    productId: 'MM-PRD-011',
    name: 'Dettol Original Germ Protection Soap (75g)',
    category: 'Personal Care & Grooming',
    sellingPrice: 4000,
    purchaseCost: 3100,
    unit: 'piece',
    packageSize: '75g',
    description: 'Antibacterial bath soap providing trusted protection.',
    image: 'https://images.unsplash.com/photo-1607006314646-6216a6713e8b?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 8,
    initialStock: 30,
  },
  {
    productId: 'MM-PRD-024',
    name: 'Head & Shoulders Cool Menthol Shampoo (180ml)',
    category: 'Personal Care & Grooming',
    sellingPrice: 18500,
    purchaseCost: 14500,
    unit: 'bottle',
    packageSize: '180ml',
    description: 'Refreshing anti-dandruff shampoo with cooling menthol.',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 25,
  },
  {
    productId: 'MM-PRD-025',
    name: 'Nivea Fresh Active Deodorant Roll-On (50ml)',
    category: 'Personal Care & Grooming',
    sellingPrice: 19900,
    purchaseCost: 15500,
    unit: 'bottle',
    packageSize: '50ml',
    description: '48-hour ocean-fresh sweat protection.',
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 20,
  },
  {
    productId: 'MM-PRD-026',
    name: 'Lifebuoy Hand Sanitizer Pocket Bottle (50ml)',
    category: 'Personal Care & Grooming',
    sellingPrice: 3500,
    purchaseCost: 2500,
    unit: 'bottle',
    packageSize: '50ml',
    description: 'Instant germ protection alcohol-based pocket sanitizer.',
    image: 'https://images.unsplash.com/photo-1584483766114-2cea6facdf57?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 10,
    initialStock: 40,
  },

  // Hostel Essentials (3)
  {
    productId: 'MM-PRD-012',
    name: 'Classmate Pulse A4 Spiral Notebook (160 Pages)',
    category: 'Everyday Hostel Essentials',
    sellingPrice: 8000,
    purchaseCost: 6000,
    unit: 'book',
    packageSize: '160 pages',
    description: 'Single line ruled spiral notebook with smooth paper.',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 30,
  },
  {
    productId: 'MM-PRD-027',
    name: 'Duracell AA Alkaline Batteries (Pack of 4)',
    category: 'Everyday Hostel Essentials',
    sellingPrice: 16000,
    purchaseCost: 12500,
    unit: 'pack',
    packageSize: '4 pcs',
    description: 'Long-lasting batteries for calculators, mice, and desk lamps.',
    image: 'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 5,
    initialStock: 25,
  },
  {
    productId: 'MM-PRD-028',
    name: 'Origami So Soft Facial Tissues Box (100 Pulls)',
    category: 'Everyday Hostel Essentials',
    sellingPrice: 7500,
    purchaseCost: 5500,
    unit: 'box',
    packageSize: '100 pulls',
    description: '2-ply soft absorbent tissues for hostel desks.',
    image: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&q=80&w=400',
    lowStockThreshold: 6,
    initialStock: 35,
  },
];

const seedMinuteManProductsCatalog = async ({ logger = console } = {}) => {
  await seedMinuteManData();

  for (const cat of ADDITIONAL_CATEGORIES) {
    const existingCat = await MinuteManCategory.findOne({ name: cat.name });
    if (!existingCat) {
      await MinuteManCategory.create({ ...cat, isActive: true });
    }
  }

  const allCategories = await MinuteManCategory.find({});
  const categoryByName = new Map(allCategories.map((c) => [c.name, c]));
  const locations = await MinuteManLocation.find({ isActive: true });

  const stats = {
    totalCatalogProducts: MINUTE_MAN_28_PRODUCTS.length,
    productsCreated: 0,
    productsUpdatedPricing: 0,
    inventoriesCreated: 0,
  };

  for (const def of MINUTE_MAN_28_PRODUCTS) {
    if (!Number.isInteger(def.sellingPrice) || !Number.isInteger(def.purchaseCost)) {
      throw new Error(`Minute Man product ${def.productId} prices must be integer paise.`);
    }

    const categoryDoc = categoryByName.get(def.category);
    if (!categoryDoc) {
      throw new Error(`Missing MinuteManCategory "${def.category}" for ${def.productId}`);
    }

    let product = await MinuteManProduct.findOne({ productId: def.productId });
    if (!product) {
      product = await MinuteManProduct.create({
        productId: def.productId,
        name: def.name,
        categoryId: categoryDoc._id,
        description: def.description,
        unit: def.unit,
        packageSize: def.packageSize,
        sellingPrice: def.sellingPrice,
        purchaseCost: def.purchaseCost,
        image: def.image,
        lowStockThreshold: def.lowStockThreshold,
        isActive: true,
      });
      stats.productsCreated++;
    } else if (product.sellingPrice < 500 && def.sellingPrice >= 1000) {
      // Repair legacy rupee-denominated records (<500 paise) into canonical paise safely
      product.sellingPrice = def.sellingPrice;
      product.purchaseCost = def.purchaseCost;
      if (!product.packageSize) product.packageSize = def.packageSize;
      await product.save();
      stats.productsUpdatedPricing++;
    }

    for (const loc of locations) {
      const existingInv = await MinuteManInventory.findOne({
        locationId: loc._id,
        productId: product._id,
      });
      if (!existingInv) {
        await MinuteManInventory.create({
          locationId: loc._id,
          productId: product._id,
          currentStock: def.initialStock,
          reservedStock: 0,
        });
        await MinuteManInventoryTransaction.create({
          locationId: loc._id,
          productId: product._id,
          type: 'PURCHASE',
          quantity: def.initialStock,
          balanceAfter: def.initialStock,
          reason: 'Initial Minute Man 28-SKU catalog seed',
        });
        stats.inventoriesCreated++;
      }
    }
  }

  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[MinuteManSeed] Ready -> catalog=${stats.totalCatalogProducts}, created=${stats.productsCreated}, repairedPaise=${stats.productsUpdatedPricing}, inventoriesCreated=${stats.inventoriesCreated}`
    );
  }

  return stats;
};

const runCli = async () => {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

  const target = assertSafeSeedEnvironment({
    mongoUri: process.env.MONGO_URI,
    logger: console,
  });

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    assertSafeSeedEnvironment({
      mongoUri: process.env.MONGO_URI,
      connectedDbName: mongoose.connection.name || target.dbName,
      logger: console,
    });

    await seedMinuteManProductsCatalog({ logger: console });
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  runCli().catch((err) => {
    console.error(`[MinuteManSeed] ABORTED: ${err.message}`);
    process.exit(1);
  });
}

module.exports = {
  MINUTE_MAN_28_PRODUCTS,
  seedMinuteManProductsCatalog,
};
