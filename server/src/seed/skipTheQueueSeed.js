/**
 * EatLays — Phase 3.1 Safe Idempotent Skip the Queue Seeder
 *
 * Guarantees:
 *  - Enforces assertSafeSeedEnvironment() BEFORE connecting or writing.
 *  - Zero dropDatabase / deleteMany destructive resets.
 *  - Idempotent upserts keyed by unique slug / seedKey / foodCourt+name.
 *  - Preserves manual operational changes (isOpen, isActive, price, isAvailable, non-seed-managed records)
 *    across reruns unless explicit ALLOW_SEED_OVERWRITE=true is set on seed-managed records.
 *  - Never attaches all shops to a single vendor or auto-activates unassigned outlets.
 */

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const College = require('../models/College');
const FoodCourt = require('../models/FoodCourt');
const Shop = require('../models/Shop');
const MenuItem = require('../models/MenuItem');

const { assertSafeSeedEnvironment } = require('./seedGuard');
const {
  COLLEGE_SEED,
  FOOD_COURTS_SEED,
  SHOP_IMAGES,
  OUTLET_CATALOG,
  getAuthenticMenuItemsForOutlet,
} = require('./outletCatalog');
const {
  provisionDemoVendors,
  syncVendorDefaultOutletHints,
} = require('./provisionDemoVendors');

const normalizeSeedSegment = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const buildMenuSeedKey = (shopSlug, itemName, idx) =>
  `${shopSlug}::${normalizeSeedSegment(itemName) || `item-${idx}`}`;

const upsertCollege = async () => {
  let college = await College.findOne({ name: COLLEGE_SEED.name });
  if (!college) {
    college = await College.create({
      name: COLLEGE_SEED.name,
      location: COLLEGE_SEED.location,
    });
  }
  return college;
};

const upsertFoodCourts = async (collegeId) => {
  const byName = new Map();
  for (const fcSeed of FOOD_COURTS_SEED) {
    let fc = await FoodCourt.findOne({ name: fcSeed.name, collegeId });
    if (!fc) {
      fc = await FoodCourt.create({
        name: fcSeed.name,
        collegeId,
        status: fcSeed.status,
      });
    }
    byName.set(fcSeed.name, fc);
  }
  return byName;
};

