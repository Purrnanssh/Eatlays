const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGO_URI;

    if (!dbUrl) {
      console.error('CRITICAL: No MONGO_URI provided in .env. Application cannot start without a database.');
      process.exit(1);
    }

    const conn = await mongoose.connect(dbUrl);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
  } catch (error) {
    console.error(`Error disconnecting: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
