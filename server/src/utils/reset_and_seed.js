require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const College = require('../models/College');
const Shop = require('../models/Shop');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const FoodCourt = require('../models/FoodCourt');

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

const generateOrderNumber = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const importData = async () => {
  try {
    await connectDB();

    console.log('Cleaning up database...');
    await Order.deleteMany();
    await MenuItem.deleteMany();
    await Shop.deleteMany();
    await FoodCourt.deleteMany();
    await User.deleteMany({ role: 'VENDOR' });

    // Ensure College
    let college = await College.findOne({ name: 'Demo University' });
    if (!college) {
      college = await College.create({
        name: 'Demo University',
        location: 'New Delhi, India',
      });
    }

    // Ensure Student
    let student = await User.findOne({ email: 'student@demo.com' });
    if (!student) {
      student = await User.create({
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

    console.log('Creating Food Courts...');
    const campusCafe = await FoodCourt.create({ name: 'Campus Café', collegeId: college._id });
    const apartmentFC = await FoodCourt.create({ name: 'Apartment Food Court', collegeId: college._id });

    const shopsData = [
      // CAMPUS CAFE OUTLETS
      { key: 'oven', name: 'Oven Express', foodCourtId: campusCafe._id, email: 'vendor@demo.com', image: 'https://images.unsplash.com/photo-1579697096985-41fe1430e58f?auto=format&fit=crop&q=80&w=600' },
      { key: 'chai', name: 'Chai Sutta Bar', foodCourtId: campusCafe._id, email: 'chai@demo.com', image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600' },
      { key: 'protein.campus', name: 'Protein House', foodCourtId: campusCafe._id, email: 'protein.campus@demo.com', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600' },
      { key: 'belgian', name: 'Belgian Waffle', foodCourtId: campusCafe._id, email: 'belgian@demo.com', image: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=80&w=600' },
      { key: 'nand.campus', name: 'Nand Juice', foodCourtId: campusCafe._id, email: 'nand.campus@demo.com', image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600' },
      { key: 'nescafe.campus', name: 'NesCafe', foodCourtId: campusCafe._id, email: 'nescafe.campus@demo.com', image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600' },
      { key: 'tripti', name: 'Tripti', foodCourtId: campusCafe._id, email: 'tripti@demo.com', image: 'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&q=80&w=600' },
      { key: 'kitchenette.campus', name: 'Kitchen Ette', foodCourtId: campusCafe._id, email: 'kitchenette.campus@demo.com', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600' },
      
      // APARTMENT FOOD COURT OUTLETS
      { key: 'kitchenette.apartment', name: 'Kitchen Ette', foodCourtId: apartmentFC._id, email: 'kitchenette.apartment@demo.com', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600' },
      { key: 'nand.apartment', name: 'Nand Juice', foodCourtId: apartmentFC._id, email: 'nand.apartment@demo.com', image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600' },
      { key: 'nescafe.apartment', name: 'NesCafe', foodCourtId: apartmentFC._id, email: 'nescafe.apartment@demo.com', image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600' },
      { key: 'protein.apartment', name: 'Protein House', foodCourtId: apartmentFC._id, email: 'protein.apartment@demo.com', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600' },
      { key: 'south', name: 'South City Cafe', foodCourtId: apartmentFC._id, email: 'south@demo.com', image: 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600' },
      { key: 'yippee', name: 'Yippee', foodCourtId: apartmentFC._id, email: 'yippee@demo.com', image: 'https://images.unsplash.com/photo-1612929633738-8fe01f7c81d6?auto=format&fit=crop&q=80&w=600' },
      { key: 'kannu', name: 'Kannu Ki Chai', foodCourtId: apartmentFC._id, email: 'kannu@demo.com', image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600' }
    ];

    console.log('Creating Vendors and Shops...');
    const createdShops = [];
    const menuItemsToInsert = [];
    const ordersToInsert = [];

    for (const shop of shopsData) {
      // Create Vendor
      const vendor = await User.create({
        name: `${shop.name} Vendor`,
        email: shop.email,
        password: 'Vendor@123',
        role: 'VENDOR',
        collegeId: college._id
      });

      // Create Shop
      const createdShop = await Shop.create({
        name: shop.name,
        foodCourtId: shop.foodCourtId,
        image: shop.image,
        description: `Delicious items from ${shop.name}.`,
        estimatedPreparationTime: Math.floor(Math.random() * 10) + 5,
        collegeId: college._id,
        vendorId: vendor._id,
        isOpen: true
      });
      createdShops.push(createdShop);

      // Link Vendor to Shop
      vendor.outletId = createdShop._id;
      await vendor.save();

      // Create Menu Items
      const isJuice = shop.name.includes('Juice');
      const isCoffee = shop.name.includes('Chai') || shop.name.includes('NesCafe');
      const isProtein = shop.name.includes('Protein');
      let shopItems = [];

      if (isJuice) {
        shopItems.push({ name: 'Fresh Orange Juice', price: 70 });
        shopItems.push({ name: 'Mango Shake', price: 90 });
      } else if (isCoffee) {
        shopItems.push({ name: 'Masala Tea', price: 30 });
        shopItems.push({ name: 'Cold Coffee', price: 80 });
      } else if (isProtein) {
        shopItems.push({ name: 'Grilled Chicken Salad', price: 150 });
        shopItems.push({ name: 'Protein Shake', price: 120 });
      } else {
        shopItems.push({ name: 'Veg Grilled Sandwich', price: 70 });
        shopItems.push({ name: 'Masala Maggi', price: 60 });
      }

      for (const item of shopItems) {
        const createdItem = await MenuItem.create({
          shopId: createdShop._id,
          name: item.name,
          description: 'Delicious ' + item.name,
          price: item.price,
          category: 'Snacks',
          isAvailable: true
        });
        item._id = createdItem._id;
      }

      // Create 3 Orders for this shop
      const statuses = ['PENDING', 'ACCEPTED', 'READY'];
      for (let i = 0; i < 3; i++) {
        const orderItems = shopItems.map(si => ({
          menuItemId: si._id,
          name: si.name,
          price: si.price,
          quantity: Math.floor(Math.random() * 2) + 1,
          subtotal: si.price * (Math.floor(Math.random() * 2) + 1)
        }));
        
        // Recalculate correctly using actual item subtotal
        orderItems.forEach(oi => {
            oi.subtotal = oi.price * oi.quantity;
        });
        
        let subtotal = orderItems.reduce((acc, curr) => acc + curr.subtotal, 0);
        
        ordersToInsert.push({
          orderNumber: generateOrderNumber(),
          studentId: student._id,
          shopId: createdShop._id,
          foodCourtId: shop.foodCourtId,
          collegeId: college._id,
          items: orderItems,
          orderType: 'TAKEAWAY',
          paymentMethod: 'UPI',
          paymentStatus: 'PAID',
          status: statuses[i],
          subtotal: subtotal,
          total: subtotal
        });
      }
    }

    await Order.insertMany(ordersToInsert);

    console.log('Database successfully reset and seeded!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

importData();
