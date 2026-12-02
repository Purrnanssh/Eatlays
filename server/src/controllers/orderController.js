const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const {
  resolvePersistedShop,
  getVendorAuthorizedShopIds,
  isValidObjectIdHex,
} = require('../utils/resolveSkipQueueShop');
const { getSkipQueuePaymentConfig } = require('../config/paymentConfig');

const VALID_ORDER_TYPES = ['TAKEAWAY', 'DINE_IN'];
const VALID_PAYMENT_METHODS = ['CASH_ON_PICKUP', 'DEMO_UPI', 'DEMO_CARD'];
const DIGITAL_DEMO_METHODS = ['DEMO_UPI', 'DEMO_CARD'];
const VALID_ORDER_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

const ALLOWED_ORDER_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'PREPARING', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'READY', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

// Helper to generate random 6-digit order number
const generateOrderNumber = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Get public Skip the Queue checkout capability flags (no secrets exposed)
// @route   GET /api/orders/config
// @access  Public
const getOrderConfig = async (req, res) => {
  const { demoPaymentsEnabled, supportedPaymentMethods } = getSkipQueuePaymentConfig();
  return res.json({
    module: 'SKIP_THE_QUEUE',
    demoPaymentsEnabled,
    supportedPaymentMethods,
    isSimulatedDemo: true,
  });
};

// @desc    Create new Skip the Queue order (server-authoritative ownership, shop & payment state)
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Order service unavailable. Database connection required.' });
    }

    const { shopId, items, orderType, paymentMethod } = req.body;

    if (!shopId) {
      return res.status(400).json({ message: 'shopId is required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No order items provided' });
    }

    const normalizedOrderType = orderType ? String(orderType).trim().toUpperCase() : 'TAKEAWAY';
    if (!VALID_ORDER_TYPES.includes(normalizedOrderType)) {
      return res.status(400).json({ message: `Invalid orderType. Allowed: ${VALID_ORDER_TYPES.join(', ')}` });
    }

    const normalizedPaymentMethod = paymentMethod
      ? String(paymentMethod).trim().toUpperCase()
      : 'CASH_ON_PICKUP';
    if (!VALID_PAYMENT_METHODS.includes(normalizedPaymentMethod)) {
      return res.status(400).json({ message: `Invalid paymentMethod. Allowed: ${VALID_PAYMENT_METHODS.join(', ')}` });
    }

    if (DIGITAL_DEMO_METHODS.includes(normalizedPaymentMethod) && !getSkipQueuePaymentConfig().demoPaymentsEnabled) {
      return res.status(403).json({
        message: 'Simulated online payment is currently disabled. Please choose Cash on Counter Pickup.',
      });
    }

    // Resolve persisted Shop (supports valid ObjectId or canonical slug -> real Shop._id)
    let shop;
    try {
      shop = await resolvePersistedShop(String(shopId));
    } catch (resolveErr) {
      const status = resolveErr.statusCode || 404;
      const friendlyMessage =
        status === 400
          ? 'Selected outlet reference is invalid. Please re-open the campus dining menu and try again.'
          : 'This canteen outlet is currently browse-only or not yet enabled for live pre-orders.';
      return res.status(status).json({ message: friendlyMessage });
    }

    if (shop.isActive === false || shop.isOpen === false || shop.foodCourtId?.status === 'CLOSED') {
      return res.status(400).json({ message: 'This shop is currently inactive or closed for orders' });
    }

    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!item?.menuItemId || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({ message: 'Invalid item quantity or missing menu selection.' });
      }

      if (!isValidObjectIdHex(String(item.menuItemId))) {
        return res.status(400).json({
          message: 'One or more items in your tray are browse-only showcase items and cannot be pre-ordered.',
        });
      }

      const dbMenuItem = await MenuItem.findById(item.menuItemId);
      if (!dbMenuItem) {
        return res.status(404).json({ message: `Menu item not found: ${item.menuItemId}` });
      }

      if (dbMenuItem.shopId.toString() !== shop._id.toString()) {
        return res.status(400).json({ message: `Menu item ${dbMenuItem.name} does not belong to the selected shop` });
      }

      if (dbMenuItem.isAvailable === false) {
        return res.status(400).json({ message: `Menu item ${dbMenuItem.name} is currently unavailable` });
      }

      const itemSubtotal = dbMenuItem.price * qty;
      subtotal += itemSubtotal;

      validatedItems.push({
        menuItemId: dbMenuItem._id,
        name: dbMenuItem.name,
        quantity: qty,
        price: dbMenuItem.price,
        subtotal: itemSubtotal,
      });
    }

    // Strictly derive studentId & initialize payment state on server; ignore client payment/ownership fields
    const order = new Order({
      orderNumber: generateOrderNumber(),
      studentId: req.user._id,
      shopId: shop._id,
      foodCourtId: shop.foodCourtId?._id || shop.foodCourtId,
      collegeId: shop.collegeId,
      items: validatedItems,
      orderType: normalizedOrderType,
      paymentMethod: normalizedPaymentMethod,
      paymentStatus: 'PENDING',
      isDemoPayment: false,
      paidAt: null,
      demoPaymentReference: null,
      paymentConfirmedBy: null,
      status: 'PENDING',
      subtotal,
      total: subtotal,
    });

    const createdOrder = await order.save();
    return res.status(201).json(createdOrder);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Confirm simulated DEMO_UPI payment on a PENDING student-owned order
