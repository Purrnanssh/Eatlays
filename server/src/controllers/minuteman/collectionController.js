const CollectionService = require('../../services/minuteman/payments/collectionService');
const MinuteManCollection = require('../../models/minuteman/MinuteManCollection');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');

// @desc    Get outstanding collection amount for an order
// @route   GET /api/minuteman/collections/amount/:orderId
// @access  Private (Partner, Student Owner, Admin, Master Admin)
const getCollectionAmount = async (req, res) => {
  try {
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role);
    if (!isAdmin) {
      const order = await MinuteManOrder.findById(req.params.orderId).select('studentId assignedPartnerId');
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
      const isStudentOwner = order.studentId?.toString() === req.user._id.toString();
      let isAssignedPartner = false;
      if (!isStudentOwner) {
        const partner = await MinuteManPartner.findOne({ userId: req.user._id }).select('_id');
        isAssignedPartner = Boolean(
          partner &&
          order.assignedPartnerId &&
          order.assignedPartnerId.toString() === partner._id.toString()
        );
      }
      if (!isStudentOwner && !isAssignedPartner) {
        return res.status(403).json({ message: 'Not authorized to view collection amount for this order' });
      }
    }

    const result = await CollectionService.getCollectionAmount(req.params.orderId);
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Partner submits cash or direct UPI collection at delivery
// @route   POST /api/minuteman/collections/partner/submit
// @access  Private (Partner)
const submitPartnerCollection = async (req, res) => {
  try {
    const { orderId, collectionMethod, evidenceReference, notes, idempotencyKey } = req.body;
    const result = await CollectionService.submitPartnerCollection({
      orderId,
      partnerUserId: req.user._id,
      collectionMethod,
      evidenceReference,
      notes,
      idempotencyKey,
    });
    const statusCode = result.isIdempotentReplay ? 200 : 201;
    res.status(statusCode).json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Student confirms offline cash or direct UPI payment
// @route   POST /api/minuteman/collections/student/confirm
// @access  Private (Student)
const confirmStudentCollection = async (req, res) => {
  try {
    const { collectionId, confirmedAmountPaise, notes } = req.body;
    const result = await CollectionService.confirmStudentCollection({
      collectionId,
      studentUserId: req.user._id,
      confirmedAmountPaise,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Student disputes collection submission
// @route   POST /api/minuteman/collections/student/dispute
// @access  Private (Student)
const disputeStudentCollection = async (req, res) => {
  try {
    const { collectionId, disputeReason, notes } = req.body;
    const result = await CollectionService.disputeStudentCollection({
      collectionId,
      studentUserId: req.user._id,
      disputeReason,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Get collection record for an order
// @route   GET /api/minuteman/collections/order/:orderId
// @access  Private
const getCollectionByOrder = async (req, res) => {
  try {
    const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role);
    const result = await CollectionService.getCollectionStatus({
      orderId: req.params.orderId,
      userId: req.user._id,
      isAdmin,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Master Admin: List all collections with status filters
// @route   GET /api/minuteman/admin/collections
// @access  Private (Master Admin)
const adminGetCollections = async (req, res) => {
  try {
    const { status, method, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.collectionStatus = status;
    if (method && method !== 'ALL') filter.collectionMethod = method;

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { collectionId: searchRegex },
        { upiReference: searchRegex },
      ];
    }

    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (safePage - 1) * safeLimit;

    // Filtered metric aggregation matching the active list filter (independent of page/limit)
    const pipeline = [];
    if (Object.keys(filter).length > 0) {
      pipeline.push({ $match: filter });
    }
    pipeline.push({
      $group: {
        _id: null,
        totalCollectedPaise: {
          $sum: { $cond: [{ $eq: ['$collectionStatus', 'CONFIRMED'] }, '$amountPaise', 0] },
        },
        totalDisputedPaise: {
          $sum: { $cond: [{ $eq: ['$collectionStatus', 'DISPUTED'] }, '$amountPaise', 0] },
        },
        totalAwaitingPaise: {
          $sum: { $cond: [{ $eq: ['$collectionStatus', 'AWAITING_STUDENT_CONFIRMATION'] }, '$amountPaise', 0] },
        },
      },
    });

    const [collections, total, [metricsAgg]] = await Promise.all([
      MinuteManCollection.find(filter)
        .populate('orderId', 'orderNumber orderStatus paymentStatus total')
        .populate('studentId', 'name email')
        .populate('partnerId', 'studentId')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit),
      MinuteManCollection.countDocuments(filter),
      MinuteManCollection.aggregate(pipeline),
    ]);

    const totalCollected = metricsAgg ? metricsAgg.totalCollectedPaise : 0;
    const totalDisputed = metricsAgg ? metricsAgg.totalDisputedPaise : 0;
    const totalAwaiting = metricsAgg ? metricsAgg.totalAwaitingPaise : 0;
    const totalPages = Math.ceil(total / safeLimit);

    res.json({
      collections,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      metrics: {
        totalCollectedPaise: totalCollected,
        totalCollectedRupees: (totalCollected / 100).toFixed(2),
        totalDisputedPaise: totalDisputed,
        totalDisputedRupees: (totalDisputed / 100).toFixed(2),
        totalAwaitingPaise: totalAwaiting,
        totalAwaitingRupees: (totalAwaiting / 100).toFixed(2),
        count: total,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Master Admin: Get collection details by ID
// @route   GET /api/minuteman/admin/collections/:id
// @access  Private (Admin)
const adminGetCollectionById = async (req, res) => {
  try {
    const collection = await MinuteManCollection.findById(req.params.id)
      .populate('orderId')
      .populate('studentId', 'name email phone')
      .populate('partnerId', 'studentId phone')
      .populate('confirmedBy', 'name email');

    if (!collection) {
      return res.status(404).json({ message: 'Collection record not found' });
    }

    res.json(collection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Master Admin: Manually confirm unconfirmed collection
// @route   POST /api/minuteman/admin/collections/:id/confirm
// @access  Private (Admin)
const adminConfirmCollection = async (req, res) => {
  try {
    const { reason, notes } = req.body;
    const result = await CollectionService.confirmAdminCollection({
      collectionId: req.params.id,
      adminUserId: req.user._id,
      reason,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

// @desc    Master Admin: Flag collection as disputed
// @route   POST /api/minuteman/admin/collections/:id/dispute
// @access  Private (Admin)
const adminDisputeCollection = async (req, res) => {
  try {
    const { reason, notes } = req.body;
    const collection = await MinuteManCollection.findById(req.params.id);
    if (!collection) {
      return res.status(404).json({ message: 'Collection not found' });
    }
    const prev = collection.collectionStatus;
    collection.collectionStatus = 'DISPUTED';
    collection.adminReviewStatus = 'PENDING';
    collection.disputeReason = reason || 'Disputed by administrator';
    collection.disputeNotes = notes || '';
    if (!collection.statusHistory) collection.statusHistory = [];
    collection.statusHistory.push({
      status: 'DISPUTED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: req.user._id,
      role: 'ADMIN',
      reason: collection.disputeReason,
    });
    await collection.save();
    res.json({ success: true, collection });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Master Admin: Resolve disputed collection
// @route   POST /api/minuteman/admin/collections/:id/resolve
// @access  Private (Admin)
const adminResolveCollection = async (req, res) => {
  try {
    const { resolution, resolutionNotes } = req.body;
    const result = await CollectionService.resolveAdminDispute({
      collectionId: req.params.id,
      adminUserId: req.user._id,
      resolution,
      resolutionNotes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
};

module.exports = {
  getCollectionAmount,
  submitPartnerCollection,
  confirmStudentCollection,
  disputeStudentCollection,
  getCollectionByOrder,
  adminGetCollections,
  adminGetCollectionById,
  adminConfirmCollection,
  adminDisputeCollection,
  adminResolveCollection,
};