const seedOutletsAndMenus = async ({
  college,
  foodCourtsByName,
  vendorsByKey,
  overwriteOperational = process.env.ALLOW_SEED_OVERWRITE === 'true',
}) => {
  const shopsBySlug = new Map();
  const stats = {
    shopsCreated: 0,
    shopsUpdatedMetadata: 0,
    shopsPreservedManual: 0,
    menuCreated: 0,
    menuUpdatedMetadata: 0,
    menuPreservedManual: 0,
    outletsSummary: [],
  };

  for (const outletDef of OUTLET_CATALOG) {
    const foodCourt = foodCourtsByName.get(outletDef.foodCourtName);
    if (!foodCourt) {
      throw new Error(`Missing food court "${outletDef.foodCourtName}" during outlet seed.`);
    }

    const assignedVendor = outletDef.vendorKey
      ? vendorsByKey.get(outletDef.vendorKey) || null
      : null;

    const image =
      SHOP_IMAGES[outletDef.name] ||
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=600';

    let shop = await Shop.findOne({
      $or: [
        { slug: outletDef.slug },
        { seedKey: outletDef.slug },
        { name: outletDef.name, foodCourtId: foodCourt._id },
      ],
    });

    if (!shop) {
      shop = await Shop.create({
        name: outletDef.name,
        slug: outletDef.slug,
        seedKey: outletDef.slug,
        isSeedManaged: true,
        description: outletDef.description,
        image,
        collegeId: college._id,
        foodCourtId: foodCourt._id,
        vendorId: assignedVendor ? assignedVendor._id : null,
        isActive: outletDef.isActive,
        isOpen: outletDef.isOpen,
        estimatedPreparationTime: outletDef.estimatedPreparationTime,
      });
      stats.shopsCreated++;
    } else if (shop.isSeedManaged === false) {
      // Manually created/curated shop: preserve operational settings completely, backfill missing slug only
      if (!shop.slug) {
        shop.slug = outletDef.slug;
        await shop.save();
      }
      stats.shopsPreservedManual++;
    } else {
      // Seed-managed shop: preserve manual operational changes (isOpen, isActive, vendorId) unless overwrite requested
      let changed = false;
      if (!shop.slug) { shop.slug = outletDef.slug; changed = true; }
      if (!shop.seedKey) { shop.seedKey = outletDef.slug; changed = true; }
      if (!shop.description) { shop.description = outletDef.description; changed = true; }
      if (!shop.image) { shop.image = image; changed = true; }

      if (overwriteOperational) {
        shop.vendorId = assignedVendor ? assignedVendor._id : null;
        shop.isActive = outletDef.isActive;
        shop.isOpen = outletDef.isOpen;
        changed = true;
      }

      if (changed) {
        await shop.save();
        stats.shopsUpdatedMetadata++;
      } else {
        stats.shopsPreservedManual++;
      }
    }

    shopsBySlug.set(outletDef.slug, shop);

    // Seed persisted MenuItem records ONLY if outlet has menu data in authenticMenus
    const sourceItems = getAuthenticMenuItemsForOutlet(outletDef.menuSourceKey);
    let outletMenuCount = 0;

    for (let idx = 0; idx < sourceItems.length; idx++) {
      const rawItem = sourceItems[idx];
      const seedKey = buildMenuSeedKey(outletDef.slug, rawItem.name, idx);

      let existingItem = await MenuItem.findOne({
        shopId: shop._id,
        $or: [{ seedKey }, { name: rawItem.name }],
      });

      if (!existingItem) {
        await MenuItem.create({
          shopId: shop._id,
          name: rawItem.name,
          description: rawItem.description || `${rawItem.name} prepared fresh at ${outletDef.name}.`,
          price: Number(rawItem.price),
          category: rawItem.category || 'Specialties',
          image: rawItem.image || undefined,
          isAvailable: rawItem.isAvailable !== false,
          seedKey,
          isSeedManaged: true,
        });
        stats.menuCreated++;
      } else if (existingItem.isSeedManaged === false) {
        // Non-seed-managed item: do not touch price/availability/description
        stats.menuPreservedManual++;
      } else {
        // Seed-managed item: never clobber vendor price or isAvailable edits unless overwriteOperational=true
        let itemDirty = false;
        if (!existingItem.seedKey) { existingItem.seedKey = seedKey; itemDirty = true; }
        if (!existingItem.category && rawItem.category) { existingItem.category = rawItem.category; itemDirty = true; }
        if (!existingItem.description && rawItem.description) { existingItem.description = rawItem.description; itemDirty = true; }

        if (overwriteOperational) {
          existingItem.price = Number(rawItem.price);
          existingItem.isAvailable = rawItem.isAvailable !== false;
          itemDirty = true;
        }

        if (itemDirty) {
          await existingItem.save();
          stats.menuUpdatedMetadata++;
        } else {
          stats.menuPreservedManual++;
        }
      }
      outletMenuCount++;
    }

    stats.outletsSummary.push({
      slug: outletDef.slug,
      name: outletDef.name,
      foodCourt: outletDef.foodCourtName,
      prototypeStatus: outletDef.prototypeStatus,
      isActive: shop.isActive !== false,
      isOpen: shop.isOpen !== false,
      hasVendor: Boolean(shop.vendorId),
      persistedMenuItems: outletMenuCount,
    });
  }

  return { shopsBySlug, stats };
};

const seedSkipTheQueue = async ({
  mongoUri = process.env.MONGO_URI,
  connectedDbName = mongoose.connection?.name || null,
  overwriteOperational = process.env.ALLOW_SEED_OVERWRITE === 'true',
  rotatePasswords = process.env.SKIP_QUEUE_ROTATE_DEMO_PASSWORDS === 'true',
  logger = console,
} = {}) => {
  const targetInfo = assertSafeSeedEnvironment({
    mongoUri,
    connectedDbName,
    logger,
  });

  const college = await upsertCollege();
  const foodCourtsByName = await upsertFoodCourts(college._id);
  const { vendorsByKey, summary: vendorSummary } = await provisionDemoVendors({
    college,
    rotatePasswords,
    logger,
  });
  const { shopsBySlug, stats } = await seedOutletsAndMenus({
    college,
    foodCourtsByName,
    vendorsByKey,
    overwriteOperational,
  });
  await syncVendorDefaultOutletHints({ vendorsByKey, shopsBySlug });

  return {
    targetInfo,
    collegeId: college._id.toString(),
    foodCourtCount: foodCourtsByName.size,
    vendors: vendorSummary,
    shopsAndMenus: stats,
  };
};

if (require.main === module) {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

  (async () => {
    try {
      const target = assertSafeSeedEnvironment({ mongoUri: process.env.MONGO_URI });
      await mongoose.connect(process.env.MONGO_URI);
      const result = await seedSkipTheQueue({
        mongoUri: process.env.MONGO_URI,
        connectedDbName: mongoose.connection.name || target.dbName,
      });
      console.log(
        `[SkipTheQueueSeed] Complete -> shopsCreated=${result.shopsAndMenus.shopsCreated}, menuCreated=${result.shopsAndMenus.menuCreated}, vendorsCreated=${result.vendors.created}`
      );
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('[SkipTheQueueSeed] Aborted:', err.message);
      try {
        await mongoose.disconnect();
      } catch {}
      process.exit(1);
    }
  })();
}

module.exports = {
  seedSkipTheQueue,
  buildMenuSeedKey,
  normalizeSeedSegment,
};