// @route   POST /api/orders/:id/demo-payment
// @access  Private (Student owner only)
const confirmDemoPayment = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Payment simulation service unavailable' });
    }

    if (!getSkipQueuePaymentConfig().demoPaymentsEnabled) {
      return res.status(403).json({ message: 'Simulated demo payment confirmation is currently disabled.' });
    }

    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Strict student ownership check
    const orderOwnerId = (order.studentId?._id || order.studentId)?.toString();
    if (!orderOwnerId || orderOwnerId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to confirm payment for another user order' });
    }

    if (!DIGITAL_DEMO_METHODS.includes(order.paymentMethod)) {
      return res.status(400).json({ message: 'Demo payment confirmation is only allowed for DEMO_UPI or DEMO_CARD orders' });
    }

    if (order.paymentStatus === 'PAID') {
      return res.status(409).json({ message: 'Payment for this order has already been confirmed' });
    }

    if (order.paymentStatus !== 'PENDING') {
      return res.status(400).json({ message: `Cannot confirm payment from state '${order.paymentStatus}'` });
    }

    if (['CANCELLED', 'REJECTED', 'COMPLETED'].includes(order.status)) {
      return res.status(400).json({ message: `Cannot pay for order in '${order.status}' status` });
    }

    const methodPrefix = order.paymentMethod === 'DEMO_CARD' ? 'DEMO-CARD' : 'DEMO-UPI';
    const demoRef = `${methodPrefix}-${order.orderNumber}-${Date.now().toString(36).toUpperCase()}`;
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        studentId: req.user._id,
        paymentMethod: order.paymentMethod,
        paymentStatus: 'PENDING',
        status: { $nin: ['CANCELLED', 'REJECTED', 'COMPLETED'] },
      },
      {
        $set: {
          paymentStatus: 'PAID',
          isDemoPayment: true,
          paidAt: new Date(),
          paymentConfirmedBy: req.user._id,
          demoPaymentReference: demoRef,
        },
      },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(409).json({ message: 'Order payment state changed concurrently or was already processed' });
    }

    return res.json({
      success: true,
      simulation: true,
      paymentMode: order.paymentMethod,
      disclaimer: 'SIMULATED_DEMO_PAYMENT_ONLY_NO_REAL_CHARGE',
      order: updatedOrder,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get order by ID (strict ownership by student, owning vendor, or admin)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Order service unavailable' });
    }

    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const order = await Order.findById(req.params.id)
      .populate('studentId', 'name email')
      .populate('shopId', 'name');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
      return res.json(order);
    }

    if (req.user.role === 'VENDOR') {
      const authorizedShopIds = (await getVendorAuthorizedShopIds(req.user)).map((id) => id.toString());
      const orderShopId = (order.shopId?._id || order.shopId)?.toString();
      if (!orderShopId || !authorizedShopIds.includes(orderShopId)) {
        return res.status(403).json({ message: 'Not authorized to view this shop order' });
      }
      return res.json(order);
    }

    const orderStudentId = (order.studentId?._id || order.studentId)?.toString();
    if (!orderStudentId || orderStudentId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    return res.json(order);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Order service unavailable' });
    }

    const orders = await Order.find({ studentId: req.user._id })
      .populate('shopId', 'name image')
      .sort({ createdAt: -1 });
    return res.json(orders || []);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get orders scoped strictly to the authenticated vendor's authorized shops
