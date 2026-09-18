require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const College = require('../models/College');
const Shop = require('../models/Shop');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('MONGO_URI is required to seed data.');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected for Seeding');
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const importData = async () => {
  try {
    await connectDB();

    // Clear existing data (preserve Users)
    await Order.deleteMany();
    await MenuItem.deleteMany();
    await Shop.deleteMany();
    // Do not delete Colleges or Users to preserve existing data!
    
    // 1. Get or Create College
    let college = await College.findOne({ name: 'Demo University' });
    if (!college) {
      college = await College.create({
        name: 'Demo University',
        location: 'New Delhi, India',
      });
    }

    // 2. Ensure Admin and Student exist (only create if missing)
    const adminExists = await User.findOne({ email: 'admin@demo.com' });
    if (!adminExists) {
      await User.create({ name: 'Admin User', email: 'admin@demo.com', password: 'Admin@123', role: 'ADMIN' });
    }
    
    const studentExists = await User.findOne({ email: 'student@demo.com' });
    if (!studentExists) {
      await User.create({
        role: 'STUDENT',
        name: 'Demo Student',
        age: 21,
        registrationNumber: 'STU2026001',
        college: 'Lovely Professional University',
        collegeId: college._id,
        gender: 'Male',
        email: 'student@demo.com',
        password: 'Student@123',
        department: 'Computer Science and Engineering',
      });
    }

    // 3. Create 2 isolated Food Courts
    const FoodCourt = require('../models/FoodCourt');
    await FoodCourt.deleteMany();

    const campusCafe = await FoodCourt.create({ name: 'Campus Café', collegeId: college._id });
    const apartmentFC = await FoodCourt.create({ name: 'Apartment Food Court', collegeId: college._id });

    // 4. Define original 15 shops with strict Food Court relationships
    const shopsData = [
      // CAMPUS CAFE OUTLETS
      { key: 'oven', name: 'Oven Express', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1579697096985-41fe1430e58f?auto=format&fit=crop&q=80&w=600' },
      { key: 'chai', name: 'Chai Sutta Bar', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600' },
      { key: 'protein.campus', name: 'Protein House', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600' },
      { key: 'belgian', name: 'Belgian Waffle', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=80&w=600' },
      { key: 'nand.campus', name: 'Nand Juice', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600' },
      { key: 'nescafe.campus', name: 'NesCafe', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600' },
      { key: 'tripti', name: 'Tripti', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&q=80&w=600' },
      { key: 'kitchenette.campus', name: 'Kitchen Ette', foodCourtId: campusCafe._id, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600' },
      
      // APARTMENT FOOD COURT OUTLETS
      { key: 'kitchenette.apartment', name: 'Kitchen Ette', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600' },
      { key: 'nand.apartment', name: 'Nand Juice', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600' },
      { key: 'nescafe.apartment', name: 'NesCafe', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600' },
      { key: 'protein.apartment', name: 'Protein House', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600' },
      { key: 'south', name: 'South City Cafe', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600' },
      { key: 'yippee', name: 'Yippee', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1612929633738-8fe01f7c81d6?auto=format&fit=crop&q=80&w=600' },
      { key: 'kannu', name: 'Kannu Ki Chai', foodCourtId: apartmentFC._id, image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600' }
    ];

    // 5. Create 15 isolated Vendors (one for each shop). First one gets the original vendor@demo.com credential.
    // Ensure existing demo user isn't duplicated by checking if it exists first, or just drop them all
    // Wait, the user explicitly asked NOT to wipe existing users. So we must ONLY create missing vendors.
    
    const vendorEmails = shopsData.map((shop, index) => index === 0 ? 'vendor@demo.com' : `${shop.key}@demo.com`);
    
    // Find existing vendors
    const existingVendors = await User.find({ email: { $in: vendorEmails } });
    const existingEmails = existingVendors.map(v => v.email);
    
    const newVendorsData = shopsData
      .map((shop, index) => ({
        name: `${shop.name} Vendor`,
        email: vendorEmails[index],
        password: 'Vendor@123',
        role: 'VENDOR',
        collegeId: college._id
      }))
      .filter(v => !existingEmails.includes(v.email));
      
    await User.create(newVendorsData);
    
    const allVendors = await User.find({ email: { $in: vendorEmails } });
    // Sort vendors to match the order of shops
    const vendors = vendorEmails.map(email => allVendors.find(v => v.email === email));

    // 6. Create 15 isolated Shops mapping strictly to 1 vendor each
    // Drop existing shops to avoid conflicts with foodCourt string vs ObjectId
    await Shop.deleteMany({});
    
    const createdShops = await Shop.create(shopsData.map((shop, index) => ({
      name: shop.name,
      foodCourtId: shop.foodCourtId,
      image: shop.image,
      description: `Delicious items from ${shop.name}.`,
      estimatedPreparationTime: Math.floor(Math.random() * 10) + 5,
      collegeId: college._id,
      vendorId: vendors[index]._id,
      isOpen: true
    })));

    // 7. Update Vendor Users with their outletId
    for (let i = 0; i < vendors.length; i++) {
      await User.findByIdAndUpdate(vendors[i]._id, { outletId: createdShops[i]._id });
    }

    // 8. Create Menu Items strictly isolated per shop
    await MenuItem.deleteMany({});
    const menuItems = [];

    // Add generic demo items for all shops
    createdShops.forEach(shop => {
      const isJuice = shop.name.includes('Juice');
      const isCoffee = shop.name.includes('Chai') || shop.name.includes('NesCafe');
      const isProtein = shop.name.includes('Protein');

      if (isJuice) {
        menuItems.push({ shopId: shop._id, name: 'Fresh Orange Juice', description: 'Freshly squeezed orange juice.', price: 70, category: 'Fresh Juices' });
        menuItems.push({ shopId: shop._id, name: 'Watermelon Juice', description: 'Fresh chilled watermelon juice.', price: 60, category: 'Fresh Juices' });
        menuItems.push({ shopId: shop._id, name: 'Mango Shake', description: 'Creamy mango shake.', price: 90, category: 'Shakes' });
      } else if (isCoffee) {
        menuItems.push({ shopId: shop._id, name: 'Masala Tea', description: 'Indian spiced tea.', price: 30, category: 'Beverages' });
        menuItems.push({ shopId: shop._id, name: 'Cold Coffee', description: 'Chilled creamy coffee.', price: 80, category: 'Beverages' });
        menuItems.push({ shopId: shop._id, name: 'Hot Coffee', description: 'Freshly brewed hot coffee.', price: 50, category: 'Beverages' });
      } else if (isProtein) {
        menuItems.push({ shopId: shop._id, name: 'Grilled Chicken Salad', description: 'Healthy salad with grilled chicken.', price: 150, category: 'Healthy' });
        menuItems.push({ shopId: shop._id, name: 'Protein Shake', description: 'High protein shake.', price: 120, category: 'Shakes' });
        menuItems.push({ shopId: shop._id, name: 'Boiled Eggs', description: '3 boiled eggs.', price: 40, category: 'Snacks' });
      } else {
        menuItems.push({ shopId: shop._id, name: 'Veg Grilled Sandwich', description: 'Grilled sandwich with vegetables.', price: 70, category: 'Quick Bites' });
        menuItems.push({ shopId: shop._id, name: 'Masala Maggi', description: 'Classic instant noodles.', price: 60, category: 'Quick Bites' });
        menuItems.push({ shopId: shop._id, name: 'French Fries', description: 'Crispy golden fries.', price: 70, category: 'Snacks' });
      }
    });

    await MenuItem.insertMany(menuItems.map(item => ({ ...item, isAvailable: true })));

    console.log('Premium Multi-Vendor Demo Data Imported successfully!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

importData();
