const PaymentReconciliationService = require('../../services/minuteman/payments/paymentReconciliationService');
const MinuteManReconciliation = require('../../models/minuteman/MinuteManReconciliation');

/**
 * EatLays Minute Man - Reconciliation Controller
 * Handles administrative financial reconciliation runs, discrepancy inspection & resolutions.
 */

// POST /api/minuteman/admin/reconciliation/run
exports.runReconciliation = async (req, res) => {
  try {
    const { startDate, endDate, gatewayProvider, gatewayTransactions } = req.body;
    const adminUserId = req.user._id;

    const result = await PaymentReconciliationService.startReconciliation({
      startDate,
      endDate,
      gatewayProvider,
      gatewayTransactions,
      adminUserId,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment reconciliation batch completed successfully',
      ...result,
    });
  } catch (err) {
    console.error('runReconciliation error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// POST /api/minuteman/admin/reconciliation/collections
exports.runCollectionsReconciliation = async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    const adminUserId = req.user._id;

    const result = await PaymentReconciliationService.reconcileOfflineCollections({
      startDate,
      endDate,
      adminUserId,
    });

    return res.status(200).json({
      success: true,
      message: 'Offline collection reconciliation completed',
      ...result,
    });
  } catch (err) {
    console.error('runCollectionsReconciliation error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/admin/reconciliation
exports.getReconciliationRecords = async (req, res) => {
  try {
    const { status, discrepancyType, type, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.reconciliationStatus = status;
    if (discrepancyType) filter.discrepancyType = discrepancyType;
    if (type) filter.reconciliationType = type;

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [records, total] = await Promise.all([
      MinuteManReconciliation.find(filter)
        .populate('internalPaymentId')
        .populate('orderId', 'orderNumber orderStatus paymentStatus total')
        .populate('resolvedBy', 'name role')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit),
      MinuteManReconciliation.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / safeLimit);

    return res.status(200).json({
      success: true,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      records,
    });
  } catch (err) {
    console.error('getReconciliationRecords error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/admin/reconciliation/summary
exports.getReconciliationSummary = async (req, res) => {
  try {
    const { periodStart, periodEnd } = req.query;

    const result = await PaymentReconciliationService.getReconciliationSummary({
      periodStart,
      periodEnd,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('getReconciliationSummary error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/minuteman/admin/reconciliation/:id
exports.getReconciliationById = async (req, res) => {
  try {
    const id = req.params.id;

    const record = typeof id === 'string' && id.startsWith('MM-REC')
      ? await MinuteManReconciliation.findOne({ reconciliationId: id })
      : await MinuteManReconciliation.findById(id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Reconciliation record not found' });
    }

    return res.status(200).json({ success: true, record });
  } catch (err) {
    console.error('getReconciliationById error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/minuteman/admin/reconciliation/:id/resolve
exports.resolveDiscrepancy = async (req, res) => {
  try {
    const reconciliationId = req.params.id;
    const { resolutionNotes, resolutionStatus } = req.body;
    const adminUserId = req.user._id;

    const result = await PaymentReconciliationService.resolveDiscrepancy({
      reconciliationId,
      adminUserId,
      resolutionNotes,
      resolutionStatus,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('resolveDiscrepancy error:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
};