// @route   GET /api/orders/vendor
// @access  Private/Vendor
const getVendorOrders = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Order service unavailable' });
    }

    let filter = {};

    if (req.user.role === 'VENDOR') {
      const authorizedShopIds = await getVendorAuthorizedShopIds(req.user);
      if (authorizedShopIds.length === 0) {
        return res.status(403).json({ message: 'No authorized shop assigned or owned by this vendor account' });
      }

      if (req.query.shopId) {
        const reqShopId = String(req.query.shopId).trim();
        if (!isValidObjectIdHex(reqShopId)) {
          return res.status(400).json({ message: 'Invalid shopId filter' });
        }
        const ownsRequested = authorizedShopIds.some((id) => id.toString() === reqShopId);
        if (!ownsRequested) {
          return res.status(403).json({ message: 'Not authorized to query orders for this shop' });
        }
        filter = { shopId: reqShopId };
      } else {
        filter = { shopId: { $in: authorizedShopIds } };
      }
    } else if (['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
      if (req.query.shopId) {
        const reqShopId = String(req.query.shopId).trim();
        if (!isValidObjectIdHex(reqShopId)) {
          return res.status(400).json({ message: 'Invalid shopId filter' });
        }
        filter = { shopId: reqShopId };
      }
    } else {
      return res.status(403).json({ message: 'Not authorized as a vendor' });
    }

    const orders = await Order.find(filter)
      .populate('studentId', 'name')
      .populate('shopId', 'name')
      .sort({ createdAt: -1 });

    return res.json(orders || []);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update order status with atomic conditional write & strict payment invariants
// @route   PUT /api/orders/:id/status
// @access  Private/Vendor
const updateOrderStatus = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Order service unavailable' });
    }

    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const { status, estimatedPickupTime } = req.body;
    if (!status || !VALID_ORDER_STATUSES.includes(String(status))) {
      return res.status(400).json({ message: `Invalid order status. Allowed: ${VALID_ORDER_STATUSES.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (req.user.role === 'VENDOR') {
      const authorizedShopIds = (await getVendorAuthorizedShopIds(req.user)).map((id) => id.toString());
      if (authorizedShopIds.length === 0 || !authorizedShopIds.includes(order.shopId.toString())) {
        return res.status(403).json({ message: 'Not authorized to update orders belonging to an inactive or unowned shop' });
      }
    } else if (!['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to update order status' });
    }

    const nextStatus = String(status);
    if (nextStatus === order.status) {
      return res.status(409).json({
        message: `Order is already in '${order.status}' status`,
      });
    }

    const allowedNext = ALLOWED_ORDER_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      return res.status(400).json({
        message: `Invalid order status transition: cannot move from '${order.status}' to '${nextStatus}'`,
      });
    }

    // Payment invariants prior to completion handover
    if (nextStatus === 'COMPLETED') {
      if (DIGITAL_DEMO_METHODS.includes(order.paymentMethod) && order.paymentStatus !== 'PAID') {
        return res.status(400).json({
          message: `Unpaid ${order.paymentMethod} order cannot be marked COMPLETED until demo payment is confirmed`,
        });
      }
      if (order.paymentMethod === 'CASH_ON_PICKUP' && order.paymentStatus === 'FAILED') {
        return res.status(400).json({
          message: 'Failed payment order cannot be marked COMPLETED',
        });
      }
    }

    const updateSet = {
      status: nextStatus,
    };
    if (estimatedPickupTime) {
      updateSet.estimatedPickupTime = estimatedPickupTime;
    }

    // Atomic server-side cash collection settlement strictly upon COMPLETED handover
    if (
      nextStatus === 'COMPLETED' &&
      order.paymentMethod === 'CASH_ON_PICKUP' &&
      order.paymentStatus === 'PENDING'
    ) {
      updateSet.paymentStatus = 'PAID';
      updateSet.paidAt = new Date();
      updateSet.paymentConfirmedBy = req.user._id;
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status,
        paymentStatus: order.paymentStatus,
      },
      { $set: updateSet },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(409).json({
        message: 'Order state changed concurrently. Please refresh and try again.',
      });
    }

    return res.json(updatedOrder);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getOrderConfig,
  createOrder,
  confirmDemoPayment,
  getOrderById,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
  ALLOWED_ORDER_TRANSITIONS,
  VALID_ORDER_STATUSES,
};
