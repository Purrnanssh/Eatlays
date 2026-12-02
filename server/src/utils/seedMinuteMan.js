const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const MinuteManSetting = require('../models/minuteman/MinuteManSetting');
const MinuteManLocation = require('../models/minuteman/MinuteManLocation');
const MinuteManHostel = require('../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../models/minuteman/MinuteManBlock');
const MinuteManCategory = require('../models/minuteman/MinuteManCategory');
const MinuteManProduct = require('../models/minuteman/MinuteManProduct');
const MinuteManInventory = require('../models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('../models/minuteman/MinuteManInventoryTransaction');
const { assertSafeSeedEnvironment } = require('../seed/seedGuard');

const seedMinuteManData = async () => {
  try {
    console.log('Seeding Minute Man core data...');

    // 1. Settings
    let settings = await MinuteManSetting.findOne();
    if (!settings) {
      settings = await MinuteManSetting.create({
        isServiceEnabled: true,
        defaultDeliveryFee: 10,
        defaultPartnerPayout: 15,
        primaryAcceptanceWindowSeconds: 15,
        fallbackAcceptanceWindowSeconds: 30,
        maxActiveOrdersPerPartner: 2,
        payAfterDeliveryEnabled: true,
        maxPayAfterDeliveryOrderValue: 300,
        maxOverdueAllowed: 0,
        maintenanceMode: false,
      });
      console.log('Created default MinuteMan settings');
    }

    // 2. Inventory Locations (Fulfilment Hubs)
    const locationsData = [
      { locationId: 'LOC-CENTRAL', name: 'Central Campus Fulfilment Hub', description: 'Central stock hub serving Boys Hostels 1-7', address: 'Block 32, Ground Floor' },
      { locationId: 'LOC-SOUTH', name: 'South Campus Hub', description: 'Southern stock depot serving Boys Hostels 8-13', address: 'South Avenue, Gate 4' },
      { locationId: 'LOC-NORTH-GIRLS', name: 'North Girls Campus Depot', description: 'North residential depot serving Girls Hostels 1-6', address: 'Girls Hostel Complex North' },
      { locationId: 'LOC-EAST-GIRLS', name: 'East Girls Campus Depot', description: 'East residential depot serving Girls Hostels 7-12', address: 'Girls Hostel Complex East' },
      { locationId: 'LOC-APARTMENTS', name: 'Uni-Apartment Store', description: 'Residential apartment hub for student & faculty residences', address: 'Uni-Apartments Tower Central' },
    ];

    const locationMap = {};
    for (const loc of locationsData) {
      let doc = await MinuteManLocation.findOne({ locationId: loc.locationId });
      if (!doc) {
        doc = await MinuteManLocation.create(loc);
      }
      locationMap[loc.locationId] = doc;
    }
    console.log(`Configured ${Object.keys(locationMap).length} fulfilment hubs`);

    // 3. Hostels & Blocks
    // 13 Boys Hostels, 12 Girls Hostels, 1 University Apartment
    const hostelsConfig = [];

    // Boys Hostels 1 to 13
    for (let i = 1; i <= 13; i++) {
      const hub = i <= 7 ? locationMap['LOC-CENTRAL']._id : locationMap['LOC-SOUTH']._id;
      hostelsConfig.push({
        hostelId: `BH-${i}`,
        name: `Boys Hostel ${i}`,
        category: 'BOYS',
        inventoryLocationId: hub,
        blocks: ['Block A', 'Block B', 'Block C']
      });
    }

    // Girls Hostels 1 to 12
    for (let i = 1; i <= 12; i++) {
      const hub = i <= 6 ? locationMap['LOC-NORTH-GIRLS']._id : locationMap['LOC-EAST-GIRLS']._id;
      hostelsConfig.push({
        hostelId: `GH-${i}`,
        name: `Girls Hostel ${i}`,
        category: 'GIRLS',
        inventoryLocationId: hub,
        blocks: ['Block A', 'Block B']
      });
    }

    // 1 University Apartment (supports both STUDENT and TEACHER residents)
    hostelsConfig.push({
      hostelId: 'UNI-APT-1',
      name: 'Uni-Apartments Complex',
      category: 'UNIVERSITY_APARTMENT',
      residentTypes: ['STUDENT', 'TEACHER'],
      inventoryLocationId: locationMap['LOC-APARTMENTS']._id,
      associatedLocationIds: [locationMap['LOC-APARTMENTS']._id],
      blocks: ['Wing North', 'Wing South', 'Faculty Tower']
    });

    const blockMap = {};
    for (const h of hostelsConfig) {
      let hostelDoc = await MinuteManHostel.findOne({ hostelId: h.hostelId });
      if (!hostelDoc) {
        hostelDoc = await MinuteManHostel.create({
          hostelId: h.hostelId,
          name: h.name,
          category: h.category,
          residentTypes: h.residentTypes || ['STUDENT'],
          inventoryLocationId: h.inventoryLocationId,
          associatedLocationIds: h.associatedLocationIds || [h.inventoryLocationId],
          isActive: true,
          totalBlocks: h.blocks.length,
        });
      } else {
        hostelDoc.category = h.category;
        if (h.residentTypes) hostelDoc.residentTypes = h.residentTypes;
        hostelDoc.totalBlocks = h.blocks.length;
        await hostelDoc.save();
      }

      // Link location to serving hostel
      if (h.inventoryLocationId) {
        await MinuteManLocation.findByIdAndUpdate(h.inventoryLocationId, {
          $addToSet: { servingHostelIds: hostelDoc._id },
        });
      }

      for (const blockName of h.blocks) {
        const bId = `${h.hostelId}-${blockName.replace(/\s+/g, '-').toUpperCase()}`;
        let blockDoc = await MinuteManBlock.findOne({ blockId: bId });
        if (!blockDoc) {
          blockDoc = await MinuteManBlock.create({
            blockId: bId,
            hostelId: hostelDoc._id,
            name: blockName,
            isActive: true,
            isDeliveryEligible: true,
            inventoryLocationId: h.inventoryLocationId
          });
        } else {
          blockDoc.isDeliveryEligible = true;
          await blockDoc.save();
        }

        // Link location to serving block
        if (h.inventoryLocationId) {
          await MinuteManLocation.findByIdAndUpdate(h.inventoryLocationId, {
            $addToSet: { servingBlockIds: blockDoc._id },
          });
        }

        blockMap[bId] = blockDoc;
      }
    }
    console.log(`Configured ${hostelsConfig.length} Hostels (13 Boys, 12 Girls, 1 Uni-Apartment) and associated blocks`);

    // 4. Product Categories (STRICTLY NO RESTAURANT FOOD)
    const categoriesData = [
      { name: 'Snacks & Munchies', description: 'Crisps, namkeen, chips and roasted snacks', icon: 'Cookie', displayOrder: 1 },
      { name: 'Instant Noodles & Quick Eats', description: 'Noodles, cup ramen, and ready oats', icon: 'Flame', displayOrder: 2 },
      { name: 'Beverages & Cold Drinks', description: 'Sodas, packaged fruit juices, and iced tea', icon: 'Coffee', displayOrder: 3 },
      { name: 'Packaged Water & Energy Drinks', description: 'Mineral water and hydration boosters', icon: 'Sparkles', displayOrder: 4 },
      { name: 'Biscuits & Bakery Treats', description: 'Cookies, cream biscuits, and rusks', icon: 'Package', displayOrder: 5 },
      { name: 'Breakfast & Spreads', description: 'Peanut butter, corn flakes, instant coffee and tea bags', icon: 'Sun', displayOrder: 6 },
      { name: 'Personal Care & Grooming', description: 'Soaps, toothpaste, shampoo, and sanitizers', icon: 'Smile', displayOrder: 7 },
      { name: 'Everyday Hostel Essentials', description: 'Tissues, pens, notebooks, batteries', icon: 'Bookmark', displayOrder: 8 },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      let catDoc = await MinuteManCategory.findOne({ name: cat.name });
      if (!catDoc) {
        catDoc = await MinuteManCategory.create(cat);
      }
      categoryMap[cat.name] = catDoc;
    }
    console.log(`Configured ${Object.keys(categoryMap).length} product categories`);

    // 5. Authentic Packaged Products
    const productsData = [
      {
        productId: 'MM-PRD-001',
        name: "Lay's India's Magic Masala (50g)",
        category: 'Snacks & Munchies',
        sellingPrice: 2000,
        purchaseCost: 1500,
        unit: 'pack',
        description: 'Spicy ridged potato chips packed with Indian spices.',
        image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 10,
        initialStock: 50
      },
      {
        productId: 'MM-PRD-002',
        name: 'Kurkure Masala Munch (45g)',
        category: 'Snacks & Munchies',
        sellingPrice: 2000,
        purchaseCost: 1500,
        unit: 'pack',
        description: 'Crispy puffed corn curls with signature chatpata flavour.',
        image: 'https://images.unsplash.com/photo-1621447504864-d8686e12698c?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 10,
        initialStock: 60
      },
      {
        productId: 'MM-PRD-003',
        name: 'Maggi 2-Minute Masala Noodles (70g)',
        category: 'Instant Noodles & Quick Eats',
        sellingPrice: 1500,
        purchaseCost: 1100,
        unit: 'pack',
        description: 'The iconic instant noodle snack with authentic tastemaker spice blend.',
        image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 15,
        initialStock: 80
      },
      {
        productId: 'MM-PRD-004',
        name: 'Nissin Cup Noodles - Spicy Chunky Chicken (70g)',
        category: 'Instant Noodles & Quick Eats',
        sellingPrice: 5000,
        purchaseCost: 3800,
        unit: 'cup',
        description: 'Just add boiling water for quick hot noodles in your hostel room.',
        image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 8,
        initialStock: 40
      },
      {
        productId: 'MM-PRD-005',
        name: 'Coca-Cola Zero Sugar Can (300ml)',
        category: 'Beverages & Cold Drinks',
        sellingPrice: 4000,
        purchaseCost: 3000,
        unit: 'can',
        description: 'Chilled refreshing zero-calorie cola beverage.',
        image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 10,
        initialStock: 45
      },
      {
        productId: 'MM-PRD-006',
        name: 'Nescafe Chilled Iced Latte (180ml)',
        category: 'Beverages & Cold Drinks',
        sellingPrice: 4500,
        purchaseCost: 3400,
        unit: 'can',
        description: 'Smooth and milky ready-to-drink chilled coffee boost.',
        image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 10,
        initialStock: 35
      },
      {
        productId: 'MM-PRD-007',
        name: 'Bisleri Packaged Natural Mineral Water (1L)',
        category: 'Packaged Water & Energy Drinks',
        sellingPrice: 2000,
        purchaseCost: 1400,
        unit: 'bottle',
        description: 'Pure, safe and mineral-enriched drinking water bottle.',
        image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 20,
        initialStock: 100
      },
      {
        productId: 'MM-PRD-008',
        name: 'Sting Energy Drink (250ml)',
        category: 'Packaged Water & Energy Drinks',
        sellingPrice: 2000,
        purchaseCost: 1500,
        unit: 'bottle',
        description: 'Electrifying berry flavored high-energy drink.',
        image: 'https://images.unsplash.com/photo-1622543925917-763c34d1a86e?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 15,
        initialStock: 75
      },
      {
        productId: 'MM-PRD-009',
        name: 'Cadbury Oreo Original Vanilla Cookies (120g)',
        category: 'Biscuits & Bakery Treats',
        sellingPrice: 3500,
        purchaseCost: 2700,
        unit: 'pack',
        description: 'Rich chocolate cookie sandwiches filled with smooth vanilla cream.',
        image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 10,
        initialStock: 40
      },
      {
        productId: 'MM-PRD-010',
        name: 'Colgate MaxFresh Peppermint Toothpaste (80g)',
        category: 'Personal Care & Grooming',
        sellingPrice: 6500,
        purchaseCost: 5200,
        unit: 'tube',
        description: 'Cooling crystals for long-lasting fresh breath and oral hygiene.',
        image: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 5,
        initialStock: 25
      },
      {
        productId: 'MM-PRD-011',
        name: 'Dettol Original Germ Protection Soap (75g)',
        category: 'Personal Care & Grooming',
        sellingPrice: 4000,
        purchaseCost: 3100,
        unit: 'piece',
        description: 'Antibacterial bath soap providing trusted 99.9% protection.',
        image: 'https://images.unsplash.com/photo-1607006314646-6216a6713e8b?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 8,
        initialStock: 30
      },
      {
        productId: 'MM-PRD-012',
        name: 'Classmate Pulse A4 Spiral Notebook (160 Pages)',
        category: 'Everyday Hostel Essentials',
        sellingPrice: 8000,
        purchaseCost: 6000,
        unit: 'book',
        description: 'Single line ruled spiral notebook with smooth, acid-free pages.',
        image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
        lowStockThreshold: 5,
        initialStock: 30
      }
    ];

    for (const prd of productsData) {
      const categoryDoc = categoryMap[prd.category];
      let productDoc = await MinuteManProduct.findOne({ productId: prd.productId });
      if (!productDoc) {
        productDoc = await MinuteManProduct.create({
          productId: prd.productId,
          name: prd.name,
          categoryId: categoryDoc._id,
          description: prd.description,
          unit: prd.unit,
          sellingPrice: prd.sellingPrice,
          purchaseCost: prd.purchaseCost,
          image: prd.image,
          lowStockThreshold: prd.lowStockThreshold,
          isActive: true
        });
      }

      // Seed inventory for this product across all active locations
      for (const locKey of Object.keys(locationMap)) {
        const loc = locationMap[locKey];
        let invDoc = await MinuteManInventory.findOne({ locationId: loc._id, productId: productDoc._id });
        if (!invDoc) {
          invDoc = await MinuteManInventory.create({
            locationId: loc._id,
            productId: productDoc._id,
            currentStock: prd.initialStock,
            reservedStock: 0
          });

          await MinuteManInventoryTransaction.create({
            locationId: loc._id,
            productId: productDoc._id,
            type: 'PURCHASE',
            quantity: prd.initialStock,
            balanceAfter: prd.initialStock,
            reason: 'Initial opening inventory seed'
          });
        }
      }
    }
    console.log(`Seeded ${productsData.length} products with location-based inventories.`);
    console.log('Minute Man seed completed successfully!');
  } catch (error) {
    console.error('Minute Man seed error:', error);
  }
};

module.exports = { seedMinuteManData };

if (require.main === module) {
  (async () => {
    try {
      const target = assertSafeSeedEnvironment({ mongoUri: process.env.MONGO_URI });
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
      assertSafeSeedEnvironment({
        mongoUri: process.env.MONGO_URI,
        connectedDbName: mongoose.connection.name || target.dbName,
      });
      await seedMinuteManData();
      console.log('Done.');
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Minute Man seed aborted:', err.message);
      try {
        await mongoose.disconnect();
      } catch {}
      process.exit(1);
    }
  })();
}
