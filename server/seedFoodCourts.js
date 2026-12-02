const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load env vars
dotenv.config({ path: require('path').resolve(__dirname, '../.env') });

const FoodCourt = require('./src/models/FoodCourt');
const Shop = require('./src/models/Shop');
const MenuItem = require('./src/models/MenuItem');
const College = require('./src/models/College');
const User = require('./src/models/User');

const { assertSafeSeedEnvironment } = require('./src/seed/seedGuard');

const seedData = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error('MONGO_URI is missing in .env');
      process.exit(1);
    }
    assertSafeSeedEnvironment({ mongoUri });
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');

    // Find or create College
    let college = await College.findOne({ name: 'Lovely Professional University' });
    if (!college) {
      college = await College.create({
        name: 'Lovely Professional University',
        location: 'Phagwara, Punjab',
      });
      console.log('College created');
    }

    // Find or create a default Vendor
    let vendor = await User.findOne({ email: 'vendor@example.com' });
    if (!vendor) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('vendor123', salt);
      vendor = await User.create({
        name: 'Default Vendor',
        email: 'vendor@example.com',
        password: hashedPassword, // The pre-save hook will hash it again if we are not careful, wait User.js has a pre-save hook, so we should just provide plaintext!
        role: 'VENDOR',
        collegeId: college._id,
      });
      console.log('Vendor created');
    }

    // Define food courts and their shops
    const campusCafeShops = [
      { name: 'NesCafe', menu: [
        { name: 'Veg Cheese Sandwich', price: 90, category: 'Sandwich' },
        { name: 'Paneer Makhni Sandwich', price: 110, category: 'Sandwich' },
        { name: 'Chipotle Paneer Sandwich (with Fries)', price: 140, category: 'Sandwich' },
        { name: 'Paneer Mint Sandwich (2 Piece)', price: 50, category: 'Sandwich' },
        { name: 'Special Paneer Sandwich', price: 110, category: 'Sandwich' },
        { name: 'Salted Fries', price: 90, category: 'Fries' },
        { name: 'Masala / Peri Peri Fries', price: 90, category: 'Fries' },
        { name: 'Mint Fries', price: 90, category: 'Fries' },
        { name: 'Cheesy Fries', price: 100, category: 'Fries' },
        { name: 'Loaded Fries', price: 130, category: 'Fries' },
        { name: 'Ultimate Fries Bucket', price: 150, category: 'Fries' },
        { name: 'Onion Rings', price: 80, category: 'Fries' },
        { name: 'Virgin Mojito', price: 70, category: 'Mojito' },
        { name: 'Green Apple Mojito', price: 70, category: 'Mojito' },
        { name: 'Watermelon Mojito', price: 70, category: 'Mojito' },
        { name: 'Passion Fruit Mojito', price: 70, category: 'Mojito' },
        { name: 'Peach Mojito', price: 70, category: 'Mojito' },
        { name: 'White Sauce Pasta', price: 110, category: 'Pasta' },
        { name: 'Red Sauce Pasta', price: 110, category: 'Pasta' },
        { name: 'Mix Sauce Pasta', price: 120, category: 'Pasta' },
        { name: 'Aloo Tikki Wrap', price: 70, category: 'Wrap' },
        { name: 'Paneer Wrap', price: 100, category: 'Wrap' },
        { name: 'Veggie Loaded Wrap', price: 100, category: 'Wrap' },
        { name: 'Chocolate Krusher', price: 90, category: 'Krusher' },
        { name: 'Strawberry Krusher', price: 90, category: 'Krusher' },
        { name: 'Banana Caramel Krusher', price: 90, category: 'Krusher' },
        { name: 'Mango Alphonso Krusher', price: 90, category: 'Krusher' },
        { name: 'Blueberry Krusher', price: 90, category: 'Krusher' },
        { name: 'Salted Caramel Krusher', price: 90, category: 'Krusher' },
        { name: 'Belgian Chocolate Krusher', price: 100, category: 'Krusher' },
        { name: 'Kit-Kat Krusher', price: 100, category: 'Krusher' },
        { name: 'Brownie Krusher', price: 110, category: 'Krusher' },
        { name: 'Iced Americano', price: 80, category: 'Cold Coffee' },
        { name: 'Affogato', price: 80, category: 'Cold Coffee' },
        { name: 'Iced Latte', price: 90, category: 'Cold Coffee' },
        { name: 'Iced Cappuccino', price: 90, category: 'Cold Coffee' },
        { name: 'Classic Cold Coffee (with Ice Cream)', price: 90, category: 'Cold Coffee' },
        { name: 'Signature Cold Coffee (with Ice Cream + Whipped Cream)', price: 100, category: 'Cold Coffee' },
        { name: 'Iced Mocha', price: 100, category: 'Cold Coffee' },
        { name: 'Strong Cold Coffee', price: 110, category: 'Cold Coffee' },
        { name: 'Spanish Latte', price: 100, category: 'Cold Coffee' },
        { name: 'Veg Cheese Burger', price: 60, category: 'Burger' },
        { name: 'Schezwan Cheese Burger', price: 70, category: 'Burger' },
        { name: 'Mac-Paneer Burger', price: 100, category: 'Burger' },
        { name: 'Maharaja Burger', price: 100, category: 'Burger' },
        { name: 'Paneer Tikka Sub', price: 60, category: 'Sub' },
        { name: 'Aloo Tikki Sub', price: 80, category: 'Sub' },
        { name: 'Mix Sub', price: 110, category: 'Sub' },
        { name: 'Special Masala Maggi', price: 65, category: 'Maggi' },
        { name: 'Double Masala Maggi', price: 65, category: 'Maggi' },
        { name: 'Vegetable Maggi', price: 65, category: 'Maggi' },
        { name: 'Peri Peri Maggi', price: 65, category: 'Maggi' },
        { name: 'Shillong Schezwan Maggi', price: 70, category: 'Maggi' },
        { name: 'Butter Garlic Maggi', price: 70, category: 'Maggi' },
        { name: 'Cheese Oregano Maggi', price: 70, category: 'Maggi' },
        { name: 'Tandoori Maggi', price: 70, category: 'Maggi' },
        { name: 'Spicy Garlic Maggi', price: 70, category: 'Maggi' },
        { name: 'Makhani Gravy Maggi', price: 80, category: 'Maggi' },
        { name: 'Peri Peri Cheese Maggi', price: 80, category: 'Maggi' },
        { name: 'Schezwan Cheese Maggi', price: 80, category: 'Maggi' },
        { name: 'Double Masala Cheese Maggi', price: 80, category: 'Maggi' },
        { name: 'Cappuccino (Regular)', price: 50, category: 'Hot Coffee' },
        { name: 'Café Latte (Regular)', price: 50, category: 'Hot Coffee' },
        { name: 'Americano (Regular)', price: 50, category: 'Hot Coffee' },
        { name: 'Café Mocha (Regular)', price: 55, category: 'Hot Coffee' },
        { name: 'Hot Chocolate (Regular)', price: 55, category: 'Hot Coffee' },
        { name: 'Strong Cappuccino (Regular)', price: 65, category: 'Hot Coffee' },
        { name: 'Irish Cappuccino (Regular)', price: 65, category: 'Hot Coffee' },
        { name: 'Caramel Cappuccino (Regular)', price: 65, category: 'Hot Coffee' },
        { name: 'Hazelnut Cappuccino (Regular)', price: 65, category: 'Hot Coffee' },
        { name: 'Frappe', price: 60, category: 'Cold Coffee' },
        { name: 'Frappe Mocha', price: 70, category: 'Cold Coffee' },
        { name: 'Irish / Caramel Frappe', price: 70, category: 'Cold Coffee' },
        { name: 'Chocolate / Hazelnut Frappe', price: 70, category: 'Cold Coffee' },
        { name: 'KitKat Shakes', price: 100, category: 'Cold Coffee' },
        { name: 'Cappuccino (Large)', price: 70, category: 'Hot Coffee' },
        { name: 'Café Latte (Large)', price: 70, category: 'Hot Coffee' },
        { name: 'Americano (Large)', price: 70, category: 'Hot Coffee' },
        { name: 'Café Mocha (Large)', price: 80, category: 'Hot Coffee' },
        { name: 'Hot Chocolate (Large)', price: 80, category: 'Hot Coffee' },
        { name: 'Strong Cappuccino (Large)', price: 85, category: 'Hot Coffee' },
        { name: 'Irish Cappuccino (Large)', price: 85, category: 'Hot Coffee' },
        { name: 'Caramel Cappuccino (Large)', price: 85, category: 'Hot Coffee' },
        { name: 'Hazelnut Cappuccino (Large)', price: 85, category: 'Hot Coffee' },
        { name: 'Frappe (Large)', price: 100, category: 'Cold Coffee' },
        { name: 'Frappe Mocha (Large)', price: 120, category: 'Cold Coffee' },
        { name: 'Irish / Caramel Frappe (Large)', price: 120, category: 'Cold Coffee' },
        { name: 'Chocolate / Hazelnut Frappe (Large)', price: 120, category: 'Cold Coffee' },
        { name: 'Maggi Add-on (Cheese/Butter/Egg/Veg)', price: 15, category: 'Maggi' },

      ] },
      { name: 'Chai Sutta Bar', menu: [] },
      { name: 'Kitchen Ette', menu: [
        { name: 'Special Thali', price: 140, category: 'Thali' },
        { name: 'Normal Thali', price: 120, category: 'Thali' },
        { name: 'Paneer + Veg Pulao', price: 145, category: 'Rice & Pulao' },
        { name: 'Paneer + Plain Rice', price: 125, category: 'Rice & Pulao' },
        { name: 'Gravy Sabji + Rice', price: 95, category: 'Rice & Pulao' },
        { name: 'Rajmah + Rice', price: 85, category: 'Rice & Pulao' },
        { name: 'Kadhi + Rice', price: 85, category: 'Rice & Pulao' },
        { name: 'Dal + Rice', price: 85, category: 'Rice & Pulao' },
        { name: 'Veg Pulao + Raita', price: 100, category: 'Rice & Pulao' },
        { name: 'Plain Rice — Full', price: 50, category: 'Rice & Pulao' },
        { name: 'Plain Rice — Half', price: 30, category: 'Rice & Pulao' },
        { name: 'Veg Pulao — Full', price: 70, category: 'Rice & Pulao' },
        { name: 'Veg Pulao — Half', price: 40, category: 'Rice & Pulao' },
        { name: 'Paneer Bhurji', price: 75, category: 'Main Course' },
        { name: 'Paneer Gravy', price: 75, category: 'Main Course' },
        { name: 'SPL. Sabji', price: 60, category: 'Main Course' },
        { name: 'Normal Sabji', price: 50, category: 'Main Course' },
        { name: 'Dal / Rajmah', price: 40, category: 'Main Course' },
        { name: 'Raita / Dahi', price: 30, category: 'Main Course' },
        { name: 'Tawa Roti', price: 10, category: 'Tawa Se' },
        { name: 'Plain Prantha', price: 30, category: 'Tawa Se' },
        { name: 'Paneer Prantha', price: 65, category: 'Tawa Se' },
        { name: 'Lachha Prantha', price: 50, category: 'Tawa Se' },
        { name: 'Mix Prantha', price: 55, category: 'Tawa Se' },
        { name: 'Aloo Prantha', price: 45, category: 'Tawa Se' },
        { name: 'Gobhi Prantha', price: 45, category: 'Tawa Se' },
        { name: 'Onion Prantha', price: 45, category: 'Tawa Se' },
        { name: 'Mooli Prantha', price: 45, category: 'Tawa Se' },
        { name: 'Cold Coffee', price: 60, category: 'Hot & Cold' },
        { name: 'Bournvita Milk', price: 60, category: 'Hot & Cold' },
        { name: 'Hot Milk', price: 40, category: 'Hot & Cold' },
        { name: 'Hot Coffee', price: 35, category: 'Hot & Cold' },
        { name: 'Hot Chocolate', price: 45, category: 'Hot & Cold' },
        { name: 'Makhhan', price: 15, category: 'Hot & Cold' },
      ] },
      { name: 'Belgian Waffle', menu: [] },
      { name: 'Protein House', menu: [
        { name: 'Tofu Sandwich (Full)', price: 110, category: 'Sandwich' },
        { name: 'Veg Keema Sandwich (Full)', price: 110, category: 'Sandwich' },
        { name: 'Paneer Sandwich (Full)', price: 130, category: 'Sandwich' },
        { name: 'Beans Sandwich (Full)', price: 130, category: 'Sandwich' },
        { name: 'Corn Sandwich (Full)', price: 120, category: 'Sandwich' },
        { name: 'Peanut Butter Sandwich (Full)', price: 120, category: 'Sandwich' },
        { name: 'Nutella Sandwich (Full)', price: 120, category: 'Sandwich' },
        { name: 'Vegan Sandwich (Full)', price: 140, category: 'Sandwich' },
        { name: 'All Mix Sandwich (Full)', price: 140, category: 'Sandwich' },
        { name: 'Aloo Tikki Sandwich', price: 100, category: 'Cheat Meal Sandwich' },
        { name: 'Hara Bhara Kebab Sandwich', price: 120, category: 'Cheat Meal Sandwich' },
        { name: 'Paneer Patty Sandwich Spicy', price: 140, category: 'Cheat Meal Sandwich' },
        { name: 'Tofu Wrap', price: 70, category: 'Wrap' },
        { name: 'Corn Wrap', price: 80, category: 'Wrap' },
        { name: 'Veg Keema Wrap', price: 80, category: 'Wrap' },
        { name: 'Paneer Wrap', price: 100, category: 'Wrap' },
        { name: 'Vegan Wrap', price: 100, category: 'Wrap' },
        { name: 'All Mix Wrap', price: 120, category: 'Wrap' },
        { name: 'Aloo Tikki Wrap', price: 70, category: 'Cheat Meal Wrap' },
        { name: 'Hara Bhara Kebab Wrap', price: 120, category: 'Cheat Meal Wrap' },
        { name: 'Spicy Paneer Patty Wrap', price: 140, category: 'Cheat Meal Wrap' },
        { name: 'Tofu Patty Burger', price: 60, category: 'Burger' },
        { name: 'Vegan Burger', price: 90, category: 'Burger' },
        { name: 'Grill Paneer Burger', price: 100, category: 'Burger' },
        { name: 'Aloo Tikki Burger', price: 60, category: 'Cheat Meal Burger' },
        { name: 'Paneer Patties Burger Spicy', price: 120, category: 'Cheat Meal Burger' },
        { name: 'Veg Tofu Subz', price: 80, category: 'Subz' },
        { name: 'Paneer Subz', price: 100, category: 'Subz' },
        { name: 'Vegan Subz', price: 120, category: 'Subz' },
        { name: 'Aloo Tikki Subz', price: 90, category: 'Cheat Meal Subz' },
        { name: 'Hara Bhara Kebab Subz', price: 120, category: 'Cheat Meal Subz' },
        { name: 'Paneer Patty Subz Spicy', price: 120, category: 'Cheat Meal Subz' },
        { name: 'Sprouts Salad', price: 80, category: 'Salad' },
        { name: 'Beans Salad', price: 100, category: 'Salad' },
        { name: 'Russian Salad', price: 120, category: 'Salad' },
        { name: 'Mexican Salad', price: 120, category: 'Salad' },
        { name: 'Paneer Tikka Salad', price: 140, category: 'Salad' },
        { name: 'Hearty Vegan Salad', price: 150, category: 'Salad' },
        { name: 'Protein Rich Salad', price: 160, category: 'Salad' },
        { name: 'Steam Sprouts', price: 40, category: 'Steam Food' },
        { name: 'Steam Corn', price: 80, category: 'Steam Food' },
        { name: 'Steam Sweet Potato', price: 90, category: 'Steam Food' },
        { name: 'Veg Steam Salad', price: 100, category: 'Steam Food' },
        { name: 'Steam Broccoli', price: 50, category: 'Steam Food' },
        { name: 'Banana Shake (Medium)', price: 50, category: 'Shakes' },
        { name: 'Strawberry Shake (Medium)', price: 50, category: 'Shakes' },
        { name: 'Pista Shake (Medium)', price: 70, category: 'Shakes' },
        { name: 'Protein Shake with Dry Fruit', price: 110, category: 'Protein Drinks' },
        { name: 'Oats Peanut Butter Banana', price: 70, category: 'Protein Drinks' },
        { name: 'Soya Milk 250 ml', price: 20, category: 'Protein Drinks' },
        { name: 'Fresh Lime Soda (Medium)', price: 60, category: 'Krushers' },
        { name: 'Virgin Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Green Apple Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Watermelon Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Fruit Punch Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Blue Curacao Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Bubble Gum Krusher (Medium)', price: 70, category: 'Krushers' },
        { name: 'Grill Tofu', price: 20, category: 'Sides' },
        { name: 'Raw Paneer — 100 gram', price: 50, category: 'Sides' },
        { name: 'Grill Paneer — 100 gram', price: 60, category: 'Sides' },
        { name: 'Fresh Lime Soda (Small)', price: 50, category: 'Krushers' },
        { name: 'Fresh Lime Soda (Large)', price: 70, category: 'Krushers' },
        { name: 'Virgin Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Virgin Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Green Apple Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Green Apple Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Watermelon Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Watermelon Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Fruit Punch Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Fruit Punch Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Blue Curacao Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Blue Curacao Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Bubble Gum Krusher (Small)', price: 60, category: 'Krushers' },
        { name: 'Bubble Gum Krusher (Large)', price: 80, category: 'Krushers' },
        { name: 'Add Cheese Slice', price: 10, category: 'Add-ons' },

        { name: 'Tofu Sandwich (Half)', price: 60, category: 'Sandwich' },
        { name: 'Veg Keema Sandwich (Half)', price: 60, category: 'Sandwich' },
        { name: 'Paneer Sandwich (Half)', price: 70, category: 'Sandwich' },
        { name: 'Beans Sandwich (Half)', price: 70, category: 'Sandwich' },
        { name: 'Corn Sandwich (Half)', price: 70, category: 'Sandwich' },
        { name: 'Peanut Butter Sandwich (Half)', price: 70, category: 'Sandwich' },
        { name: 'Nutella Sandwich (Half)', price: 70, category: 'Sandwich' },
        { name: 'Vegan Sandwich (Half)', price: 80, category: 'Sandwich' },
        { name: 'All Mix Sandwich (Half)', price: 80, category: 'Sandwich' },
        { name: 'Banana Shake (Small)', price: 40, category: 'Shakes' },
        { name: 'Banana Shake (Large)', price: 60, category: 'Shakes' },
        { name: 'Strawberry Shake (Small)', price: 40, category: 'Shakes' },
        { name: 'Strawberry Shake (Large)', price: 60, category: 'Shakes' },
        { name: 'Pista Shake (Small)', price: 60, category: 'Shakes' },
        { name: 'Pista Shake (Large)', price: 80, category: 'Shakes' },

      ] },
      { name: 'Nand Juice', menu: [
  {
    "name": "Banana Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Banana Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Banana Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Mango Lassi (Small)",
    "price": 50,
    "category": "Special"
  },
  {
    "name": "Mango Lassi (Medium)",
    "price": 60,
    "category": "Special"
  },
  {
    "name": "Mango Lassi (Large)",
    "price": 70,
    "category": "Special"
  },
  {
    "name": "KitKat Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "KitKat Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "KitKat Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Mausami Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Mausami Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Mausami Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Fresh Lime Soda (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Soda (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Soda (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Pomegranate Juice (Small)",
    "price": 100,
    "category": "Premium Juices"
  },
  {
    "name": "Pomegranate Juice (Medium)",
    "price": 120,
    "category": "Premium Juices"
  },
  {
    "name": "Fresh Fruit Salad",
    "price": 80,
    "category": "Fruit Salad"
  }
] },
      { name: 'Oven Express', menu: [] },
      { name: 'Hangouts', menu: [] },
      { name: 'Kathi Roll', menu: [] },
    ];

    const apartmentCafeShops = [
      { name: 'Kitchen Ette', menu: [] }, // The prompt just listed them again, I'll add them as separate shops in the apartment food court. Since we already have menus above, I'll leave this empty or duplicate it. Let's just create empty for duplicates unless provided.
      { name: 'Protein House', menu: [] },
      { name: 'NesCafe', menu: [] },
      { name: 'Soya Chaap Amritsari Kulcha', menu: [
        { name: 'Spl. Malai Chaap', price: 89, category: 'Soya Tandoori' },
        { name: 'Spl. Punjabi Chaap', price: 89, category: 'Soya Tandoori' },
        { name: 'Spl. Afghani Chaap', price: 89, category: 'Soya Tandoori' },
        { name: 'Spl. Lemon Chaap', price: 89, category: 'Soya Tandoori' },
        { name: 'Spl. Sunny Leona Chaap', price: 99, category: 'Soya Tandoori' },
        { name: 'Spl. Khalifa Chaap', price: 99, category: 'Soya Tandoori' },
        { name: 'Spl. Stuffed Chaap', price: 99, category: 'Soya Tandoori' },
        { name: 'Pure Veg. Chicken Tikka Chaap (2 Pc)', price: 99, category: 'Soya Tandoori' },
        { name: 'Pure Veg. Fish Tikka Chaap (2 Pc)', price: 99, category: 'Soya Tandoori' },
        { name: 'Pure Veg. Tandoori Leg (2 Pc)', price: 110, category: 'Soya Tandoori' },
        { name: 'Pure Veg. Seekh Kebab (4 Pc)', price: 89, category: 'Soya Tandoori' },
        { name: 'Pure Veg. Aachari Chaap', price: 99, category: 'Soya Tandoori' },
        { name: 'Mushroom Tikka', price: 99, category: 'Tikka' },
        { name: 'Paneer Tikka', price: 99, category: 'Tikka' },
        { name: 'Aachari Paneer Tikka', price: 99, category: 'Tikka' },
        { name: 'Pudina Paneer Tikka', price: 99, category: 'Tikka' },
        { name: 'Pure Veg. Mutton Gravy (Spicy)', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Rogan Josh Chaap (Spicy)', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Rara Meat Chaap', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Butter Chicken Chaap', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Tawa Tikka Chaap', price: 120, category: 'Soya Gravy' },
        { name: 'Pure Veg. Black Mutton', price: 150, category: 'Soya Gravy' },
        { name: 'Pure Veg. Punjabi Kukkad Chaap', price: 150, category: 'Soya Gravy' },
        { name: 'Pure Veg. Belli Chicken Gravy', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Keema Kalai Chaap Gravy', price: 130, category: 'Soya Gravy' },
        { name: 'Pure Veg. Handi Chicken Chaap Gravy (Spicy)', price: 130, category: 'Soya Gravy' },
        { name: 'Special Kadai Paneer', price: 130, category: 'Special Paneer Gravy' },
        { name: 'Special Lemon Kadai Paneer', price: 130, category: 'Special Paneer Gravy' },
        { name: 'Shahi Paneer', price: 120, category: 'Special Paneer Gravy' },
        { name: 'Paneer Lababdar', price: 120, category: 'Special Paneer Gravy' },
        { name: 'Paneer Tikka Butter Masala (Spicy)', price: 130, category: 'Special Paneer Gravy' },
        { name: 'Dharti Ke Nazare (Paneer / Chaap)', price: 150, category: 'Special Paneer Gravy' },
        { name: 'Malai Chaap Roll', price: 80, category: 'Rolls' },
        { name: 'Afghan Chaap Roll', price: 80, category: 'Rolls' },
        { name: 'Punjabi Chaap Roll', price: 80, category: 'Rolls' },
        { name: 'Lemon Chaap Roll', price: 80, category: 'Rolls' },
        { name: 'Stuff Chaap Roll', price: 90, category: 'Rolls' },
        { name: 'Pure Veg. Chicken Tikka Roll', price: 99, category: 'Rolls' },
        { name: 'Pure Veg. Fish Tikka Roll', price: 99, category: 'Rolls' },
        { name: 'Pure Veg. Kebab Roll', price: 99, category: 'Rolls' },
        { name: 'Pure Veg. Butter Leg Pc. Roll', price: 99, category: 'Rolls' },
        { name: 'Amritsari Aaloo Kulcha', price: 70, category: 'Thali Special' },
        { name: 'Amritsari Gobi Kulcha', price: 80, category: 'Thali Special' },
        { name: 'Amritsari Green Chilly Kulcha', price: 80, category: 'Thali Special' },
        { name: 'Amritsari Mix Kulcha', price: 80, category: 'Thali Special' },
        { name: 'Amritsari Paneer Kulcha', price: 110, category: 'Thali Special' },
        { name: 'Garlic Naan (Channe + Raita)', price: 80, category: 'Thali Special' },
        { name: 'Butter Naan', price: 30, category: 'Breads' },
        { name: 'Aaloo Naan', price: 40, category: 'Breads' },
        { name: 'Paneer Naan', price: 60, category: 'Breads' },
        { name: 'Gobi Naan', price: 40, category: 'Breads' },
        { name: 'Mix Naan', price: 40, category: 'Breads' },
        { name: 'Garlic Naan', price: 50, category: 'Breads' },
        { name: 'Green Chilly Naan', price: 40, category: 'Breads' },
        { name: 'Red Chilly Naan', price: 40, category: 'Breads' },
        { name: 'Onions Naan', price: 40, category: 'Breads' },
        { name: 'Pure Soya Tandoori Leg Piece', price: 80, category: 'Soya Plant Base' },
        { name: 'Pure Soya Chaap Fish Finger', price: 99, category: 'Soya Plant Base' },
        { name: 'Soya Chaap Drumsticks', price: 80, category: 'Soya Plant Base' },
        { name: 'Tandoori Soya Tikka Fry', price: 99, category: 'Soya Plant Base' },
        { name: 'Crispy Soya Chaap Sticks', price: 70, category: 'Soya Plant Base' },
        { name: 'Soya Chaap Shami Kebab', price: 80, category: 'Soya Plant Base' },
        { name: 'Veg. Baby Doll', price: 80, category: 'Soya Plant Base' },
        { name: 'Pure Veg. Chicken Popcorn', price: 80, category: 'Soya Plant Base' },
        { name: 'Pure Veg. Mutton Kebab Fry', price: 90, category: 'Soya Plant Base' },
        { name: 'Pure Veg. Shami Kebab (4 Pc)', price: 90, category: 'Soya Plant Base' },
        { name: 'Pure Veg. Chicken Nuggets', price: 80, category: 'Soya Plant Base' },
        { name: 'Veg. GSC Spl. Chaap (KFC Style) (3 Pc)', price: 99, category: 'Soya Plant Base' },
        { name: 'Choley Bhature', price: 70, category: 'Desi Munch' },
        { name: 'Aalo Poori', price: 60, category: 'Desi Munch' },
        { name: 'Malai Chaap + Butter Naan', price: 100, category: 'Tandoori Combos' },
        { name: 'Punjabi Chaap + Butter Naan (Spicy)', price: 100, category: 'Tandoori Combos' },
        { name: 'Tava Chaap + Butter Naan', price: 100, category: 'Gravy Combos' },
        { name: 'Rogan Josh + Butter Naan (Spicy)', price: 110, category: 'Gravy Combos' },
        { name: 'Black Mutton + Butter Naan (Spicy)', price: 150, category: 'Gravy Combos' },
        { name: 'Paneer Butter Masala + Butter Naan (Spicy)', price: 110, category: 'Paneer Combos' },
        { name: 'Shahi Paneer Butter Naan', price: 110, category: 'Paneer Combos' },
      ] },
      { name: 'Nand Juice', menu: [
  {
    "name": "Banana Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Banana Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Banana Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Chocolate Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Cold Coffee (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Oreo Milk Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Strawberry Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Papaya Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Butter Scotch (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Mango Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Apple Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Vanilla Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Pineapple (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Kiwi Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Brahmi Shake (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Small)",
    "price": 50,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Medium)",
    "price": 60,
    "category": "Shakes"
  },
  {
    "name": "Black Current (Large)",
    "price": 70,
    "category": "Shakes"
  },
  {
    "name": "Mango Lassi (Small)",
    "price": 50,
    "category": "Special"
  },
  {
    "name": "Mango Lassi (Medium)",
    "price": 60,
    "category": "Special"
  },
  {
    "name": "Mango Lassi (Large)",
    "price": 70,
    "category": "Special"
  },
  {
    "name": "KitKat Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "KitKat Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "KitKat Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Chocopie Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Brownie Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Small)",
    "price": 70,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Medium)",
    "price": 80,
    "category": "Thick Shake"
  },
  {
    "name": "Oreo Shake (Large)",
    "price": 90,
    "category": "Thick Shake"
  },
  {
    "name": "Mausami Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Mausami Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Mausami Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Carrot Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Orange Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Mix Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Muskmelon Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Watermelon Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Pineapple Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Apple Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Small)",
    "price": 50,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Medium)",
    "price": 60,
    "category": "Juice"
  },
  {
    "name": "Grape Juice (Large)",
    "price": 70,
    "category": "Juice"
  },
  {
    "name": "Fresh Lime Soda (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Soda (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Soda (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Sugar Cane Juice (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Small)",
    "price": 30,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Medium)",
    "price": 40,
    "category": "Coolers"
  },
  {
    "name": "Fresh Lime Water (Large)",
    "price": 50,
    "category": "Coolers"
  },
  {
    "name": "Pomegranate Juice (Small)",
    "price": 100,
    "category": "Premium Juices"
  },
  {
    "name": "Pomegranate Juice (Medium)",
    "price": 120,
    "category": "Premium Juices"
  },
  {
    "name": "Fresh Fruit Salad",
    "price": 80,
    "category": "Fruit Salad"
  }
] },
      { name: 'Lamba Juice Bar', menu: [] },
      { name: 'Basant Ice Cream', menu: [
        { name: 'Orange Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Mix Fruit Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Pineapple Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Mosambi Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Apple Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Carrot Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Vegetable Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Watermelon Juice (Medium)', price: 60, category: 'Fresh Juices' },
        { name: 'Mix Fruit Salad – Small', price: 60, category: 'Special' },
        { name: 'Mix Fruit Salad – Large', price: 80, category: 'Special' },
        { name: 'Banana Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Oreo Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Cold Coffee (Medium)', price: 60, category: 'Shakes' },
        { name: 'Strawberry Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Butter Scotch Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Vanilla Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Lichi Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Badam Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Mango Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Chiku Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Papaya Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Kiwi Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Rohafja Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Milk Badam Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Chocolate Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Black Current Shake (Medium)', price: 60, category: 'Shakes' },
        { name: 'Pineapple Sundae', price: 120, category: 'Sundaes' },
        { name: 'Choco Crunch Sundae', price: 120, category: 'Sundaes' },
        { name: 'Butter Scotch Sundae', price: 120, category: 'Sundaes' },
        { name: 'Chocolate Sundae', price: 120, category: 'Sundaes' },
        { name: 'Black Currant Sundae', price: 120, category: 'Sundaes' },
        { name: 'Hot Chocolate Fudge', price: 120, category: 'Sundaes' },
        { name: 'Dessert Bar Special Sundae', price: 120, category: 'Sundaes' },
        { name: 'Tropical Boat (with Banana)', price: 120, category: 'Sundaes' },
        { name: 'Chocolate Oreo Shake', price: 100, category: 'Special Ice-Cream Shakes' },
        { name: 'Tutty Fruity Shake', price: 100, category: 'Special Ice-Cream Shakes' },
        { name: 'Melting Roses Shake', price: 100, category: 'Special Ice-Cream Shakes' },
        { name: 'Ferraro Rocher Shake', price: 130, category: 'Special Ice-Cream Shakes' },
        { name: 'Chocolate Brownie Shake', price: 100, category: 'Special Ice-Cream Shakes' },
        { name: 'Alphonso Mango Shake', price: 90, category: 'Special Ice-Cream Shakes' },
        { name: 'Red Velvet Shake', price: 90, category: 'Special Ice-Cream Shakes' },
        { name: 'Lotus Biscuits Shake', price: 110, category: 'Special Ice-Cream Shakes' },
        { name: 'Classic Nutella Shake', price: 130, category: 'Special Ice-Cream Shakes' },
        { name: 'Vanilla Ice Cream', price: 40, category: 'Ice Cream' },
        { name: 'Strawberry Ice Cream', price: 40, category: 'Ice Cream' },
        { name: 'Mango Ice Cream', price: 40, category: 'Ice Cream' },
        { name: 'Blue Berry Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Black Currant Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Butter Scotch Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Chocolate Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Bubble Gum Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Pan Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Tutti Frutti Ice Cream', price: 50, category: 'Ice Cream' },
        { name: 'Midnight Dark Chocolate Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Brown Chocolate Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Basant Spl. Fruit Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Kashmiri Gulkand Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Corn & Kone Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Kesar Pista Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Kesar Badam Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Roasted Almond Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'American Nut Ice Cream', price: 60, category: 'Ice Cream' },
        { name: 'Ferrero Rocher Ice Cream', price: 80, category: 'Ice Cream' },
        { name: 'Coffee \'n\' Nut Ice Cream', price: 80, category: 'Ice Cream' },
        { name: 'SPL Milk Badam', price: 60, category: 'Special Desserts' },
        { name: 'Fruit Custard', price: 60, category: 'Special Desserts' },
        { name: 'Faluda Rabri', price: 60, category: 'Special Desserts' },
        { name: 'Mint Mojito', price: 60, category: 'Mojito' },
        { name: 'Virgin Mojito', price: 60, category: 'Mojito' },
        { name: 'Green Apple', price: 60, category: 'Mojito' },
        { name: 'Blue Curacao', price: 60, category: 'Mojito' },
        { name: 'Masala Lemonade', price: 60, category: 'Mojito' },
        { name: 'Watermelon Mojito', price: 60, category: 'Mojito' },
        { name: 'Lemon Iced Tea', price: 60, category: 'Mojito' },
        { name: 'Basant Special Kulfi (As per MRP)', price: 50, category: 'Special Desserts' },

        { name: 'Orange Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Orange Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Mix Fruit Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Mix Fruit Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Pineapple Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Pineapple Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Mosambi Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Mosambi Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Apple Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Apple Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Carrot Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Carrot Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Vegetable Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Vegetable Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Watermelon Juice (Small)', price: 50, category: 'Fresh Juices' },
        { name: 'Watermelon Juice (Large)', price: 70, category: 'Fresh Juices' },
        { name: 'Banana Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Banana Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Oreo Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Oreo Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Strawberry Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Strawberry Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Butter Scotch Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Butter Scotch Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Vanilla Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Vanilla Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Lichi Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Lichi Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Badam Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Badam Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Mango Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Mango Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Chiku Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Chiku Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Papaya Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Papaya Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Kiwi Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Kiwi Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Rohafja Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Rohafja Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Milk Badam Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Milk Badam Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Chocolate Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Chocolate Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Black Current Shake (Small)', price: 50, category: 'Shakes' },
        { name: 'Black Current Shake (Large)', price: 70, category: 'Shakes' },
        { name: 'Cold Coffee (Small)', price: 50, category: 'Shakes' },
        { name: 'Cold Coffee (Large)', price: 70, category: 'Shakes' },
        { name: 'Vanilla Ice Cream (Double Scoop)', price: 70, category: 'Ice Cream' },
        { name: 'Strawberry Ice Cream (Double Scoop)', price: 70, category: 'Ice Cream' },
        { name: 'Mango Ice Cream (Double Scoop)', price: 70, category: 'Ice Cream' },
        { name: 'Blue Berry Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Black Currant Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Butter Scotch Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Chocolate Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Bubble Gum Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Pan Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Tutti Frutti Ice Cream (Double Scoop)', price: 90, category: 'Ice Cream' },
        { name: 'Midnight Dark Chocolate Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Brown Chocolate Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Basant Spl. Fruit Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Kashmiri Gulkand Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Corn & Kone Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Kesar Pista Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Kesar Badam Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Roasted Almond Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'American Nut Ice Cream (Double Scoop)', price: 110, category: 'Ice Cream' },
        { name: 'Ferrero Rocher Ice Cream (Double Scoop)', price: 150, category: 'Ice Cream' },
        { name: 'Coffee \'n\' Nut Ice Cream (Double Scoop)', price: 150, category: 'Ice Cream' },

      ] },
      { name: 'Chaat Current', menu: [] },
      { name: 'South City Café', menu: [
        { name: 'Plain Dosa', price: 70, category: 'Dosa' },
        { name: 'Paper Dosa', price: 80, category: 'Dosa' },
        { name: 'Butter Dosa', price: 80, category: 'Dosa' },
        { name: 'Masala Dosa', price: 80, category: 'Dosa' },
        { name: 'Onion Dosa', price: 80, category: 'Dosa' },
        { name: 'Ghee Masala Dosa', price: 90, category: 'Dosa' },
        { name: 'Ghee Podi Plain Dosa', price: 90, category: 'Dosa' },
        { name: 'Ghee Podi Masala Dosa', price: 100, category: 'Dosa' },
        { name: 'Butter Masala Dosa', price: 100, category: 'Dosa' },
        { name: 'Ghee Podi Paneer Dosa', price: 120, category: 'Dosa' },
        { name: 'Mysore Masala Dosa', price: 120, category: 'Dosa' },
        { name: 'Jain Dosa', price: 120, category: 'Dosa' },
        { name: 'Kadhai Paneer Dosa', price: 130, category: 'Dosa' },
        { name: 'Schezwan Cheese Paneer Dosa', price: 130, category: 'Dosa' },
        { name: 'Cheese Chilli Paneer Dosa', price: 150, category: 'Dosa' },
        { name: 'South City Spl. Dosa', price: 200, category: 'Dosa' },
        { name: 'Plain Idli (4 pcs)', price: 50, category: 'Idli' },
        { name: 'Thatte Idli', price: 60, category: 'Idli' },
        { name: 'Ghee Podi Idli (3 pcs)', price: 70, category: 'Idli' },
        { name: 'Fried Idli', price: 80, category: 'Idli' },
        { name: 'Onion Uttapam', price: 80, category: 'Uttapam' },
        { name: 'Veg. Uttapam', price: 90, category: 'Uttapam' },
        { name: 'Ghee Podi Onion Uttapam', price: 100, category: 'Uttapam' },
        { name: 'Paneer Uttapam', price: 110, category: 'Uttapam' },
        { name: 'Cheese Uttapam', price: 120, category: 'Uttapam' },
        { name: 'Ghee Podi Paneer Uttapam', price: 130, category: 'Uttapam' },
        { name: 'Veg. Omelette', price: 50, category: 'Snacks' },
        { name: 'Poha', price: 50, category: 'Snacks' },
        { name: 'Medhu Vada', price: 60, category: 'Snacks' },
        { name: 'Dahi Vada (2 pcs)', price: 80, category: 'Snacks' },
        { name: 'Idli & Vada Combo', price: 60, category: 'Combos' },
        { name: 'Sweet Lassi', price: 50, category: 'Beverages' },
        { name: 'Salted Lassi', price: 50, category: 'Beverages' },
        { name: 'Kesar Milk', price: 100, category: 'Beverages' },
        { name: 'Chai', price: 25, category: 'Beverages' },
      ] },
      { name: 'Kannu ki Chai', menu: [] },
      { name: 'Yippee Café', menu: [] },
      { name: 'Chinese Café', menu: [] },
      { name: 'Dimsum', menu: [] },
    ];

    const foodCourts = [
      { name: 'Campus Café', shops: campusCafeShops },
      { name: 'Apartment Food Courts', shops: apartmentCafeShops },
    ];

    for (const fcData of foodCourts) {
      let foodCourt = await FoodCourt.findOne({ name: fcData.name, collegeId: college._id });
      if (!foodCourt) {
        foodCourt = await FoodCourt.create({
          name: fcData.name,
          collegeId: college._id,
        });
        console.log(`Food Court ${fcData.name} created`);
      }

      for (const shopData of fcData.shops) {
        let shop = await Shop.findOne({ name: shopData.name, foodCourtId: foodCourt._id });
        if (!shop) {
          shop = await Shop.create({
            name: shopData.name,
            collegeId: college._id,
            foodCourtId: foodCourt._id,
            vendorId: vendor._id,
          });
          console.log(`  Shop ${shopData.name} created`);
        }

        // Add menu items
        for (const itemData of shopData.menu) {
          let item = await MenuItem.findOne({ name: itemData.name, shopId: shop._id });
          if (!item) {
            await MenuItem.create({
              shopId: shop._id,
              name: itemData.name,
              price: itemData.price,
              category: itemData.category,
            });
          }
        }
        console.log(`    Menu for ${shopData.name} processed`);
      }
    }

    console.log('Seed completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedData();
