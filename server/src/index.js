const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, getDatabaseStatus } = require('./config/db');
const { initSocket } = require('./services/minuteman/socketService');

// Load env vars
dotenv.config({ path: require('path').resolve(__dirname, '../../.env') });

// Check for JWT_SECRET
if (!process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET environment variable is not defined.');
  process.exit(1);
}

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Mount routers
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/shops', require('./routes/shopRoutes'));
app.use('/api/menu', require('./routes/menuRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments/demo', require('./routes/demoPaymentRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/privacy', require('./routes/privacyRoutes'));

// Minute Man Routers
app.use('/api/minuteman', require('./routes/minuteman/hostelRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/productRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/inventoryRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/orderRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/paymentRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/collectionRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/refundRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/reconciliationRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/partnerRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/settlementRoutes'));
app.use('/api/minuteman', require('./routes/minuteman/adminRoutes'));
app.use('/api/minuteman/cart', require('./routes/minuteman/cartRoutes'));

// Serve static files (like profile images)
const path = require('path');
const publicDir = path.join(__dirname, '../../public');
app.use(express.static(publicDir));
app.use('/uploads', express.static(path.join(publicDir, 'uploads')));

app.get('/api/health', (req, res) => {
  const database = getDatabaseStatus();
  const dbConnected = database.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    ok: dbConnected,
    status: dbConnected ? 'healthy' : 'degraded_db_unavailable',
    database,
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
  res.send('EatLays API is running');
});

// Error handling middleware
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode);
  res.json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = initSocket(server);
const reservationExpiryWorker = require('./workers/minuteman/reservationExpiryWorker');

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    const dbStatus = getDatabaseStatus();
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    if (dbStatus.readyState !== 1) {
      console.warn(
        `[Startup Diagnostic] Database readyState=${dbStatus.readyState} (${dbStatus.status}) for host=${dbStatus.host}, db=${dbStatus.dbName}. Protected/DB routes will return 503 until MongoDB connects.`
      );
    }
    // Start Minute Man reservation expiry worker
    reservationExpiryWorker.start().catch((err) => {
      console.error('Failed to start reservation expiry worker:', err.message);
    });
  });

  const handleGracefulShutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    await reservationExpiryWorker.stop();
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
}

module.exports = { app, server, io };
