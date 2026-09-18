const User = require('../models/User');
const Shop = require('../models/Shop');
const Order = require('../models/Order');

// @desc    Get dashboard stats
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getAdminDashboard = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'STUDENT' });
    const totalVendors = await User.countDocuments({ role: 'VENDOR' });
    const totalShops = await Shop.countDocuments();
    const totalOrders = await Order.countDocuments();
    
    // Get today's orders
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaysOrders = await Order.countDocuments({ createdAt: { $gte: startOfToday } });

    res.json({
      totalStudents,
      totalVendors,
      totalShops,
      totalOrders,
      todaysOrders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAdminDashboard };
