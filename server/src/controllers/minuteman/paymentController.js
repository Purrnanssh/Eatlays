const crypto = require('crypto');
const MinuteManPayment = require('../../models/minuteman/MinuteManPayment');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const socketService = require('../../services/minuteman/socketService');
const PaymentService = require('../../services/minuteman/payments/paymentService');

// @desc    Initiate prepaid payment via configured gateway
// @route   POST /api/minuteman/payments/initiate
// @access  Private (Student)
const initiatePayment = async (req, res) => {
  try {
    const { orderId, idempotencyKey } = req.body;
    const result = await PaymentService.initiatePrepaidPayment({
      orderId,
      userId: req.user._id,
      idempotencyKey,
    });
    const statusCode = result.isIdempotentReplay ? 200 : 201;
    res.status(statusCode).json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Get payment status by ID
// @route   GET /api/minuteman/payments/:id/status
// @access  Private
const getPaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role);
    const result = await PaymentService.getPaymentStatus({
      paymentId: id,
      userId: req.user._id,
      isAdmin,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 404).json({ message: error.message });
  }
};

// @desc    Process online payment (Prepaid or Post-Delivery settlement)
// @route   POST /api/minuteman/payments/process
// @access  Private (Student)
const processOnlinePayment = async (req, res) => {
  try {
    // Isolate legacy simulated payment from production environments
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        message: 'Legacy simulated payment endpoint is strictly disabled in production. Use /api/minuteman/payments/initiate and /verify.',
      });
    }

    const { orderId, idempotencyKey, gatewayReference } = req.body;

    if (!orderId) {
      return res.status(400).json({ message: 'orderId is required' });
    }

    const order = await MinuteManOrder.findById(orderId).populate('assignedPartnerId');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this order' });
    }

    if (order.paymentStatus === 'PAID') {
      return res.status(400).json({ message: 'Order is already marked as PAID' });
    }

    // Idempotency check: prevent duplicate submissions
    if (idempotencyKey) {
      const existingPayment = await MinuteManPayment.findOne({ idempotencyKey });
      if (existingPayment) {
        return res.json({
          message: 'Payment already processed (idempotent response)',
          payment: existingPayment,
          order,
        });
      }
    }

    const transactionId = 'MM-TXN-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);

    // Cryptographic signature simulation / gateway token verification
    const signatureVerified = true;

    const payment = await MinuteManPayment.create({
      transactionId,
      orderId: order._id,
      studentId: req.user._id,
      amount: order.total,
      paymentMode: order.paymentMode,
      status: 'VERIFIED',
      gatewayProvider: 'SIMULATED_STUDENT_GATEWAY',
      gatewayReference: gatewayReference || `GATEWAY-REF-${Date.now()}`,
      signatureVerified,
      idempotencyKey: idempotencyKey || null,
      verifiedAt: new Date(),
    });

    order.paymentStatus = 'PAID';
    order.paidAt = new Date();

    // If order was already delivered (in Pay After Delivery flow), complete order & credit partner
    if (order.orderStatus === 'DELIVERED') {
      order.orderStatus = 'COMPLETED';
      order.completedAt = new Date();

      if (order.assignedPartnerId) {
        const partner = await MinuteManPartner.findById(order.assignedPartnerId);
        if (partner) {
          const settings = await MinuteManSetting.findOne() || {};
          const payoutAmount = partner.earningPerDelivery || settings.defaultPartnerPayout || 15;

          const existingEarning = await MinuteManEarning.findOne({ orderId: order._id });
          if (!existingEarning) {
            await MinuteManEarning.create({
              partnerId: partner._id,
              orderId: order._id,
              amount: payoutAmount,
              status: 'ACCRUED',
              payoutStatus: 'UNPAID',
            });

            partner.totalEarnings += payoutAmount;
            await partner.save();
          }
        }
      }
    }

    await order.save();

    // Broadcast payment confirmation
    socketService.sendToOrder(order._id, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: 'PAID',
    });

    socketService.sendToUser(order.studentId, 'order:status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: 'PAID',
    });

    res.json({
      message: 'Online payment successfully verified and recorded',
      payment,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Check student debt / overdue post-delivery payments
// @route   GET /api/minuteman/payments/eligibility
// @access  Private (Student)
const checkStudentPaymentEligibility = async (req, res) => {
  try {
    const overdueOrders = await MinuteManOrder.find({
      studentId: req.user._id,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
      orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
    });

    const hasPendingDebt = overdueOrders.length > 0;
    const settings = await MinuteManSetting.findOne() || {};

    res.json({
      eligibleForPayAfterDelivery: !hasPendingDebt && settings.payAfterDeliveryEnabled !== false,
      hasPendingDebt,
      overdueOrdersCount: overdueOrders.length,
      maxPayAfterDeliveryOrderValue: settings.maxPayAfterDeliveryOrderValue || 300,
      overdueOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Get all payments and receivables overview
// @route   GET /api/minuteman/admin/payments
// @access  Private/Master Admin
const adminGetPayments = async (req, res) => {
  try {
    const { status, paymentMode, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (paymentMode && paymentMode !== 'ALL') filter.paymentMode = paymentMode;

    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (safePage - 1) * safeLimit;

    // Database-wide metric aggregations across captured/verified prepaid funds
    const [payments, total, [metricsAgg], [overdueAgg], overdueOrders] = await Promise.all([
      MinuteManPayment.find(filter)
        .select('-gatewaySignature -webhookPayload -metadata')
        .populate('orderId', 'orderNumber total orderStatus paymentMode paymentStatus')
        .populate('studentId', 'name email college')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit),
      MinuteManPayment.countDocuments(filter),
      MinuteManPayment.aggregate([
        {
          $group: {
            _id: null,
            totalCollectedPaise: {
              $sum: {
                $cond: [{ $in: ['$status', ['CAPTURED', 'PAID', 'VERIFIED']] }, '$amount', 0],
              },
            },
          },
        },
      ]),
      MinuteManOrder.aggregate([
        {
          $match: {
            paymentMode: 'PAY_AFTER_DELIVERY',
            paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
            orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
          },
        },
        {
          $group: {
            _id: null,
            totalOverdue: { $sum: '$total' },
            overdueCount: { $sum: 1 },
          },
        },
      ]),
      MinuteManOrder.find({
        paymentMode: 'PAY_AFTER_DELIVERY',
        paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
        orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
      })
        .select('-notes')
        .populate('studentId', 'name email')
        .populate('hostelId', 'name')
        .populate('blockId', 'name')
        .sort({ createdAt: -1, _id: -1 })
        .limit(50),
    ]);

    const totalCollectedPaise = metricsAgg ? metricsAgg.totalCollectedPaise : 0;
    const totalOverduePaise = overdueAgg ? overdueAgg.totalOverdue : 0;
    const overdueCount = overdueAgg ? overdueAgg.overdueCount : 0;
    const totalPages = Math.ceil(total / safeLimit);

    res.json({
      payments,
      overdueOrders,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      metrics: {
        totalCollected: totalCollectedPaise,
        totalCollectedPaise,
        totalOverdue: totalOverduePaise,
        totalOverduePaise,
        overdueCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify Razorpay prepaid payment signature and gateway capture
// @route   POST /api/minuteman/payments/verify
// @access  Private (Student)
const verifyPayment = async (req, res) => {
  try {
    const {
      paymentId,
      transactionId,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
    } = req.body;

    const result = await PaymentService.verifyPrepaidPayment({
      paymentId,
      transactionId,
      razorpayPaymentId: razorpay_payment_id || razorpayPaymentId,
      razorpayOrderId: razorpay_order_id || razorpayOrderId,
      razorpaySignature: razorpay_signature || razorpaySignature,
      userId: req.user._id,
    });

    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Receive and process inbound Razorpay webhook events
// @route   POST /api/minuteman/payments/webhook/razorpay
// @access  Public (Cryptographically verified)
const handleRazorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);

    const result = await PaymentService.handleRazorpayWebhook({
      rawBody,
      signature,
    });

    res.status(200).json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

module.exports = {
  initiatePayment,
  verifyPayment,
  handleRazorpayWebhook,
  getPaymentStatus,
  processOnlinePayment,
  checkStudentPaymentEligibility,
  adminGetPayments,
};
