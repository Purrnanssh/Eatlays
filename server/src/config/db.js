const mongoose = require('mongoose');

// Never buffer queries when database is connecting or disconnected to prevent 10s page load lags
mongoose.set('bufferCommands', false);
mongoose.set('bufferTimeoutMS', 0);

const connectDB = async () => {
  let dbUrl = process.env.MONGO_URI;

  if (!dbUrl) {
    console.error('CRITICAL: No MONGO_URI provided in .env.');
    return;
  }

  const tryConnect = async () => {
    try {
      const conn = await mongoose.connect(dbUrl, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
      console.warn(`MongoDB Atlas connection pending (${error.message}). Will retry in 10s...`);
      setTimeout(tryConnect, 10000);
    }
  };

  await tryConnect();
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
  } catch (error) {
    console.error(`Error disconnecting: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
