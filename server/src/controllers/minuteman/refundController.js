const RefundService = require('../../services/minuteman/payments/refundService');

/**
 * EatLays Minute Man - Refund Controller
 * Handles student refund requests and administrative approvals & processing.
 */

// POST /api/minuteman/refunds/request OR /api/minuteman/admin/refunds/request
exports.requestRefund = async (req, res) => {
  try {
    const { orderId, paymentId, amountPaise, reason, idempotencyKey } = req.body;
    const initiatedBy = req.user._id;
    const initiatedByRole = ['ADMIN', 'MASTER_ADMIN'].includes(req.user.role) ? 'ADMIN' : 'STUDENT';

    if (!amountPaise || !Number.isInteger(Number(amountPaise)) || Number(amountPaise) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'amountPaise must be a positive integer in paise',
      });
    }

    if (!orderId && !paymentId) {
      return res.status(400).json({
        success: false,
        message: 'Either orderId or paymentId is required',
      });
    }

    const result = await RefundService.requestRefund({
      orderId,
      paymentId,
      amountPaise: Number(amountPaise),
      reason,
      idempotencyKey,
      initiatedBy,
      initiatedByRole,
    });

    return res.status(result.isIdempotentReplay ? 200 : 201).json(result);
  } catch (err) {
    console.error('requestRefund error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// POST /api/minuteman/admin/refunds/:id/approve
exports.approveRefund = async (req, res) => {
  try {
    const refundId = req.params.id;
    const { approvalNotes } = req.body;
    const adminUserId = req.user._id;

    const result = await RefundService.approveRefund({
      refundId,
      adminUserId,
      approvalNotes,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('approveRefund error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// POST /api/minuteman/admin/refunds/:id/reject
exports.rejectRefund = async (req, res) => {
  try {
    const refundId = req.params.id;
    const { rejectionReason } = req.body;
    const adminUserId = req.user._id;

    const result = await RefundService.rejectRefund({
      refundId,
      adminUserId,
      rejectionReason,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('rejectRefund error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// POST /api/minuteman/admin/refunds/:id/process
exports.processRefund = async (req, res) => {
  try {
    const refundId = req.params.id;
    const { refundMethod, recipientReference, notes } = req.body;
    const adminUserId = req.user._id;

    const MinuteManRefund = require('../../models/minuteman/MinuteManRefund');
    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      return res.status(404).json({ success: false, message: 'Refund record not found' });
    }

    const method = refundMethod || refund.refundMethod;

    if (['CASH', 'UPI_DIRECT', 'MANUAL'].includes(method)) {
      const result = await RefundService.recordManualRefund({
        refundId,
        adminUserId,
        recipientReference,
        notes,
      });
      return res.status(200).json(result);
    } else {
      const result = await RefundService.processGatewayRefund({
        refundId,
        adminUserId,
      });
      return res.status(result.success ? 200 : 400).json(result);
    }
  } catch (err) {
    console.error('processRefund error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/admin/refunds
exports.getAdminRefunds = async (req, res) => {
  try {
    const MinuteManRefund = require('../../models/minuteman/MinuteManRefund');
    const { status, refundMethod, refundChannel, channel, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status && status !== 'ALL') filter.refundStatus = status;
    if (refundMethod && refundMethod !== 'ALL') filter.refundMethod = refundMethod;

    const targetChannel = refundChannel || channel;
    if (targetChannel && targetChannel !== 'ALL') {
      if (targetChannel === 'OFFLINE') {
        filter.collectionId = { $exists: true, $ne: null };
        filter.paymentId = null;
      } else if (targetChannel === 'PREPAID') {
        filter.paymentId = { $exists: true, $ne: null };
        filter.collectionId = null;
      } else if (targetChannel === 'UNRESOLVED') {
        filter.collectionId = null;
        filter.paymentId = null;
      } else if (targetChannel === 'CONFLICTING') {
        filter.collectionId = { $exists: true, $ne: null };
        filter.paymentId = { $exists: true, $ne: null };
      }
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [refunds, total] = await Promise.all([
      MinuteManRefund.find(filter)
        .populate('orderId', 'orderNumber orderStatus paymentStatus total')
        .populate('studentId', 'name email')
        .populate('initiatedBy', 'name role')
        .populate('approvedBy', 'name role')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit),
      MinuteManRefund.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / safeLimit);

    return res.status(200).json({
      success: true,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      refunds,
    });
  } catch (err) {
    console.error('getAdminRefunds error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/admin/refunds/:id
exports.getRefundById = async (req, res) => {
  try {
    const MinuteManRefund = require('../../models/minuteman/MinuteManRefund');
    const id = req.params.id;

    const refund = typeof id === 'string' && id.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId: id })
      : await MinuteManRefund.findById(id);

    if (!refund) {
      return res.status(404).json({ success: false, message: 'Refund not found' });
    }

    return res.status(200).json({ success: true, refund });
  } catch (err) {
    console.error('getRefundById error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/refunds/order/:orderId
exports.getOrderRefunds = async (req, res) => {
  try {
    const { orderId } = req.params;
    const studentId = req.user._id;
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role);

    if (!isAdmin) {
      const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
      const order = await MinuteManOrder.findById(orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      if (order.studentId.toString() !== studentId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized: You can only inspect refund history for your own orders',
        });
      }
    }

    const result = await RefundService.getRefundHistory({
      orderId,
      studentId,
      isAdmin,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('getOrderRefunds error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};
