const FinancialOverviewService = require('../../services/minuteman/financialOverviewService');

/**
 * EatLays Minute Man - Financial Overview Controller
 * 
 * Provides secure, read-only financial operations metrics for the Master Admin console.
 * Strictly enforces admin authorization and safe error boundaries.
 */

// @desc    Get consolidated Minute Man financial overview
// @route   GET /api/minuteman/admin/financial/overview
// @access  Private (Master Admin only)
const getFinancialOverview = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const overview = await FinancialOverviewService.getFinancialOverview({
      startDate,
      endDate,
    });

    return res.status(200).json(overview);
  } catch (err) {
    console.error('getFinancialOverview error:', err.message);

    const statusCode = err.statusCode || 500;
    const isClientError = statusCode >= 400 && statusCode < 500;

    return res.status(statusCode).json({
      success: false,
      message: isClientError ? err.message : 'Failed to retrieve financial overview',
      code: isClientError ? 'INVALID_QUERY_PARAMETERS' : 'INTERNAL_SERVER_ERROR',
    });
  }
};

module.exports = {
  getFinancialOverview,
};
