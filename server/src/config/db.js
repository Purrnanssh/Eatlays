const mongoose = require('mongoose');

// Never buffer queries when database is connecting or disconnected to prevent 10s page load lags
mongoose.set('bufferCommands', false);
mongoose.set('bufferTimeoutMS', 0);

const getSafeMongoTargetSummary = (mongoUri = process.env.MONGO_URI) => {
  if (!mongoUri || typeof mongoUri !== 'string') {
    return { configured: false, scheme: null, host: null, dbName: null };
  }

  const trimmed = mongoUri.trim();
  const scheme = trimmed.startsWith('mongodb+srv://')
    ? 'mongodb+srv'
    : trimmed.startsWith('mongodb://')
      ? 'mongodb'
      : 'unknown';

  try {
    const withoutCreds = trimmed.replace(/\/\/[^@/]+@/, '//');
    const parsed = new URL(withoutCreds.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
    return {
      configured: true,
      scheme,
      host: parsed.host || 'unknown',
      dbName: (parsed.pathname || '').replace(/^\/+/, '').split('/')[0] || 'default',
    };
  } catch {
    return { configured: true, scheme, host: 'unparsed', dbName: 'unknown' };
  }
};

const getDatabaseStatus = () => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  const target = getSafeMongoTargetSummary(process.env.MONGO_URI);
  return {
    readyState,
    status: readyStateMap[readyState] || 'unknown',
    host: mongoose.connection.host || target.host,
    dbName: mongoose.connection.name || target.dbName,
    configured: target.configured,
  };
};

const connectDB = async () => {
  let dbUrl = process.env.MONGO_URI;
  const target = getSafeMongoTargetSummary(dbUrl);

  if (!dbUrl) {
    console.error('CRITICAL: No MONGO_URI provided in .env.');
    return null;
  }

  console.log(
    `MongoDB target configured -> scheme=${target.scheme}, host=${target.host}, db=${target.dbName}`
  );

  try {
    const conn = await mongoose.connect(dbUrl, {
      serverSelectionTimeoutMS: 15000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`MongoDB initial connection attempt failed: ${error.message}. Retrying once...`);
    try {
      const conn = await mongoose.connect(dbUrl, {
        serverSelectionTimeoutMS: 20000,
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (retryError) {
      console.error(
        `CRITICAL: MongoDB connection unavailable (${retryError.message}). Server staying up in degraded mode; database-backed endpoints will return 503.`
      );
      return null;
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
  } catch (error) {
    console.error(`Error disconnecting: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB, getSafeMongoTargetSummary, getDatabaseStatus };
