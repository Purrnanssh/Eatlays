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

    // 4. Product Categories (STRICTLY NO RESTAURANT FOOD — 16 Blinkit-style grocery & essentials categories)
    const categoriesData = [
      {
        name: 'Dairy, Bread & Eggs',
        slug: 'dairy-bread-eggs',
        description: 'Fresh milk, brown bread, butter, paneer and daily dairy staples',
        icon: 'Milk',
        image: '/images/minuteman-categories/dairy-bread-eggs.png',
        displayOrder: 1,
      },
      {
        name: 'Fruits & Vegetables',
        slug: 'fruits-vegetables',
        description: 'Fresh seasonal fruits, bananas, apples and crisp leafy greens',
        icon: 'Apple',
        image: '/images/minuteman-categories/fruits-vegetables.png',
        displayOrder: 2,
      },
      {
        name: 'Cold Drinks & Juices',
        slug: 'cold-drinks-juices',
        description: 'Chilled sodas, packaged fruit juices, mineral water and energy drinks',
        icon: 'CupSoda',
        image: '/images/minuteman-categories/cold-drinks-juices.png',
        displayOrder: 3,
      },
      {
        name: 'Snacks & Munchies',
        slug: 'snacks-munchies',
        description: 'Crisps, namkeen, bhujia, chips and roasted popcorn',
        icon: 'Cookie',
        image: '/images/minuteman-categories/snacks-munchies.png',
        displayOrder: 4,
      },
      {
        name: 'Breakfast & Instant Food',
        slug: 'breakfast-instant-food',
        description: 'Instant noodles, cup ramen, corn flakes and quick-cook oats',
        icon: 'Flame',
        image: '/images/minuteman-categories/breakfast-instant-food.png',
        displayOrder: 5,
      },
      {
        name: 'Sweet Tooth',
        slug: 'sweet-tooth',
        description: 'Chocolates, ice creams, wafers and midnight dessert cravings',
        icon: 'Candy',
        image: '/images/minuteman-categories/sweet-tooth.png',
        displayOrder: 6,
      },
      {
        name: 'Bakery & Biscuits',
        slug: 'bakery-biscuits',
        description: 'Cream cookies, digestive oats biscuits, butter cookies and rusks',
        icon: 'Package',
        image: '/images/minuteman-categories/bakery-biscuits.png',
        displayOrder: 7,
      },
      {
        name: 'Tea, Coffee & Milk Drinks',
        slug: 'tea-coffee-milk-drinks',
        description: 'Instant coffee, iced lattes, tea packs and malt health drinks',
        icon: 'Coffee',
        image: '/images/minuteman-categories/tea-coffee-milk-drinks.png',
        displayOrder: 8,
      },
      {
        name: 'Atta, Rice & Dal',
        slug: 'atta-rice-dal',
        description: 'Whole wheat atta, basmati rice, lentils and pantry grains',
        icon: 'Wheat',
        image: '/images/minuteman-categories/atta-rice-dal.png',
        displayOrder: 9,
      },
      {
        name: 'Masala, Oil & More',
        slug: 'masala-oil-more',
        description: 'Cooking oils, everyday Indian spices, salt and pantry seasonings',
        icon: 'Sparkles',
        image: '/images/minuteman-categories/masala-oil-more.png',
        displayOrder: 10,
      },
      {
        name: 'Sauces & Spreads',
        slug: 'sauces-spreads',
        description: 'Tomato ketchup, peanut butter, hazelnut spread and jams',
        icon: 'Utensils',
        image: '/images/minuteman-categories/sauces-spreads.png',
        displayOrder: 11,
      },
      {
        name: 'Organic & Healthy Living',
        slug: 'organic-healthy-living',
        description: 'Organic quinoa, raw honey, dry fruits and wholesome superfoods',
        icon: 'Leaf',
        image: '/images/minuteman-categories/organic-healthy-living.png',
        displayOrder: 12,
      },
      {
        name: 'Pharma & Wellness',
        slug: 'pharma-wellness',
        description: 'Hand sanitizers, herbal syrups, ORS hydration and first-aid care',
        icon: 'HeartPulse',
        image: '/images/minuteman-categories/pharma-wellness.png',
        displayOrder: 13,
      },
      {
        name: 'Cleaning Essentials',
        slug: 'cleaning-essentials',
        description: 'Liquid laundry detergents, bathroom cleaners and dishwash gels',
        icon: 'SprayCan',
        image: '/images/minuteman-categories/cleaning-essentials.png',
        displayOrder: 14,
      },
      {
        name: 'Home & Office',
        slug: 'home-office',
        description: 'Notebooks, glue sticks, batteries, tissues and room fresheners',
        icon: 'Bookmark',
        image: '/images/minuteman-categories/home-office.png',
        displayOrder: 15,
      },
      {
        name: 'Personal Care',
        slug: 'personal-care',
        description: 'Shampoo, bath soaps, toothpaste, deodorants and daily grooming',
        icon: 'Smile',
        image: '/images/minuteman-categories/personal-care.png',
        displayOrder: 16,
      },
    ];

    const LEGACY_CATEGORY_NAMES = [
      'Instant Noodles & Quick Eats',
      'Beverages & Cold Drinks',
      'Packaged Water & Energy Drinks',
      'Biscuits & Bakery Treats',
      'Breakfast & Spreads',
      'Personal Care & Grooming',
      'Everyday Hostel Essentials',
      'Daily Essentials',
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      let catDoc = await MinuteManCategory.findOne({ name: cat.name });
      if (!catDoc) {
        catDoc = await MinuteManCategory.create({ ...cat, isActive: true });
      } else {
        catDoc.slug = cat.slug;
        catDoc.description = cat.description;
        catDoc.icon = cat.icon;
        catDoc.image = cat.image;
        catDoc.displayOrder = cat.displayOrder;
        catDoc.isActive = true;
        await catDoc.save();
      }
      categoryMap[cat.name] = catDoc;
    }

    for (const legacyName of LEGACY_CATEGORY_NAMES) {
      const legacyDoc = await MinuteManCategory.findOne({ name: legacyName });
      if (legacyDoc && legacyDoc.isActive) {
        legacyDoc.isActive = false;
        await legacyDoc.save();
      }
    }
    console.log(`Configured ${Object.keys(categoryMap).length} product categories`);

    // 5. Authentic Blinkit Packaged Products (Core 12 SKUs)
    const IMG = (suffix, w = 900) =>
      `https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=${w}/da/cms-assets/cms/product/${suffix}`;

    const productsData = [
      {
        productId: 'MM-PRD-001',
        name: "Lay's India's Magic Masala Potato Chips",
        brand: "Lay's",
        category: 'Snacks & Munchies',
        subcategory: 'Chips & Wafers',
        sellingPrice: 2500,
        mrp: 0,
        purchaseCost: 1900,
        unit: 'pack',
        packageSize: '58 g',
        deliveryEta: '9 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Bestseller'],
        description: 'Crispy ridged potato chips seasoned with bold Indian masala spices.',
        image: IMG('rc-upload-1776398906000-172.png'),
        lowStockThreshold: 10,
        initialStock: 55
      },
      {
        productId: 'MM-PRD-002',
        name: 'Kurkure Masala Munch Crisps',
        brand: 'Kurkure',
        category: 'Snacks & Munchies',
        subcategory: 'Chips & Wafers',
        sellingPrice: 2000,
        mrp: 0,
        purchaseCost: 1500,
        unit: 'pack',
        packageSize: '75 g',
        deliveryEta: '9 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Bestseller'],
        description: 'Crunchy puffed corn curls coated in classic chatpata masala.',
        image: IMG('rc-upload-1780634830965-687.png'),
        lowStockThreshold: 10,
        initialStock: 60
      },
      {
        productId: 'MM-PRD-003',
        name: 'Maggi Double Masala Instant Noodles',
        brand: 'Maggi',
        category: 'Breakfast & Instant Food',
        subcategory: 'Noodles',
        sellingPrice: 2000,
        mrp: 0,
        purchaseCost: 1500,
        unit: 'pack',
        packageSize: '95 g',
        deliveryEta: '10 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Bestseller'],
        description: 'Extra-spiced 2-minute instant masala noodles with rich tastemaker.',
        image: IMG('rc-upload-1771553348655-939.png'),
        lowStockThreshold: 15,
        initialStock: 80
      },
      {
        productId: 'MM-PRD-004',
        name: 'Yippee Magic Masala Instant Noodles with Added Veggies',
        brand: 'Sunfeast Yippee!',
        category: 'Breakfast & Instant Food',
        subcategory: 'Noodles',
        sellingPrice: 8100,
        mrp: 9000,
        purchaseCost: 6500,
        unit: 'pack',
        packageSize: '408 g',
        deliveryEta: '10 mins',
        isVeg: true,
        isFeatured: false,
        tags: ['Value Pack'],
        description: 'Long, non-sticky round noodle blocks with real dehydrated veggies.',
        image: IMG('rc-upload-1775218772831-48.png'),
        lowStockThreshold: 8,
        initialStock: 42
      },
      {
        productId: 'MM-PRD-005',
        name: 'Coca-Cola Diet Coke Soft Drink',
        brand: 'Coca-Cola',
        category: 'Cold Drinks & Juices',
        subcategory: 'Soft Drinks',
        sellingPrice: 5000,
        mrp: 0,
        purchaseCost: 3900,
        unit: 'can',
        packageSize: '330 ml',
        deliveryEta: '10 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Chilled', 'Zero Sugar'],
        description: 'Crisp, zero-sugar refreshing cola served ice-cold in a sleek can.',
        image: IMG('83b37878-5b24-469f-819c-3e1390cad7f2.png'),
        lowStockThreshold: 10,
        initialStock: 48
      },
      {
        productId: 'MM-PRD-006',
        name: 'Tata Coffee Grand Classic Instant Coffee',
        brand: 'Tata Coffee',
        category: 'Tea, Coffee & Milk Drinks',
        subcategory: 'Coffee',
        sellingPrice: 12200,
        mrp: 16000,
        purchaseCost: 9800,
        unit: 'pack',
        packageSize: '45 g',
        deliveryEta: '11 mins',
        isVeg: true,
        isFeatured: false,
        tags: ['Great Deal'],
        description: 'Aromatic blend of instant coffee powder and flavour-locked decoction crystals.',
        image: IMG('0717e209-175c-4998-bfbf-acdc674d1ae1.png'),
        lowStockThreshold: 8,
        initialStock: 35
      },
      {
        productId: 'MM-PRD-007',
        name: 'Bisleri Packaged Water',
        brand: 'Bisleri',
        category: 'Cold Drinks & Juices',
        subcategory: 'Water',
        sellingPrice: 2000,
        mrp: 0,
        purchaseCost: 1400,
        unit: 'bottle',
        packageSize: '1 ltr',
        deliveryEta: '9 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Essential'],
        description: 'Pure, balanced mineral drinking water trusted across India.',
        image: IMG('84ba0e86-2197-436b-870e-78029ad232e1.png', 1080),
        lowStockThreshold: 20,
        initialStock: 100
      },
      {
        productId: 'MM-PRD-008',
        name: 'Sting Energy Drink',
        brand: 'Sting',
        category: 'Cold Drinks & Juices',
        subcategory: 'Energy Drinks',
        sellingPrice: 2000,
        mrp: 0,
        purchaseCost: 1500,
        unit: 'bottle',
        packageSize: '250 ml',
        deliveryEta: '9 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Chilled'],
        description: 'Electrifying berry-flavoured caffeinated energy beverage.',
        image: IMG('e5ee4c8a-19b7-4565-8719-bb65109adcd8.png', 1080),
        lowStockThreshold: 15,
        initialStock: 75
      },
      {
        productId: 'MM-PRD-009',
        name: 'Sunfeast Dark Fantasy Choco Fill Cookies',
        brand: 'Sunfeast',
        category: 'Bakery & Biscuits',
        subcategory: 'Cookies',
        sellingPrice: 3900,
        mrp: 4000,
        purchaseCost: 3000,
        unit: 'pack',
        packageSize: '69 g',
        deliveryEta: '10 mins',
        isVeg: true,
        isFeatured: true,
        tags: ['Bestseller'],
        description: 'Crisp baked golden cookies filled with luscious molten chocolate crème.',
        image: IMG('rc-upload-1785296870947-392.png'),
        lowStockThreshold: 10,
        initialStock: 45
      },
      {
        productId: 'MM-PRD-010',
        name: 'Colgate Strong Teeth Anticavity Toothpaste',
        brand: 'Colgate',
        category: 'Personal Care',
        subcategory: 'Oral Care',
        sellingPrice: 9900,
        mrp: 10300,
        purchaseCost: 7800,
        unit: 'tube',
        packageSize: '150 g',
        deliveryEta: '12 mins',
        isVeg: null,
        isFeatured: false,
        tags: ['Essential'],
        description: 'Amino Shakti calcium-boost toothpaste for stronger enamel and fresh breath.',
        image: IMG('03dcee3b-bb97-4d1a-94ed-251e4fb695da.png'),
        lowStockThreshold: 5,
        initialStock: 30
      },
      {
        productId: 'MM-PRD-011',
        name: 'Dove Beauty Cream Soap',
        brand: 'Dove',
        category: 'Personal Care',
        subcategory: 'Bathing Soaps',
        sellingPrice: 6500,
        mrp: 0,
        purchaseCost: 5000,
        unit: 'piece',
        packageSize: '100 g',
        deliveryEta: '12 mins',
        isVeg: null,
        isFeatured: false,
        tags: ['Essential'],
        description: 'Gentle cleansing bar with 1/4 moisturising cream for soft, nourished skin.',
        image: IMG('9ea34243-476b-4905-a91e-037efc3b483d.png'),
        lowStockThreshold: 8,
        initialStock: 35
      },
      {
        productId: 'MM-PRD-012',
        name: 'Classmate Pulse 1 Subject Single Line Notebook',
        brand: 'Classmate',
        category: 'Home & Office',
        subcategory: 'Notebooks & Diaries',
        sellingPrice: 7500,
        mrp: 7600,
        purchaseCost: 5800,
        unit: 'book',
        packageSize: '1 pc',
        deliveryEta: '12 mins',
        isVeg: null,
        isFeatured: false,
        tags: ['Essential'],
        description: 'Spiral single-line 200-page notebook with bright, smooth writing sheets.',
        image: IMG('5c5e1af8-4964-47de-8045-6bc695d00e18.png'),
        lowStockThreshold: 5,
        initialStock: 32
      }
    ];

    for (const prd of productsData) {
      const categoryDoc = categoryMap[prd.category];
      let productDoc = await MinuteManProduct.findOne({ productId: prd.productId });
      if (!productDoc) {
        productDoc = await MinuteManProduct.create({
          productId: prd.productId,
          name: prd.name,
          brand: prd.brand || '',
          subcategory: prd.subcategory || '',
          categoryId: categoryDoc._id,
          description: prd.description,
          unit: prd.unit,
          packageSize: prd.packageSize || '',
          sellingPrice: prd.sellingPrice,
          mrp: prd.mrp || 0,
          purchaseCost: prd.purchaseCost,
          deliveryEta: prd.deliveryEta || '10 mins',
          isVeg: prd.isVeg !== undefined ? prd.isVeg : null,
          tags: prd.tags || [],
          image: prd.image,
          lowStockThreshold: prd.lowStockThreshold,
          isFeatured: Boolean(prd.isFeatured),
          isActive: true
        });
      } else if (String(productDoc.categoryId) !== String(categoryDoc._id)) {
        productDoc.categoryId = categoryDoc._id;
        await productDoc.save();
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
