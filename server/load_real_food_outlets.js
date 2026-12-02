const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const FoodCourt = require('./src/models/FoodCourt');
const Shop = require('./src/models/Shop');
const MenuItem = require('./src/models/MenuItem');
const College = require('./src/models/College');
const User = require('./src/models/User');

// Additional signature menus for shops that had empty arrays in seedFoodCourts.js
const ADDITIONAL_MENUS = {
  'Chai Sutta Bar': [
    { name: 'Adrak Chai (Kulhad)', price: 20, category: 'Chai' },
    { name: 'Elaichi Chai (Kulhad)', price: 20, category: 'Chai' },
    { name: 'Chocolate Chai (Kulhad)', price: 25, category: 'Chai' },
    { name: 'Rose Chai (Kulhad)', price: 25, category: 'Chai' },
    { name: 'Kesar Chai (Kulhad)', price: 30, category: 'Chai' },
    { name: 'Bun Maska', price: 35, category: 'Snacks' },
    { name: 'Bun Maska Jam', price: 40, category: 'Snacks' },
    { name: 'Peri Peri Fries', price: 80, category: 'Fries' },
    { name: 'Sweet Corn Fries', price: 70, category: 'Fries' },
    { name: 'CSB Special Masala Maggi', price: 60, category: 'Maggi' },
    { name: 'Double Cheese Maggi', price: 75, category: 'Maggi' }
  ],
  'Belgian Waffle': [
    { name: 'Belgian Chocolate Waffle', price: 120, category: 'Waffles' },
    { name: 'Nutella Waffle', price: 140, category: 'Waffles' },
    { name: 'Red Velvet Waffle', price: 130, category: 'Waffles' },
    { name: 'Butterscotch Crunch Waffle', price: 110, category: 'Waffles' },
    { name: 'Triple Chocolate Waffle', price: 150, category: 'Waffles' },
    { name: 'KitKat Waffle', price: 140, category: 'Waffles' },
    { name: 'Berry Bliss Waffle', price: 130, category: 'Waffles' },
    { name: 'Chocolate Waffle Crisps', price: 90, category: 'Crisps' },
    { name: 'Belgian Chocolate Shake', price: 110, category: 'Shakes' }
  ],
  'Oven Express': [
    { name: 'Margherita Pizza (7-inch)', price: 120, category: 'Pizza' },
    { name: 'Farmhouse Veggie Pizza', price: 160, category: 'Pizza' },
    { name: 'Peppy Paneer Pizza', price: 180, category: 'Pizza' },
    { name: 'Cheese Burst Pizza', price: 200, category: 'Pizza' },
    { name: 'Garlic Breadsticks with Dip', price: 90, category: 'Sides' },
    { name: 'Stuffed Cheesy Garlic Bread', price: 120, category: 'Sides' },
    { name: 'White Sauce Cheesy Pasta', price: 130, category: 'Pasta' },
    { name: 'Red Arrabiata Pasta', price: 120, category: 'Pasta' },
    { name: 'Choco Lava Cake', price: 70, category: 'Dessert' }
  ],
  'Hangouts': [
    { name: 'Crispy Veg Burger', price: 60, category: 'Burgers' },
    { name: 'Double Cheese Burger', price: 90, category: 'Burgers' },
    { name: 'Grilled Paneer Burger', price: 100, category: 'Burgers' },
    { name: 'Cheesy Salsa Nachos', price: 80, category: 'Snacks' },
    { name: 'Loaded Mexican Fries', price: 110, category: 'Fries' },
    { name: 'Blue Lagoon Mocktail', price: 70, category: 'Beverages' },
    { name: 'Cold Coffee Frappe', price: 80, category: 'Beverages' }
  ],
  'Kathi Roll': [
    { name: 'Classic Paneer Kathi Roll', price: 90, category: 'Rolls' },
    { name: 'Double Paneer Kathi Roll', price: 120, category: 'Rolls' },
    { name: 'Soya Chaap Kathi Roll', price: 90, category: 'Rolls' },
    { name: 'Veggie Loaded Roll', price: 80, category: 'Rolls' },
    { name: 'Spicy Corn Cheese Roll', price: 100, category: 'Rolls' },
    { name: 'Chilli Paneer Roll', price: 110, category: 'Rolls' },
    { name: 'Aloo Tikki Roll', price: 70, category: 'Rolls' }
  ],
  'Lamba Juice Bar': [
    { name: 'Fresh Mosambi Juice', price: 60, category: 'Fresh Juices' },
    { name: 'Sweet Orange Juice', price: 70, category: 'Fresh Juices' },
    { name: 'Pomegranate (Anaar) Juice', price: 90, category: 'Fresh Juices' },
    { name: 'Chilled Pineapple Juice', price: 70, category: 'Fresh Juices' },
    { name: 'Special Mixed Fruit Juice', price: 80, category: 'Fresh Juices' },
    { name: 'Alphonso Mango Shake', price: 80, category: 'Shakes' },
    { name: 'Banana Date Shake', price: 70, category: 'Shakes' },
    { name: 'KitKat Milkshake', price: 90, category: 'Shakes' }
  ],
  'Chaat Current': [
    { name: 'Delhi Golgappe (6 pcs)', price: 40, category: 'Chaat' },
    { name: 'Dahi Bhalla Chaat', price: 70, category: 'Chaat' },
    { name: 'Crispy Papdi Chaat', price: 70, category: 'Chaat' },
    { name: 'Crispy Aloo Tikki (with Dahi/Chutney)', price: 60, category: 'Chaat' },
    { name: 'Mumbai Sev Puri', price: 60, category: 'Chaat' },
    { name: 'Special Raj Kachori', price: 90, category: 'Chaat' },
    { name: 'Sukha Bhel Puri', price: 50, category: 'Chaat' }
  ],
  'Kannu ki Chai': [
    { name: 'Special Cutting Chai', price: 20, category: 'Chai' },
    { name: 'Jaggery (Gud) Masala Chai', price: 25, category: 'Chai' },
    { name: 'Mumbai Vada Pav', price: 40, category: 'Quick Bites' },
    { name: 'Cheese Grilled Vada Pav', price: 55, category: 'Quick Bites' },
    { name: 'Indori Poha', price: 40, category: 'Quick Bites' },
    { name: 'Rava Upma', price: 40, category: 'Quick Bites' },
    { name: 'Hot Samosa (2 pcs)', price: 30, category: 'Quick Bites' }
  ],
  'Yippee Café': [
    { name: 'Classic Masala Yippee', price: 40, category: 'Noodles' },
    { name: 'Double Masala Yippee', price: 50, category: 'Noodles' },
    { name: 'Cheesy Corn Yippee', price: 70, category: 'Noodles' },
    { name: 'Butter Vegetable Yippee', price: 65, category: 'Noodles' },
    { name: 'Schezwan Spicy Yippee', price: 65, category: 'Noodles' },
    { name: 'Peri Peri Tadka Yippee', price: 65, category: 'Noodles' },
    { name: 'Cheese Burst Yippee', price: 80, category: 'Noodles' }
  ],
  'Chinese Café': [
    { name: 'Veg Hakka Noodles', price: 90, category: 'Noodles' },
    { name: 'Chilli Garlic Noodles', price: 100, category: 'Noodles' },
    { name: 'Veg Fried Rice', price: 90, category: 'Rice' },
    { name: 'Schezwan Fried Rice', price: 100, category: 'Rice' },
    { name: 'Veg Manchurian (Dry/Gravy)', price: 110, category: 'Main Course' },
    { name: 'Chilli Paneer (Dry/Gravy)', price: 130, category: 'Main Course' },
    { name: 'Crispy Veg Spring Rolls (2 pcs)', price: 80, category: 'Appetizers' },
    { name: 'Honey Chilli Potato', price: 100, category: 'Appetizers' }
  ],
  'Dimsum': [
    { name: 'Steamed Veg Momos (6 pcs)', price: 60, category: 'Steamed Momos' },
    { name: 'Steamed Paneer Momos (6 pcs)', price: 80, category: 'Steamed Momos' },
    { name: 'Crispy Fried Veg Momos (6 pcs)', price: 70, category: 'Fried Momos' },
    { name: 'Crispy Fried Paneer Momos (6 pcs)', price: 90, category: 'Fried Momos' },
    { name: 'Kurkure Paneer Momos (6 pcs)', price: 110, category: 'Special Momos' },
    { name: 'Tandoori Afghani Gravy Momos', price: 120, category: 'Special Momos' },
    { name: 'Chilli Garlic Pan-Fried Momos', price: 110, category: 'Special Momos' }
  ]
};

