const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');
const MinuteManPayment = require('../../models/minuteman/MinuteManPayment');
const MinuteManAssignment = require('../../models/minuteman/MinuteManAssignment');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const allocationEngine = require('../../services/minuteman/allocationEngine');
const inventoryService = require('../../services/minuteman/inventoryService');

// @desc    Get complete Minute Man Admin Overview metrics
// @route   GET /api/minuteman/admin/overview
// @access  Private/Admin
const getAdminOverview = async (req, res) => {
  try {
    const totalOrders = await MinuteManOrder.countDocuments();
    
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaysOrders = await MinuteManOrder.countDocuments({ createdAt: { $gte: startOfToday } });
    
    const pendingOrders = await MinuteManOrder.countDocuments({ orderStatus: 'PLACED' });
    const activeDeliveries = await MinuteManOrder.countDocuments({
      orderStatus: { $in: ['ACCEPTED', 'PACKING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'] },
    });
    const completedDeliveries = await MinuteManOrder.countDocuments({ orderStatus: { $in: ['DELIVERED', 'COMPLETED'] } });
    const cancelledOrders = await MinuteManOrder.countDocuments({ orderStatus: 'CANCELLED' });

    // Sales GMV
    const paidOrders = await MinuteManOrder.find({ paymentStatus: 'PAID' });
    const totalSales = paidOrders.reduce((sum, ord) => sum + (ord.total || 0), 0);

    // Inventory value & low stock count
    const inventories = await MinuteManInventory.find().populate('productId', 'sellingPrice purchaseCost lowStockThreshold');
    let inventoryValue = 0;
    let lowStockCount = 0;

    inventories.forEach((inv) => {
      if (inv.productId) {
        inventoryValue += (inv.currentStock || 0) * (inv.productId.purchaseCost || 0);
        const available = Math.max(0, (inv.currentStock || 0) - (inv.reservedStock || 0));
        if (available <= inv.productId.lowStockThreshold) {
          lowStockCount++;
        }
      }
    });

    // Partner metrics
    const activePartners = await MinuteManPartner.countDocuments({ verificationStatus: 'APPROVED', isOnline: true });
    const pendingPartnerApplications = await MinuteManPartner.countDocuments({ verificationStatus: 'PENDING' });

    // Pending payouts
    const unpaidEarnings = await MinuteManEarning.find({ payoutStatus: 'UNPAID' });
    const pendingPayoutAmount = unpaidEarnings.reduce((sum, e) => sum + e.amount, 0);

    // Overdue post-delivery payments
    const overdueOrders = await MinuteManOrder.find({
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
      orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
    });
    const overdueAmount = overdueOrders.reduce((sum, o) => sum + (o.total || 0), 0);

    res.json({
      totalOrders,
      todaysOrders,
      pendingOrders,
      activeDeliveries,
      completedDeliveries,
      cancelledOrders,
      totalSales,
      inventoryValue,
      lowStockCount,
      activePartners,
      pendingPartnerApplications,
      pendingPayoutCount: unpaidEarnings.length,
      pendingPayoutAmount,
      overduePaymentCount: overdueOrders.length,
      overduePaymentAmount: overdueAmount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all Minute Man orders with filters
// @route   GET /api/minuteman/admin/orders
// @access  Private/Admin
const adminGetOrders = async (req, res) => {
  try {
    const { hostelId, blockId, orderStatus, paymentStatus, search, limit = 100 } = req.query;
    const filter = {};
    if (hostelId) filter.hostelId = hostelId;
    if (blockId) filter.blockId = blockId;
    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { roomNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const orders = await MinuteManOrder.find(filter)
      .populate('studentId', 'name email college registrationNumber')
      .populate('hostelId', 'name hostelId category')
      .populate('blockId', 'name blockId')
      .populate('inventoryLocationId', 'name locationId address')
      .populate({
        path: 'assignedPartnerId',
        select: 'studentId phone rating totalDeliveries',
        populate: { path: 'userId', select: 'name' },
      })
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Get single order details with full history
// @route   GET /api/minuteman/admin/orders/:id
// @access  Private/Admin
const adminGetOrderDetails = async (req, res) => {
  try {
    const order = await MinuteManOrder.findById(req.params.id)
      .populate('studentId', 'name email college registrationNumber phone')
      .populate('hostelId', 'name hostelId category')
      .populate('blockId', 'name blockId')
      .populate('inventoryLocationId', 'name locationId address')
      .populate({
        path: 'assignedPartnerId',
        select: 'studentId phone rating totalDeliveries currentActiveOrders',
        populate: { path: 'userId', select: 'name email' },
      });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const assignments = await MinuteManAssignment.find({ orderId: order._id })
      .populate('targetedPartnerIds', 'studentId phone')
      .populate('acceptedByPartnerId', 'studentId phone')
      .sort({ createdAt: -1 });

    res.json({ order, assignments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Manually assign partner to an order
// @route   POST /api/minuteman/admin/orders/:id/assign
// @access  Private/Admin
const adminAssignOrder = async (req, res) => {
  try {
    const { partnerId } = req.body;
    if (!partnerId) {
      return res.status(400).json({ message: 'partnerId is required' });
    }

    const order = await allocationEngine.adminManualAssign(req.params.id, partnerId, req.user._id);
    res.json({ message: 'Partner assigned successfully', order });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Cancel an order and restore stock
// @route   POST /api/minuteman/admin/orders/:id/cancel
// @access  Private/Admin
const adminCancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await MinuteManOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (['DELIVERED', 'COMPLETED'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Cannot cancel an order that has already been delivered' });
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = 'CANCELLED';
    order.cancellationReason = reason || 'Admin administrative cancellation';
    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: 'CANCELLED',
      previousStatus,
      timestamp: new Date(),
      actorId: req.user._id,
      actorRole: 'ADMIN',
      reason: order.cancellationReason,
    });
    await order.save();

    await MinuteManAssignment.updateMany(
      { orderId: order._id, status: 'PENDING' },
      { $set: { status: 'CANCELLED' } }
    );

    // Release reserved inventory
    await inventoryService.releaseReservedStock(
      order.inventoryLocationId,
      order.items,
      order._id,
      req.user._id,
      order.cancellationReason
    );

    // Release partner if assigned
    if (order.assignedPartnerId) {
      await MinuteManPartner.findByIdAndUpdate(order.assignedPartnerId, {
        $inc: { currentActiveOrders: -1 },
      });
    }

    res.json({ message: 'Order cancelled and inventory restored', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Get all allocation assignment records
// @route   GET /api/minuteman/admin/assignments
// @access  Private/Admin
const adminGetAssignments = async (req, res) => {
  try {
    const { orderId, limit = 50 } = req.query;
    const filter = {};
    if (orderId) filter.orderId = orderId;

    const assignments = await MinuteManAssignment.find(filter)
      .populate('orderId', 'orderNumber total hostelId blockId orderStatus')
      .populate({
        path: 'acceptedByPartnerId',
        select: 'studentId phone',
        populate: { path: 'userId', select: 'name' },
      })
      .populate({
        path: 'targetedPartnerIds',
        select: 'studentId phone primaryBlockId',
        populate: { path: 'userId', select: 'name' },
      })
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Get Minute Man settings
// @route   GET /api/minuteman/admin/settings
// @access  Private/Admin
const adminGetSettings = async (req, res) => {
  try {
    let settings = await MinuteManSetting.findOne();
    if (!settings) {
      settings = await MinuteManSetting.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Update Minute Man settings
// @route   PUT /api/minuteman/admin/settings
// @access  Private/Admin
const adminUpdateSettings = async (req, res) => {
  try {
    let settings = await MinuteManSetting.findOne();
    if (!settings) {
      settings = new MinuteManSetting();
    }

    const {
      isServiceEnabled,
      defaultDeliveryFee,
      defaultPartnerPayout,
      primaryAcceptanceWindowSeconds,
      fallbackAcceptanceWindowSeconds,
      maxActiveOrdersPerPartner,
      payAfterDeliveryEnabled,
      maxPayAfterDeliveryOrderValue,
      maxOverdueAllowed,
      maintenanceMode,
    } = req.body;

    if (isServiceEnabled !== undefined) settings.isServiceEnabled = isServiceEnabled;
    if (defaultDeliveryFee !== undefined) settings.defaultDeliveryFee = Number(defaultDeliveryFee);
    if (defaultPartnerPayout !== undefined) settings.defaultPartnerPayout = Number(defaultPartnerPayout);
    if (primaryAcceptanceWindowSeconds !== undefined) settings.primaryAcceptanceWindowSeconds = Number(primaryAcceptanceWindowSeconds);
    if (fallbackAcceptanceWindowSeconds !== undefined) settings.fallbackAcceptanceWindowSeconds = Number(fallbackAcceptanceWindowSeconds);
    if (maxActiveOrdersPerPartner !== undefined) settings.maxActiveOrdersPerPartner = Number(maxActiveOrdersPerPartner);
    if (payAfterDeliveryEnabled !== undefined) settings.payAfterDeliveryEnabled = payAfterDeliveryEnabled;
    if (maxPayAfterDeliveryOrderValue !== undefined) settings.maxPayAfterDeliveryOrderValue = Number(maxPayAfterDeliveryOrderValue);
    if (maxOverdueAllowed !== undefined) settings.maxOverdueAllowed = Number(maxOverdueAllowed);
    if (maintenanceMode !== undefined) settings.maintenanceMode = maintenanceMode;

    const updated = await settings.save();
    res.json({ message: 'Settings updated successfully', settings: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAdminOverview,
  adminGetOrders,
  adminGetOrderDetails,
  adminAssignOrder,
  adminCancelOrder,
  adminGetAssignments,
  adminGetSettings,
  adminUpdateSettings,
};
