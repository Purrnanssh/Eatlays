const SettlementService = require('../../services/minuteman/settlements/settlementService');
const EarningService = require('../../services/minuteman/settlements/earningService');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');

/**
 * Controller for Minute Man Weekly Settlements & Partner Earnings
 */

// --- ADMIN SETTLEMENT CONTROLLERS ---

// @desc    Get weekly settlement configuration
// @route   GET /api/minuteman/admin/settlements/config
// @access  Private (Master Admin)
const getSettlementConfig = async (req, res) => {
  try {
    const config = await SettlementService.getSettlementConfig();
    res.json({ success: true, config });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// @desc    Update weekly settlement configuration
// @route   PUT /api/minuteman/admin/settlements/config
// @access  Private (Master Admin)
const updateSettlementConfig = async (req, res) => {
  try {
    const { updates, reason } = req.body;
    const result = await SettlementService.updateSettlementConfig({
      updates: updates || req.body,
      adminUserId: req.user._id,
      reason,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// @desc    Generate weekly settlement batches
// @route   POST /api/minuteman/admin/settlements/generate
// @access  Private (Master Admin)
const generateSettlementBatches = async (req, res) => {
  try {
    const { periodStart, periodEnd, partnerId, initialStatus } = req.body;
    const result = await SettlementService.generateSettlementBatches({
      periodStart,
      periodEnd,
      partnerId,
      adminUserId: req.user._id,
      initialStatus,
    });
    res.status(201).json(result);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, code: error.code });
  }
};

// @desc    List all settlement batches
// @route   GET /api/minuteman/admin/settlements
// @access  Private (Master Admin)
const getSettlementBatches = async (req, res) => {
  try {
    const { partnerId, status, page, limit, startDate, endDate } = req.query;
    const result = await SettlementService.getSettlementBatches({
      partnerId,
      status,
      page,
      limit,
      startDate,
      endDate,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// @desc    Get settlement batch details by ID
// @route   GET /api/minuteman/admin/settlements/:id
// @access  Private (Master Admin)
const getSettlementBatchById = async (req, res) => {
  try {
    const batch = await SettlementService.getSettlementBatchById({
      batchId: req.params.id,
      isAdmin: true,
    });
    res.json({ success: true, batch });
  } catch (error) {
    res.status(error.statusCode || 404).json({ message: error.message });
  }
};

// @desc    Submit batch for review
// @route   POST /api/minuteman/admin/settlements/:id/submit-review
// @access  Private (Master Admin)
const submitBatchForReview = async (req, res) => {
  try {
    const { notes } = req.body;
    const result = await SettlementService.submitForReview({
      batchId: req.params.id,
      adminUserId: req.user._id,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Approve settlement batch
// @route   POST /api/minuteman/admin/settlements/:id/approve
// @access  Private (Master Admin)
const approveSettlementBatch = async (req, res) => {
  try {
    const { notes } = req.body;
    const result = await SettlementService.approveBatch({
      batchId: req.params.id,
      adminUserId: req.user._id,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Reject settlement batch
// @route   POST /api/minuteman/admin/settlements/:id/reject
// @access  Private (Master Admin)
const rejectSettlementBatch = async (req, res) => {
  try {
    const { reason } = req.body;
    const result = await SettlementService.rejectBatch({
      batchId: req.params.id,
      adminUserId: req.user._id,
      reason,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Cancel settlement batch
// @route   POST /api/minuteman/admin/settlements/:id/cancel
// @access  Private (Master Admin)
const cancelSettlementBatch = async (req, res) => {
  try {
    const { reason } = req.body;
    const result = await SettlementService.cancelBatch({
      batchId: req.params.id,
      adminUserId: req.user._id,
      reason,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Record manual payout for approved batch
// @route   POST /api/minuteman/admin/settlements/:id/record-payout
// @access  Private (Master Admin)
const recordManualPayout = async (req, res) => {
  try {
    const { payoutMethod, payoutReference, amountPaise, adminNotes } = req.body;
    const result = await SettlementService.recordManualPayout({
      batchId: req.params.id,
      adminUserId: req.user._id,
      payoutMethod,
      payoutReference,
      amountPaise,
      adminNotes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Get audit trail for a settlement batch
// @route   GET /api/minuteman/admin/settlements/:id/audit
// @access  Private (Master Admin)
const getBatchAudit = async (req, res) => {
  try {
    const batch = await SettlementService.getSettlementBatchById({
      batchId: req.params.id,
      isAdmin: true,
    });
    res.json({
      success: true,
      batchId: batch.batchId,
      batchStatus: batch.batchStatus,
      auditHistory: batch.auditHistory || [],
    });
  } catch (error) {
    res.status(error.statusCode || 404).json({ message: error.message });
  }
};

// @desc    Hold an earning
// @route   POST /api/minuteman/admin/earnings/:id/hold
// @access  Private (Master Admin)
const holdEarning = async (req, res) => {
  try {
    const { reason } = req.body;
    const result = await EarningService.holdEarning({
      earningId: req.params.id,
      adminUserId: req.user._id,
      reason,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// @desc    Release earning hold
// @route   POST /api/minuteman/admin/earnings/:id/release-hold
// @access  Private (Master Admin)
const releaseEarningHold = async (req, res) => {
  try {
    const { reason } = req.body;
    const result = await EarningService.releaseEarningHold({
      earningId: req.params.id,
      adminUserId: req.user._id,
      reason,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, code: error.code });
  }
};

// --- PARTNER-FACING CONTROLLERS ---

// @desc    Get authenticated partner's earnings and lifetime financial summary
// @route   GET /api/minuteman/partner/earnings
// @access  Private (Partner)
const getPartnerEarnings = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Delivery partner profile not found' });
    }

    const [stats, earnings] = await Promise.all([
      EarningService.calculatePartnerLifetimeStats(partner._id),
      MinuteManEarning.find({ partnerId: partner._id })
        .populate('orderId', 'orderNumber orderStatus deliveredAt')
        .populate('settlementBatchId', 'batchId periodIdentifier batchStatus payoutReference paidAt')
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    res.json({
      success: true,
      stats,
      earnings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get authenticated partner's settlement batches
// @route   GET /api/minuteman/partner/settlements
// @access  Private (Partner)
const getPartnerSettlements = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Delivery partner profile not found' });
    }

    const { page, limit } = req.query;
    const result = await SettlementService.getSettlementBatches({
      partnerId: partner._id,
      page,
      limit,
    });

    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get authenticated partner's settlement batch details
// @route   GET /api/minuteman/partner/settlements/:id
// @access  Private (Partner)
const getPartnerSettlementDetail = async (req, res) => {
  try {
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Delivery partner profile not found' });
    }

    const batch = await SettlementService.getSettlementBatchById({
      batchId: req.params.id,
      partnerId: partner._id,
      isAdmin: false,
    });

    res.json({ success: true, batch });
  } catch (error) {
    res.status(error.statusCode || 404).json({ message: error.message });
  }
};

// @desc    Confirm weekly settlement configuration
// @route   POST /api/minuteman/admin/settlements/config/confirm
// @access  Private (Master Admin)
const confirmSettlementConfig = async (req, res) => {
  try {
    const { notes } = req.body;
    const result = await SettlementService.confirmSettlementConfig({
      adminUserId: req.user._id,
      notes,
    });
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// @desc    Reconcile partner earnings counters against immutable ledger
// @route   POST /api/minuteman/admin/partners/:id/reconcile-counters
// @access  Private (Master Admin)
const reconcilePartnerCounters = async (req, res) => {
  try {
    const { autoFix, reason } = req.body;
    const result = await EarningService.reconcilePartnerCounters(
      req.params.id,
      Boolean(autoFix),
      req.user._id,
      reason
    );
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// Helper to sanitize health report ensuring no credentials or internal URIs are exposed
const sanitizeHealthReport = (report) => {
  const sanitizeText = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGO_URI]');
  };

  return {
    success: Boolean(report.capable),
    capable: Boolean(report.capable),
    reason: sanitizeText(report.reason),
    topology: sanitizeText(report.topology),
    deploymentRequirement: sanitizeText(report.deploymentRequirement),
    verifiedAt: report.verifiedAt || new Date(),
  };
};

// @desc    Check settlement transaction capability and database health
// @route   GET /api/minuteman/admin/settlements/health
// @access  Private (Master Admin)
const getSettlementHealth = async (req, res) => {
  try {
    const report = await SettlementService.verifyTransactionCapability();
    const sanitized = sanitizeHealthReport(report);
    const statusCode = report.capable ? 200 : 503;
    res.status(statusCode).json(sanitized);
  } catch (error) {
    res.status(503).json({
      success: false,
      capable: false,
      message: 'Transaction capability check failed',
      code: 'TRANSACTION_SUPPORT_UNAVAILABLE',
    });
  }
};

module.exports = {
  getSettlementConfig,
  updateSettlementConfig,
  confirmSettlementConfig,
  generateSettlementBatches,
  getSettlementBatches,
  getSettlementBatchById,
  submitBatchForReview,
  approveSettlementBatch,
  rejectSettlementBatch,
  cancelSettlementBatch,
  recordManualPayout,
  getBatchAudit,
  getSettlementHealth,
  holdEarning,
  releaseEarningHold,
  reconcilePartnerCounters,
  getPartnerEarnings,
  getPartnerSettlements,
  getPartnerSettlementDetail,
};