// High-quality imagery for each shop
const SHOP_IMAGES = {
  'NesCafe': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600',
  'Kitchen Ette': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600',
  'Protein House': 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600',
  'Nand Juice': 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600',
  'Chai Sutta Bar': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600',
  'Belgian Waffle': 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=80&w=600',
  'Oven Express': 'https://images.unsplash.com/photo-1579697096985-41fe1430e58f?auto=format&fit=crop&q=80&w=600',
  'Hangouts': 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=600',
  'Kathi Roll': 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&q=80&w=600',
  'Soya Chaap Amritsari Kulcha': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=600',
  'Basant Ice Cream': 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=80&w=600',
  'South City Cafe': 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600',
  'South City Café': 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600',
  'Lamba Juice Bar': 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&q=80&w=600',
  'Chaat Current': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&q=80&w=600',
  'Kannu ki Chai': 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&q=80&w=600',
  'Yippee Café': 'https://images.unsplash.com/photo-1612929633738-8fe01f7c81d6?auto=format&fit=crop&q=80&w=600',
  'Chinese Café': 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=80&w=600',
  'Dimsum': 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&q=80&w=600'
};

const SHOP_DESCRIPTIONS = {
  'NesCafe': 'Artisanal hot & cold coffees, signature sandwiches, fresh pastas, loaded fries, and krushers.',
  'Kitchen Ette': 'Authentic homestyle North Indian thalis, stuffed tawa paranthas, and rich gravies.',
  'Protein House': 'High-protein fitness meals, wholesome tofu subs, hearty salads, and clean shakes.',
  'Nand Juice': '100% fresh cold-pressed seasonal juices, fruit platters, and thick milkshakes.',
  'Chai Sutta Bar': 'Famous aromatic kulhad chai varieties, toasted bun maska, and peri-peri snacks.',
  'Belgian Waffle': 'Warm golden Belgian waffles, rich waffle crisps, and decadent chocolate sundaes.',
  'Oven Express': 'Stone-baked artisan pizzas, stuffed cheesy garlic breadsticks, and pasta bowls.',
  'Hangouts': 'Juicy gourmet burgers, loaded salsa nachos, potato wedges, and chilled mocktails.',
  'Kathi Roll': 'Authentic street-style flaky kathi rolls loaded with marinated paneer and fresh herbs.',
  'Soya Chaap Amritsari Kulcha': 'Tandoori malai chaap, Amritsari chur chur kulchas, and rich gravies.',
  'Basant Ice Cream': 'Legendary Punjab ice creams, thick sundaes, royal kulfis, and rabri falooda.',
  'South City Cafe': 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and filter coffee.',
  'South City Café': 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and filter coffee.',
  'Lamba Juice Bar': 'Refreshing citrus juices, pomegranate juice, and wholesome fruit milkshakes.',
  'Chaat Current': 'Crispy tangy Delhi-style golgappe, dahi bhalla, sev puri, and hot aloo tikkis.',
  'Kannu ki Chai': 'Signature adrak & gud cutting tea, hot Mumbai vada pavs, and steaming upma.',
  'Yippee Café': 'Campus favorite spicy, buttery, and cheesy loaded Yippee noodle bowls.',
  'Chinese Café': 'Wok-tossed hakka noodles, schezwan fried rice, crispy spring rolls, and manchurian.',
  'Dimsum': 'Steamed & fried momos, kurkure paneer dim sums, and spicy chilli garlic momos.'
};

