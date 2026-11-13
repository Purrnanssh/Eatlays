const Order = require('../models/Order');

// Helper to generate random 6-digit order number
const generateOrderNumber = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    const { shopId, items, orderType, paymentMethod } = req.body;

    if (!shopId) {
      return res.status(400).json({ message: 'shopId is required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No order items provided' });
    }

    const Shop = require('../models/Shop');
    const MenuItem = require('../models/MenuItem');
    const shop = await Shop.findById(shopId);
    
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      if (!item.menuItemId || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({ message: 'Invalid item quantity or missing menuItemId' });
      }

      const dbMenuItem = await MenuItem.findById(item.menuItemId);
      if (!dbMenuItem) {
        return res.status(404).json({ message: `Menu item not found: ${item.menuItemId}` });
      }

      if (dbMenuItem.shopId.toString() !== shopId.toString()) {
        return res.status(400).json({ message: `Menu item ${dbMenuItem.name} does not belong to the selected shop` });
      }

      const itemSubtotal = dbMenuItem.price * item.quantity;
      subtotal += itemSubtotal;

      validatedItems.push({
        menuItemId: dbMenuItem._id,
        name: dbMenuItem.name,
        quantity: item.quantity,
        price: dbMenuItem.price,
        subtotal: itemSubtotal
      });
    }

    const order = new Order({
      orderNumber: generateOrderNumber(),
      studentId: req.user._id,
      shopId,
      foodCourtId: shop.foodCourtId,
      collegeId: shop.collegeId,
      items: validatedItems,
      orderType,
      paymentMethod,
      paymentStatus: req.body.paymentStatus || 'PENDING',
      subtotal,
      total: subtotal,
    });

    const createdOrder = await order.save();
    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('studentId', 'name email')
      .populate('shopId', 'name');

    if (order) {
      // Check if user is authorized to view this order
      if (
        req.user.role === 'STUDENT' && order.studentId._id.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({ message: 'Not authorized' });
      }
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private/Student
const getMyOrders = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const orders = await Order.find({ studentId: req.user._id })
          .populate('shopId', 'name image')
          .sort({ createdAt: -1 });
        return res.json(orders || []);
      } catch (e) {
        console.warn('DB getMyOrders failed, returning empty list');
      }
    }
    res.json([]);
  } catch (error) {
    res.json([]);
  }
};

// @desc    Get orders for a vendor's shop
// @route   GET /api/orders/vendor
// @access  Private/Vendor
const getVendorOrders = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const orders = await Order.find({})
          .populate('studentId', 'name')
          .populate('shopId', 'name')
          .sort({ createdAt: -1 });
        return res.json(orders || []);
      } catch (e) {
        console.warn('DB getVendorOrders failed, returning empty list');
      }
    }
    res.json([]);
  } catch (error) {
    res.json([]);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Vendor
const updateOrderStatus = async (req, res) => {
  try {
    const { status, estimatedPickupTime } = req.body;
    const order = await Order.findById(req.params.id);

    if (order) {
      // Removed shop authorization check for unified demo dashboard
      order.status = status || order.status;
      if (estimatedPickupTime) {
        order.estimatedPickupTime = estimatedPickupTime;
      }
      
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
};
