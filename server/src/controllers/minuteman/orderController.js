const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const MinuteManAssignment = require('../../models/minuteman/MinuteManAssignment');
const inventoryService = require('../../services/minuteman/inventoryService');
const allocationEngine = require('../../services/minuteman/allocationEngine');
const socketService = require('../../services/minuteman/socketService');
const orderService = require('../../services/minuteman/orderService');

// Helper to generate 6-digit random order number
const generateOrderNumber = () => {
  return 'MM-' + Math.floor(100000 + Math.random() * 900000).toString();
};

// Helper to generate 4-digit delivery OTP
const generateDeliveryOtp = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// @desc    Create new Minute Man order
// @route   POST /api/minuteman/orders
// @access  Private (Student)
const createOrder = async (req, res) => {
  try {
    const {
      hostelId,
      blockId,
      roomNumber,
      deliveryContact,
      items,
      paymentMode,
      paymentMethod,
      idempotencyKey,
    } = req.body;

    const result = await orderService.placeOrder({
      user: req.user,
      items,
      paymentMode: paymentMode || paymentMethod,
      idempotencyKey,
      destinationHostelId: hostelId,
      destinationBlockId: blockId,
      roomNumber,
      deliveryContact,
    });

    const statusCode = result.isIdempotentReplay ? 200 : 201;
    res.status(statusCode).json(result.order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/minuteman/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const order = await MinuteManOrder.findById(req.params.id)
      .populate('studentId', 'name email college registrationNumber')
      .populate('hostelId', 'name hostelId category')
      .populate('blockId', 'name blockId')
      .populate('inventoryLocationId', 'name locationId address')
      .populate({
        path: 'assignedPartnerId',
        select: 'studentId phone rating totalDeliveries',
        populate: { path: 'userId', select: 'name' },
      });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isStudentOwner = order.studentId._id.toString() === req.user._id.toString();
    const isAssignedPartner =
      order.assignedPartnerId &&
      order.assignedPartnerId.userId &&
      order.assignedPartnerId.userId._id.toString() === req.user._id.toString();
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user.role);

    if (!isStudentOwner && !isAssignedPartner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    const orderObj = order.toObject();

    // STRICT SECURITY REQUIREMENT: Delivery OTP must NEVER be revealed to the delivery partner
    if (!isStudentOwner && !isAdmin) {
      delete orderObj.deliveryOtp;
    }

    res.json(orderObj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current student's orders
// @route   GET /api/minuteman/orders/my-orders
// @access  Private (Student)
const getStudentOrders = async (req, res) => {
  try {
    const orders = await MinuteManOrder.find({ studentId: req.user._id })
      .populate('hostelId', 'name hostelId')
      .populate('blockId', 'name blockId')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel order (Student or Admin)
// @route   POST /api/minuteman/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    const order = await MinuteManOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isStudentOwner = order.studentId.toString() === req.user._id.toString();
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user.role);

    if (!isStudentOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }

    if (!['PLACED', 'ASSIGNMENT_PENDING', 'ACCEPTED', 'PARTNER_ASSIGNED'].includes(order.orderStatus)) {
      return res.status(400).json({
        message: `Order cannot be cancelled in '${order.orderStatus}' status. It has already progressed to preparation/delivery.`,
      });
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = 'CANCELLED';
    order.cancellationReason = req.body.reason || (isStudentOwner ? 'Cancelled by student' : 'Cancelled by administrator');

    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: 'CANCELLED',
      previousStatus,
      timestamp: new Date(),
      actorId: req.user._id,
      actorRole: isAdmin ? 'ADMIN' : 'STUDENT',
      reason: order.cancellationReason,
    });

    await order.save();

    // Cancel any pending assignment waves
    await MinuteManAssignment.updateMany(
      { orderId: order._id, status: 'PENDING' },
      { $set: { status: 'CANCELLED' } }
    );

    // Release reserved inventory back into available stock
    await inventoryService.releaseReservedStock(
      order.inventoryLocationId,
      order.items,
      order._id,
      req.user._id,
      order.cancellationReason
    );

    // Release assigned partner if any
    if (order.assignedPartnerId) {
      await MinuteManPartner.findByIdAndUpdate(order.assignedPartnerId, {
        $inc: { currentActiveOrders: -1 },
      });
      socketService.sendToPartner(order.assignedPartnerId, 'order:cancelled', {
        orderId: order._id,
        orderNumber: order.orderNumber,
      });
    }

    socketService.sendToOrder(order._id, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: 'CANCELLED',
      reason: order.cancellationReason,
    });

    socketService.sendToUser(order.studentId, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: 'CANCELLED',
      reason: order.cancellationReason,
    });

    socketService.sendToAdmins('order:cancelled', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      cancelledBy: isAdmin ? 'ADMIN' : 'STUDENT',
      reason: order.cancellationReason,
    });

    res.json({ message: 'Order cancelled successfully and reserved stock restored', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Partner verifies delivery OTP upon handover
// @route   POST /api/minuteman/partner/orders/:id/verify-otp
// @access  Private (Partner)
const verifyDeliveryOtp = async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({ message: 'Delivery OTP is required' });
    }

    const order = await MinuteManOrder.findById(req.params.id).populate('assignedPartnerId');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner || order.assignedPartnerId?._id.toString() !== partner._id.toString()) {
      return res.status(403).json({ message: 'Not authorized: You are not the assigned partner for this order' });
    }

    if (order.orderStatus !== 'OUT_FOR_DELIVERY') {
      return res.status(400).json({
        message: `Invalid state: Order must be 'OUT_FOR_DELIVERY' to complete handover (current: ${order.orderStatus})`,
      });
    }

    // Verify OTP
    if (order.deliveryOtp.trim() !== otp.toString().trim()) {
      return res.status(400).json({ message: 'Incorrect Delivery OTP. Ask the student to check their app.' });
    }

    // OTP Verified!
    const previousStatus = order.orderStatus;
    order.otpVerifiedAt = new Date();
    order.deliveredAt = new Date();
    order.orderStatus = 'DELIVERED';

    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: 'DELIVERED',
      previousStatus,
      timestamp: new Date(),
      actorId: req.user._id,
      actorRole: 'PARTNER',
      reason: 'Delivery OTP verified upon handover',
    });

    // Permanently deduct inventory from warehouse
    await inventoryService.deductStock(
      order.inventoryLocationId,
      order.items,
      order._id,
      req.user._id
    );

    // Fixed partner payout in paise (default 1500 paise = ₹15.00)
    const payoutPaise = partner.deliveryPayoutPaise || 1500;

    const existingEarning = await MinuteManEarning.findOne({ orderId: order._id });
    if (!existingEarning) {
      await MinuteManEarning.create({
        partnerId: partner._id,
        orderId: order._id,
        amount: payoutPaise,
        status: 'ACCRUED',
        payoutStatus: 'UNPAID',
      });

      // Update partner stats atomically
      partner.totalDeliveries = (partner.totalDeliveries || 0) + 1;
      partner.totalEarnings = (partner.totalEarnings || 0) + payoutPaise;
      partner.currentActiveOrders = Math.max(0, (partner.currentActiveOrders || 0) - 1);
      await partner.save();
    } else {
      partner.currentActiveOrders = Math.max(0, (partner.currentActiveOrders || 0) - 1);
      await partner.save();
    }

    // Check payment completion
    if (order.paymentStatus === 'PAID') {
      order.orderStatus = 'COMPLETED';
      order.completedAt = new Date();
      order.statusHistory.push({
        status: 'COMPLETED',
        previousStatus: 'DELIVERED',
        timestamp: new Date(),
        actorId: req.user._id,
        actorRole: 'SYSTEM',
        reason: 'Order delivered and payment settled',
      });
    }

    await order.save();

    // Broadcast status updates
    socketService.sendToOrder(order._id, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    socketService.sendToUser(order.studentId, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    socketService.sendToPartner(partner._id, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    socketService.sendToAdmins('order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    res.json({
      message: 'OTP verified successfully. Order marked DELIVERED.',
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Partner updates order progression
// @route   PUT /api/minuteman/partner/orders/:id/status
// @access  Private (Partner)
const updatePartnerOrderStatus = async (req, res) => {
  try {
    const { nextStatus, note } = req.body;
    const allowedPartnerStatuses = [
      'PACKING',
      'PREPARING',
      'READY_FOR_PICKUP',
      'READY',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
    ];

    if (!allowedPartnerStatuses.includes(nextStatus)) {
      return res.status(400).json({
        message: `Invalid progression status. Allowed: ${allowedPartnerStatuses.join(', ')}`,
      });
    }

    const order = await MinuteManOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner || order.assignedPartnerId?.toString() !== partner._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this order' });
    }

    // Valid state transitions
    const validTransitions = {
      ACCEPTED: ['PACKING', 'PREPARING', 'READY_FOR_PICKUP', 'READY', 'PICKED_UP'],
      PARTNER_ASSIGNED: ['PACKING', 'PREPARING', 'READY_FOR_PICKUP', 'READY', 'PICKED_UP'],
      PACKING: ['READY_FOR_PICKUP', 'READY', 'PICKED_UP'],
      PREPARING: ['READY_FOR_PICKUP', 'READY', 'PICKED_UP'],
      READY_FOR_PICKUP: ['PICKED_UP'],
      READY: ['PICKED_UP'],
      PICKED_UP: ['OUT_FOR_DELIVERY'],
    };

    if (!validTransitions[order.orderStatus]?.includes(nextStatus)) {
      return res.status(400).json({
        message: `Cannot transition from '${order.orderStatus}' to '${nextStatus}'`,
      });
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = nextStatus;

    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: nextStatus,
      previousStatus,
      timestamp: new Date(),
      actorId: req.user._id,
      actorRole: 'PARTNER',
      reason: note || `Partner moved status to ${nextStatus}`,
    });

    await order.save();

    socketService.sendToOrder(order._id, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: nextStatus,
    });

    socketService.sendToUser(order.studentId, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: nextStatus,
    });

    socketService.sendToAdmins('order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: nextStatus,
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getStudentOrders,
  cancelOrder,
  verifyDeliveryOtp,
  updatePartnerOrderStatus,
};
