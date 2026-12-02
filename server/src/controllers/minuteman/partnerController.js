const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');
const MinuteManNotification = require('../../models/minuteman/MinuteManNotification');
const MinuteManAssignment = require('../../models/minuteman/MinuteManAssignment');
const partnerService = require('../../services/minuteman/partnerService');
const allocationEngine = require('../../services/minuteman/allocationEngine');
const { checkPartnerEligibility } = require('../../services/minuteman/partnerEligibilityService');

// @desc    Apply to become a delivery partner (Student / Residential resident)
// @route   POST /api/minuteman/partner/apply
// @access  Private (Student / Campus resident)
const applyForPartner = async (req, res) => {
  try {
    const partner = await partnerService.submitApplication(req.user, req.body);
    res.status(201).json({
      message: 'Partner application submitted successfully. Awaiting Master Admin approval.',
      partner,
    });
  } catch (error) {
    const status = error.message.includes('already have a delivery partner profile')
      ? 400
      : error.message.includes('not eligible') || error.message.includes('cannot be assigned')
      ? 400
      : 400;
    res.status(status).json({ message: error.message });
  }
};

// @desc    Get current user's partner application status
// @route   GET /api/minuteman/partner/application-status
// @access  Private
const getApplicationStatus = async (req, res) => {
  try {
    const status = await partnerService.getApplicationStatus(req.user._id);
    res.json(status);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user's partner profile
// @route   GET /api/minuteman/partner/profile
// @access  Private
const getPartnerProfile = async (req, res) => {
  try {
    const partner = await partnerService.getPartnerProfile(req.user._id);
    if (!partner) {
      return res.status(404).json({ message: 'No delivery partner account found for this user' });
    }
    res.json(partner);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update permitted profile fields (e.g., phone)
// @route   PUT /api/minuteman/partner/profile
// @access  Private (Partner)
const updatePartnerProfile = async (req, res) => {
  try {
    const partner = await partnerService.updatePartnerProfile(req.user._id, req.body);
    res.json({
      message: 'Partner profile updated successfully',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Toggle online/offline status
// @route   POST /api/minuteman/partner/toggle-status
// @route   POST /api/minuteman/partner/availability
// @access  Private (Partner)
const toggleAvailability = async (req, res) => {
  try {
    const { isOnline } = req.body;
    const partner = await partnerService.setAvailability(req.user._id, isOnline);
    res.json({
      message: `Partner is now ${partner.isOnline ? 'ONLINE' : 'OFFLINE'}`,
      isOnline: partner.isOnline,
      lastAvailabilityChangeAt: partner.lastAvailabilityChangeAt,
      partner,
    });
  } catch (error) {
    const status =
      error.message.includes('Cannot go online') ||
      error.message.includes('not approved') ||
      error.message.includes('suspended') ||
      error.message.includes('deactivated')
        ? 403
        : 400;
    res.status(status).json({ message: error.message });
  }
};

// @desc    Request account deactivation
// @route   POST /api/minuteman/partner/deactivate
// @access  Private (Partner)
const requestDeactivation = async (req, res) => {
  try {
    const { reason } = req.body;
    const partner = await partnerService.requestDeactivation(req.user._id, reason);
    res.json({
      message: 'Deactivation request submitted. Account set offline.',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Check live partner eligibility (Diagnostic / Self-check)
// @route   GET /api/minuteman/partner/eligibility
// @access  Private (Partner)
const checkOwnEligibility = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }
    const result = await checkPartnerEligibility(partner);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get partner's active assigned orders
// @route   GET /api/minuteman/partner/orders/active
// @access  Private (Partner)
const getAssignedOrders = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }

    const orders = await MinuteManOrder.find({
      assignedPartnerId: partner._id,
      orderStatus: {
        $in: ['ACCEPTED', 'PACKING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'],
      },
    })
      .populate('studentId', 'name email')
      .populate('hostelId', 'name hostelId')
      .populate('blockId', 'name blockId')
      .populate('inventoryLocationId', 'name locationId address')
      .sort({ createdAt: -1 });

    const safeOrders = orders.map((o) => {
      const obj = o.toObject();
      delete obj.deliveryOtp;
      return obj;
    });

    res.json(safeOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get partner's delivery history & earnings
// @route   GET /api/minuteman/partner/orders/history
// @access  Private (Partner)
const getDeliveryHistory = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }

    const orders = await MinuteManOrder.find({
      assignedPartnerId: partner._id,
      orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
    })
      .populate('hostelId', 'name')
      .populate('blockId', 'name')
      .sort({ deliveredAt: -1, createdAt: -1 })
      .limit(50);

    const earnings = await MinuteManEarning.find({ partnerId: partner._id }).sort({ createdAt: -1 });

    res.json({
      orders,
      earnings,
      stats: {
        totalDeliveries: partner.totalDeliveries,
        totalEarnings: partner.totalEarnings,
        paidEarnings: partner.paidEarnings,
        unpaidEarnings: partner.totalEarnings - partner.paidEarnings,
        rating: partner.rating,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get available orders in active assignment wave for this partner
// @route   GET /api/minuteman/partner/orders/available
// @access  Private (Partner)
const getAvailableOrders = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }

    if (!partner.isOnline || partner.verificationStatus !== 'APPROVED') {
      return res.json([]);
    }

    const now = new Date();
    const activeAssignments = await MinuteManAssignment.find({
      status: 'PENDING',
      waveExpiresAt: { $gt: now },
      targetedPartnerIds: partner._id,
    }).populate({
      path: 'orderId',
      populate: [
        { path: 'hostelId', select: 'name hostelId' },
        { path: 'blockId', select: 'name blockId' },
      ],
    });

    const available = [];
    for (const a of activeAssignments) {
      if (!a.orderId) continue;
      const alreadyRejected = a.rejectedByPartnerIds.some(
        (r) => r.partnerId && r.partnerId.toString() === partner._id.toString()
      );
      if (alreadyRejected) continue;

      const ordObj = a.orderId.toObject();
      delete ordObj.deliveryOtp; // Strict security: Never expose OTP to delivery partner

      const secondsRemaining = Math.max(0, Math.round((new Date(a.waveExpiresAt) - now) / 1000));

      available.push({
        assignmentId: a._id,
        order: ordObj,
        attemptWave: a.attemptWave,
        waveExpiresAt: a.waveExpiresAt,
        secondsRemaining,
      });
    }

    res.json(available);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept order allocation request (Atomic concurrency safe)
// @route   POST /api/minuteman/partner/orders/:id/accept
// @access  Private (Partner)
const acceptAssignment = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }

    const updatedOrder = await allocationEngine.handlePartnerAccept(req.params.id, partner._id);

    const ordObj = updatedOrder.toObject();
    delete ordObj.deliveryOtp; // Strict security

    res.json({
      message: 'Order accepted successfully! Proceed to pickup.',
      order: ordObj,
    });
  } catch (error) {
    const status = error.message.includes('already been accepted') || error.message.includes('expired')
      ? 409
      : 400;
    res.status(status).json({ message: error.message });
  }
};

// @desc    Reject order allocation request
// @route   POST /api/minuteman/partner/orders/:id/reject
// @access  Private (Partner)
const rejectAssignment = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner profile not found' });
    }

    const result = await allocationEngine.handlePartnerReject(
      req.params.id,
      partner._id,
      req.body.reason || 'Busy / Capacity limit'
    );

    res.json({
      message: 'Order allocation rejected',
      result,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get partner persistent notifications
// @route   GET /api/minuteman/partner/notifications
// @access  Private (Partner)
const getPartnerNotifications = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Partner not found' });
    }

    const notifications = await MinuteManNotification.find({
      recipientPartnerId: partner._id,
    })
      .sort({ createdAt: -1 })
      .limit(30);

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------------- ADMIN CONTROLLERS ----------------

// @desc    Admin: Get all delivery partners with filtering
// @route   GET /api/minuteman/admin/partners
// @access  Private/Admin
const adminGetAllPartners = async (req, res) => {
  try {
    const partners = await partnerService.adminListPartners(req.query);
    res.json(partners);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Get partner details
// @route   GET /api/minuteman/admin/partners/:id
// @access  Private/Admin
const adminGetPartnerDetails = async (req, res) => {
  try {
    const partner = await partnerService.adminGetPartnerDetails(req.params.id);
    res.json(partner);
  } catch (error) {
    res.status(error.message === 'Partner not found' ? 404 : 400).json({ message: error.message });
  }
};

// @desc    Admin: Approve partner application
// @route   POST /api/minuteman/admin/partners/:id/approve
// @access  Private/Admin
const adminApprovePartner = async (req, res) => {
  try {
    const partner = await partnerService.adminApprovePartner(req.params.id, req.user._id, req.body);
    res.json({
      message: 'Partner approved successfully',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Reject partner application with mandatory reason
// @route   POST /api/minuteman/admin/partners/:id/reject
// @access  Private/Admin
const adminRejectPartner = async (req, res) => {
  try {
    const { rejectionReason, reason } = req.body;
    const finalReason = rejectionReason || reason;
    const partner = await partnerService.adminRejectPartner(req.params.id, req.user._id, finalReason);
    res.json({
      message: 'Partner application rejected',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Suspend delivery partner
// @route   POST /api/minuteman/admin/partners/:id/suspend
// @access  Private/Admin
const adminSuspendPartner = async (req, res) => {
  try {
    const { suspensionReason, reason } = req.body;
    const partner = await partnerService.adminSuspendPartner(req.params.id, req.user._id, suspensionReason || reason);
    res.json({
      message: 'Partner suspended and set offline',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Reactivate suspended partner
// @route   POST /api/minuteman/admin/partners/:id/reactivate
// @access  Private/Admin
const adminReactivatePartner = async (req, res) => {
  try {
    const partner = await partnerService.adminReactivatePartner(req.params.id, req.user._id);
    res.json({
      message: 'Partner reactivated successfully',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Change partner hostel and block assignment
// @route   PUT /api/minuteman/admin/partners/:id/assignment
// @access  Private/Admin
const adminChangeAssignment = async (req, res) => {
  try {
    const partner = await partnerService.adminChangeAssignment(req.params.id, req.user._id, req.body);
    res.json({
      message: 'Partner residential assignment updated',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: Configure partner capacity, payout in paise, or active status
// @route   PUT /api/minuteman/admin/partners/:id/config
// @access  Private/Admin
const adminConfigurePartner = async (req, res) => {
  try {
    const partner = await partnerService.adminConfigurePartner(req.params.id, req.user._id, req.body);
    res.json({
      message: 'Partner operational settings updated',
      partner,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Admin: General Review / Update route (Backward compatibility for existing UI)
// @route   PUT /api/minuteman/admin/partners/:id/review
// @access  Private/Admin
const adminReviewPartner = async (req, res) => {
  try {
    const { verificationStatus, rejectionReason, suspensionReason, deliveryPayoutPaise, earningPerDelivery, maxActiveOrders, hostelId, primaryBlockId } =
      req.body;

    let partner;
    if (verificationStatus === 'APPROVED') {
      partner = await partnerService.adminApprovePartner(req.params.id, req.user._id, {
        deliveryPayoutPaise,
        maxActiveOrders,
      });
    } else if (verificationStatus === 'REJECTED') {
      partner = await partnerService.adminRejectPartner(req.params.id, req.user._id, rejectionReason || 'Application rejected');
    } else if (verificationStatus === 'SUSPENDED') {
      partner = await partnerService.adminSuspendPartner(req.params.id, req.user._id, suspensionReason || 'Administrative suspension');
    } else {
      partner = await MinuteManPartner.findById(req.params.id);
      if (!partner) return res.status(404).json({ message: 'Partner not found' });
    }

    // Additional configuration overrides
    if (earningPerDelivery !== undefined || deliveryPayoutPaise !== undefined || maxActiveOrders !== undefined) {
      partner = await partnerService.adminConfigurePartner(req.params.id, req.user._id, {
        earningPerDelivery,
        deliveryPayoutPaise,
        maxActiveOrders,
      });
    }

    if (hostelId && primaryBlockId) {
      partner = await partnerService.adminChangeAssignment(req.params.id, req.user._id, {
        hostelId,
        primaryBlockId,
      });
    }

    res.json(partner);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Preserved for earnings queries
const adminGetEarnings = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (safePage - 1) * safeLimit;

    // Database-wide aggregation for metrics with mutually exclusive partition bucketing
    const [earnings, total, [metricsResult]] = await Promise.all([
      MinuteManEarning.find()
        .populate('partnerId', 'fullName studentId')
        .populate('orderId', 'orderNumber orderStatus deliveredAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit),
      MinuteManEarning.countDocuments(),
      MinuteManEarning.aggregate([
        {
          $group: {
            _id: null,
            // 1. Paid: SETTLED and PAID
            totalPaidPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'SETTLED'] },
                      { $eq: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            paidCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'SETTLED'] },
                      { $eq: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 2. Eligible: ELIGIBLE and not PAID
            totalEligiblePaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ELIGIBLE'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            eligibleCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ELIGIBLE'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 3. Allocated: ALLOCATED and not PAID
            totalAllocatedPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ALLOCATED'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            allocatedCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ALLOCATED'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 4. Held Liabilities: ON_HOLD and not PAID
            totalHeldPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ON_HOLD'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            heldCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'ON_HOLD'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 5. Pending: PENDING and not PAID
            totalPendingPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'PENDING'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            pendingCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'PENDING'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 6. Reversed: REVERSED and not PAID
            totalReversedPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'REVERSED'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  { $ifNull: ['$amountPaise', '$amount'] },
                  0,
                ],
              },
            },
            reversedCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$earningStatus', 'REVERSED'] },
                      { $ne: ['$payoutStatus', 'PAID'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            // 7. Inconsistent: All other combinations (conflicting states, unknown statuses)
            totalInconsistentPaise: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      {
                        $and: [
                          { $eq: ['$payoutStatus', 'PAID'] },
                          { $ne: ['$earningStatus', 'SETTLED'] },
                        ],
                      },
                      {
                        $and: [
                          { $eq: ['$earningStatus', 'SETTLED'] },
                          { $ne: ['$payoutStatus', 'PAID'] },
                        ],
                      },
                      {
                        $not: {
                          $in: [
                            '$earningStatus',
                            ['PENDING', 'ELIGIBLE', 'ALLOCATED', 'SETTLED', 'ON_HOLD', 'REVERSED'],
                          ],
                        },
                      },
                      {
                        $not: {
                          $in: ['$payoutStatus', ['UNPAID', 'PROCESSING', 'PAID']],
                        },
                      },
                    ],
                  },
                  { $ifNull: ['$amountPaise', { $ifNull: ['$amount', 0] }] },
                  0,
                ],
              },
            },
            inconsistentCount: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      {
                        $and: [
                          { $eq: ['$payoutStatus', 'PAID'] },
                          { $ne: ['$earningStatus', 'SETTLED'] },
                        ],
                      },
                      {
                        $and: [
                          { $eq: ['$earningStatus', 'SETTLED'] },
                          { $ne: ['$payoutStatus', 'PAID'] },
                        ],
                      },
                      {
                        $not: {
                          $in: [
                            '$earningStatus',
                            ['PENDING', 'ELIGIBLE', 'ALLOCATED', 'SETTLED', 'ON_HOLD', 'REVERSED'],
                          ],
                        },
                      },
                      {
                        $not: {
                          $in: ['$payoutStatus', ['UNPAID', 'PROCESSING', 'PAID']],
                        },
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const totalPaidPaise = metricsResult ? metricsResult.totalPaidPaise : 0;
    const paidCount = metricsResult ? metricsResult.paidCount : 0;
    const totalEligiblePaise = metricsResult ? metricsResult.totalEligiblePaise : 0;
    const eligibleCount = metricsResult ? metricsResult.eligibleCount : 0;
    const totalAllocatedPaise = metricsResult ? metricsResult.totalAllocatedPaise : 0;
    const allocatedCount = metricsResult ? metricsResult.allocatedCount : 0;
    const totalHeldPaise = metricsResult ? metricsResult.totalHeldPaise : 0;
    const heldCount = metricsResult ? metricsResult.heldCount : 0;
    const totalPendingPaise = metricsResult ? metricsResult.totalPendingPaise : 0;
    const pendingCount = metricsResult ? metricsResult.pendingCount : 0;
    const totalReversedPaise = metricsResult ? metricsResult.totalReversedPaise : 0;
    const reversedCount = metricsResult ? metricsResult.reversedCount : 0;
    const totalInconsistentPaise = metricsResult ? metricsResult.totalInconsistentPaise : 0;
    const inconsistentCount = metricsResult ? metricsResult.inconsistentCount : 0;

    // Mutually exclusive total accrued represents active settlement liability: ELIGIBLE + ALLOCATED
    const totalAccruedPaise = totalEligiblePaise + totalAllocatedPaise;
    const pendingPayoutCount = eligibleCount + allocatedCount;
    const totalPages = Math.ceil(total / safeLimit);

    res.json({
      earnings,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      metrics: {
        totalAccrued: totalAccruedPaise / 100, // INR
        totalAccruedPaise,
        totalPaid: totalPaidPaise / 100,
        totalPaidPaise,
        totalEligible: totalEligiblePaise / 100,
        totalEligiblePaise,
        totalAllocated: totalAllocatedPaise / 100,
        totalAllocatedPaise,
        totalHeld: totalHeldPaise / 100,
        totalHeldPaise,
        totalPending: totalPendingPaise / 100,
        totalPendingPaise,
        totalReversed: totalReversedPaise / 100,
        totalReversedPaise,
        totalInconsistent: totalInconsistentPaise / 100,
        totalInconsistentPaise,
        paidCount,
        eligibleCount,
        allocatedCount,
        heldCount,
        pendingCount,
        reversedCount,
        inconsistentCount,
        pendingPayoutCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const adminProcessPayout = async (req, res) => {
  return res.status(400).json({
    success: false,
    deprecated: true,
    message:
      'Direct unbatched payout is deprecated. All partner payouts must be disbursed through approved weekly settlement batches via POST /api/minuteman/admin/settlements/:batchId/record-payout to ensure audit integrity and counter consistency.',
    redirectEndpoint: '/api/minuteman/admin/settlements',
  });
};

module.exports = {
  applyForPartner,
  getApplicationStatus,
  getPartnerProfile,
  updatePartnerProfile,
  toggleAvailability,
  requestDeactivation,
  checkOwnEligibility,
  getAssignedOrders,
  getDeliveryHistory,
  getAvailableOrders,
  acceptAssignment,
  rejectAssignment,
  getPartnerNotifications,
  adminGetAllPartners,
  adminGetPartnerDetails,
  adminApprovePartner,
  adminRejectPartner,
  adminSuspendPartner,
  adminReactivatePartner,
  adminChangeAssignment,
  adminConfigurePartner,
  adminReviewPartner,
  adminGetEarnings,
  adminProcessPayout,
};