const { assertSafeSeedEnvironment } = require('./src/seed/seedGuard');

const run = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error('MONGO_URI is missing in .env');
      process.exit(1);
    }
    assertSafeSeedEnvironment({ mongoUri });
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB Atlas');

    // 1. Ensure College: Lovely Professional University
    let college = await College.findOne({ name: 'Lovely Professional University' });
    if (!college) {
      college = await College.create({
        name: 'Lovely Professional University',
        location: 'Phagwara, Punjab',
      });
      console.log('Created College: Lovely Professional University');
    } else {
      console.log('Found College: Lovely Professional University (' + college._id + ')');
    }

    // 2. Safely reassign any users linked to Demo University to LPU (NO USERS DELETED!)
    const demoColleges = await College.find({ name: { $ne: 'Lovely Professional University' } });
    const demoCollegeIds = demoColleges.map(c => c._id);
    if (demoCollegeIds.length > 0) {
      const updateResult = await User.updateMany(
        { collegeId: { $in: demoCollegeIds } },
        { $set: { collegeId: college._id, college: college.name } }
      );
      console.log(`Reassigned ${updateResult.modifiedCount} users to Lovely Professional University.`);
    }
    await User.updateMany(
      { collegeId: null },
      { $set: { collegeId: college._id, college: college.name } }
    );

    // 3. Remove demo food courts, demo shops, and demo menus
    // Demo food courts: any attached to demo colleges OR with demo names
    const demoFoodCourts = await FoodCourt.find({
      $or: [
        { collegeId: { $in: demoCollegeIds } },
        { name: { $in: ['Main Campus Dining', 'Hostel Zone B', 'Engineering Quad', 'Bio-Sciences Concourse'] } }
      ]
    });
    const demoFcIds = demoFoodCourts.map(f => f._id);
    console.log(`Found ${demoFcIds.length} demo food courts to remove.`);

    if (demoFcIds.length > 0) {
      // Find demo shops in those food courts
      const demoShops = await Shop.find({ foodCourtId: { $in: demoFcIds } });
      const demoShopIds = demoShops.map(s => s._id);
      console.log(`Found ${demoShopIds.length} demo shops to remove.`);

      // Delete demo menu items belonging to demo shops
      const delItems = await MenuItem.deleteMany({ shopId: { $in: demoShopIds } });
      console.log(`Deleted ${delItems.deletedCount} demo menu items.`);

      // Delete demo shops
      await Shop.deleteMany({ _id: { $in: demoShopIds } });
      console.log('Deleted demo shops.');

      // Delete demo food courts
      await FoodCourt.deleteMany({ _id: { $in: demoFcIds } });
      console.log('Deleted demo food courts.');
    }

    // Also delete any remaining shops belonging to demo college IDs
    if (demoCollegeIds.length > 0) {
      const remainingDemoShops = await Shop.find({ collegeId: { $in: demoCollegeIds } });
      if (remainingDemoShops.length > 0) {
        const remIds = remainingDemoShops.map(s => s._id);
        await MenuItem.deleteMany({ shopId: { $in: remIds } });
        await Shop.deleteMany({ _id: { $in: remIds } });
      }
      // Remove demo colleges
      await College.deleteMany({ _id: { $in: demoCollegeIds } });
      console.log('Removed demo college documents.');
    }

    // 4. Load the user's seedFoodCourts.js data
    const seedFileContent = fs.readFileSync(path.resolve(__dirname, 'seedFoodCourts.js'), 'utf8');
    const campusShopsData = eval(seedFileContent.match(/const campusCafeShops = (\[[\s\S]*?\]);\s*const apartmentCafeShops/)[1]);
    const aptShopsData = eval(seedFileContent.match(/const apartmentCafeShops = (\[[\s\S]*?\]);\s*const foodCourts/)[1]);

    // Build master menu dictionary for reuse (e.g. Kitchen Ette, Protein House, NesCafe, Nand Juice)
    const masterMenus = {};
    campusShopsData.forEach(s => {
      if (s.menu && s.menu.length > 0) masterMenus[s.name] = s.menu;
    });
    aptShopsData.forEach(s => {
      if (s.menu && s.menu.length > 0) masterMenus[s.name] = s.menu;
    });

    // 5. Ensure the 2 authentic Food Courts under Lovely Professional University
    const fcNames = ['Campus Café', 'Apartment Food Courts'];
    const foodCourts = {};

    for (const fcName of fcNames) {
      let fc = await FoodCourt.findOne({ name: fcName, collegeId: college._id });
      if (!fc) {
        fc = await FoodCourt.create({
          name: fcName,
          collegeId: college._id,
          status: 'OPEN'
        });
        console.log(`Created Food Court: ${fcName}`);
      } else {
        console.log(`Found Food Court: ${fcName} (${fc._id})`);
      }
      foodCourts[fcName] = fc;
    }

    // Find default vendor user to assign if needed
    let defaultVendor = await User.findOne({ role: 'VENDOR' });
    if (!defaultVendor) {
      defaultVendor = await User.create({
        name: 'Campus Vendor',
        email: 'vendor@lpu.in',
        password: 'Vendor@123',
        role: 'VENDOR',
        collegeId: college._id
      });
    }

    // Helper to process food court shops
    const processFoodCourtShops = async (foodCourtName, shopsList) => {
      const foodCourt = foodCourts[foodCourtName];
      console.log(`\n=== Processing ${shopsList.length} shops for ${foodCourtName} ===`);

      for (const sData of shopsList) {
        const shopName = sData.name.trim();

        // Check if shop already exists in this food court
        let shop = await Shop.findOne({ name: shopName, foodCourtId: foodCourt._id });
        const img = SHOP_IMAGES[shopName] || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=600';
        const desc = SHOP_DESCRIPTIONS[shopName] || `Delicious fresh food from ${shopName}.`;

        if (!shop) {
          shop = await Shop.create({
            name: shopName,
            description: desc,
            image: img,
            collegeId: college._id,
            foodCourtId: foodCourt._id,
            vendorId: defaultVendor._id,
            isOpen: true,
            estimatedPreparationTime: Math.floor(Math.random() * 8) + 8
          });
          console.log(`  + Created shop: ${shopName} in ${foodCourtName}`);
        } else {
          shop.image = img;
          shop.description = desc;
          shop.isOpen = true;
          await shop.save();
          console.log(`  * Updated shop: ${shopName} in ${foodCourtName}`);
        }

        // Determine menu items: provided in shop list, OR reused from master, OR additional signature menu
        let items = sData.menu;
        if (!items || items.length === 0) {
          if (masterMenus[shopName] && masterMenus[shopName].length > 0) {
            items = masterMenus[shopName];
          } else if (ADDITIONAL_MENUS[shopName]) {
            items = ADDITIONAL_MENUS[shopName];
          } else {
            items = [];
          }
        }

        if (items && items.length > 0) {
          // Check how many items currently exist
          const existingCount = await MenuItem.countDocuments({ shopId: shop._id });
          if (existingCount < items.length) {
            // Delete old partial items if any to avoid duplicates
            await MenuItem.deleteMany({ shopId: shop._id });
            const docsToInsert = items.map(item => ({
              shopId: shop._id,
              name: item.name,
              price: item.price,
              category: item.category || 'Specialties',
              description: item.description || `${item.name} prepared fresh to order.`,
              isAvailable: true
            }));
            await MenuItem.insertMany(docsToInsert);
            console.log(`    -> Loaded ${docsToInsert.length} menu items for ${shopName}`);
          } else {
            console.log(`    -> Already has ${existingCount} menu items for ${shopName}`);
          }
        }
      }
    };

    await processFoodCourtShops('Campus Café', campusShopsData);
    await processFoodCourtShops('Apartment Food Courts', aptShopsData);

    // 6. Link vendor accounts to shops
    const nescafeShop = await Shop.findOne({ name: 'NesCafe', foodCourtId: foodCourts['Campus Café']._id });
    if (nescafeShop) {
      await User.updateMany(
        { email: { $in: ['vendor@demo.com', 'vendor@example.com', 'nescafe.campus@demo.com'] } },
        { $set: { outletId: nescafeShop._id } }
      );
    }

    console.log('\n========================================');
    console.log('SUCCESS! Real Food Outlets and Menus Loaded.');
    const finalShops = await Shop.find({ collegeId: college._id });
    const finalItems = await MenuItem.countDocuments();
    const finalFCs = await FoodCourt.find({ collegeId: college._id });
    console.log(`Food Courts: ${finalFCs.map(f => f.name).join(', ')}`);
    console.log(`Total Outlets: ${finalShops.length}`);
    console.log(`Total Menu Items: ${finalItems}`);
    console.log('========================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Fatal error in load_real_food_outlets:', error);
    process.exit(1);
  }
};

run();

