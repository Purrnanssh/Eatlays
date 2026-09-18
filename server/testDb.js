const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');
const Shop = require('./src/models/Shop');

dotenv.config({ path: '../.env' });

async function checkVendors() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const vendors = await User.find({ role: 'VENDOR' }).populate('outletId');
  
  console.log(`Found ${vendors.length} vendors`);
  vendors.forEach(v => {
    console.log(`Email: ${v.email}, Shop Name: ${v.outletId ? v.outletId.name : 'NULL'} (Shop ID: ${v.outletId ? v.outletId._id : 'NULL'})`);
  });
  
  process.exit();
}

checkVendors();
