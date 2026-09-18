const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: '../.env' });

const Shop = require('./src/models/Shop');
const FoodCourt = require('./src/models/FoodCourt');
const User = require('./src/models/User');
const Order = require('./src/models/Order');

async function diagnostics() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const foodCourts = await FoodCourt.countDocuments();
  const shops = await Shop.countDocuments();
  const vendors = await User.countDocuments({ role: 'VENDOR' });
  const orders = await Order.countDocuments();
  
  console.log(`Food courts: ${foodCourts}`);
  console.log(`Shops (Outlets): ${shops}`);
  console.log(`Vendors: ${vendors}`);
  console.log(`Orders: ${orders}`);
  
  const shopsList = await Shop.find().populate('foodCourtId');
  console.log('\n--- Shops ---');
  shopsList.forEach(s => {
    console.log(`Shop: ${s.name} | ID: ${s._id} | FC: ${s.foodCourtId ? s.foodCourtId.name : 'NULL'}`);
  });
  
  const vendorsList = await User.find({ role: 'VENDOR' }).populate('outletId');
  console.log('\n--- Vendors ---');
  vendorsList.forEach(v => {
    console.log(`Vendor: ${v.email} | OutletId: ${v.outletId ? v.outletId.name : 'NULL'} (${v.outletId ? v.outletId._id : 'NULL'})`);
  });
  
  const ordersList = await Order.aggregate([
    { $group: { _id: "$shopId", count: { $sum: 1 } } }
  ]);
  console.log('\n--- Orders per Shop ---');
  ordersList.forEach(o => {
    console.log(`Shop ID: ${o._id} | Orders: ${o.count}`);
  });
  
  process.exit();
}

diagnostics();
