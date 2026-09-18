const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: require('path').resolve(__dirname, '../.env') });

const Shop = require('./src/models/Shop');
const MenuItem = require('./src/models/MenuItem');
const College = require('./src/models/College');
const FoodCourt = require('./src/models/FoodCourt');

const fixData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');

    const demoUni = await College.findOne({ name: 'Demo University' });
    const lovelyUni = await College.findOne({ name: 'Lovely Professional University' });

    if (!demoUni || !lovelyUni) {
      console.log('Colleges not found');
      return;
    }

    const newShops = await Shop.find({ collegeId: lovelyUni._id });
    
    for (const newShop of newShops) {
      // Find matching old shop by name in Demo Uni
      const oldShop = await Shop.findOne({ name: newShop.name, collegeId: demoUni._id });
      
      if (oldShop) {
        console.log(`Merging ${newShop.name} into old shop...`);
        // Update all menu items from newShop to point to oldShop
        await MenuItem.updateMany({ shopId: newShop._id }, { shopId: oldShop._id });
        
        // Delete new shop
        await Shop.deleteOne({ _id: newShop._id });
      } else {
        console.log(`Moving ${newShop.name} to Demo University...`);
        
        // We need to move its FoodCourt as well if it belongs to a new food court
        const newFoodCourt = await FoodCourt.findById(newShop.foodCourtId);
        
        // Find existing food court in demo uni with same name
        let oldFoodCourt = await FoodCourt.findOne({ name: newFoodCourt.name, collegeId: demoUni._id });
        if (!oldFoodCourt) {
            oldFoodCourt = await FoodCourt.create({ name: newFoodCourt.name, collegeId: demoUni._id });
        }
        
        newShop.collegeId = demoUni._id;
        newShop.foodCourtId = oldFoodCourt._id;
        await newShop.save();
      }
    }

    console.log('Fix completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Failed:', error);
    process.exit(1);
  }
};

fixData();
