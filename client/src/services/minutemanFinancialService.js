/**
 * EatLays Minute Man - Financial Operations API Service
 * 
 * Read-only client integration for Master Admin Financial Operations.
 * Interacts strictly with approved read-only endpoints across all six modules:
 * 1. Overview: GET /api/minuteman/admin/financial/overview
 * 2. Collections: GET /api/minuteman/admin/collections, GET /api/minuteman/admin/collections/:id
 * 3. Prepaid Payments: GET /api/minuteman/admin/payments
 * 4. Refunds: GET /api/minuteman/admin/refunds, GET /api/minuteman/admin/refunds/:id
 * 5. Earnings: GET /api/minuteman/admin/earnings
 * 6. Settlements: GET /api/minuteman/admin/settlements, GET /api/minuteman/admin/settlements/:id, GET /api/minuteman/admin/settlements/config
 * 7. Reconciliation: GET /api/minuteman/admin/reconciliation, GET /api/minuteman/admin/reconciliation/summary, GET /api/minuteman/admin/reconciliation/:id
 * 
 * Prohibited: Any mutation endpoints (POST, PUT, DELETE, PATCH) or transaction capability probes.
 */

import axios from 'axios';

/**
 * Attaches local authorization header if available and not yet set globally.
 */
function getAuthHeaders() {
  const token = localStorage.getItem('eatlays_token');
  const headers = {};
  if (token && !axios.defaults.headers.common['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Standardized read-only error extractor.
 */
function enhanceError(error, defaultMessage = 'Failed to execute read-only query') {
  const status = error.response?.status;
  const message = error.response?.data?.message || error.message || defaultMessage;
  const code = error.response?.data?.code || (status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : 'FETCH_ERROR');

  const enhancedError = new Error(message);
  enhancedError.status = status;
  enhancedError.code = code;
  enhancedError.isNetworkError = !error.response;
  return enhancedError;
}

// ==========================================
// 1. FINANCIAL OVERVIEW
// ==========================================

/**
 * Fetches the consolidated Minute Man financial operations overview.
 *
 * @param {Object} [params] - Optional query parameters
 * @param {string} [params.startDate] - ISO 8601 start date
 * @param {string} [params.endDate] - ISO 8601 end date
 * @returns {Promise<Object>} Consolidated financial overview response payload
 */
export async function fetchFinancialOverview(params = {}) {
  const queryParams = {};
  if (params.startDate) queryParams.startDate = params.startDate;
  if (params.endDate) queryParams.endDate = params.endDate;

  try {
    const response = await axios.get('/api/minuteman/admin/financial/overview', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve financial overview');
  }
}

// ==========================================
// 2. COLLECTIONS (POST-DELIVERY OFFLINE)
// ==========================================

/**
 * Fetches offline collection records with optional status and method filters.
 *
 * @param {Object} [params]
 * @param {string} [params.status] - AWAITING_STUDENT_CONFIRMATION | CONFIRMED | DISPUTED
 * @param {string} [params.method] - CASH | UPI_DIRECT
 * @param {string} [params.search] - Search query (orderId, collectionId, etc.)
 * @returns {Promise<Object>} { collections, metrics }
 */
export async function fetchCollections(params = {}) {
  const queryParams = {};
  if (params.status && params.status !== 'ALL') queryParams.status = params.status;
  if (params.method && params.method !== 'ALL') queryParams.method = params.method;
  if (params.search) queryParams.search = params.search;
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  try {
    const response = await axios.get('/api/minuteman/admin/collections', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve collections');
  }
}

/**
 * Fetches single collection record details by ID.
 *
 * @param {string} id - Collection record ID or collectionId
 * @returns {Promise<Object>} { collection }
 */
export async function fetchCollectionDetail(id) {
  try {
    const response = await axios.get(`/api/minuteman/admin/collections/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, `Failed to retrieve collection ${id}`);
  }
}

// ==========================================
// 3. PREPAID PAYMENTS (GATEWAY)
// ==========================================

/**
 * Fetches prepaid payment records from payment gateway logs.
 *
 * @param {Object} [params]
 * @param {string} [params.status] - CREATED | AUTHORIZED | CAPTURED | PAID | FAILED | REFUNDED
 * @param {string} [params.paymentMode]
 * @param {number} [params.limit]
 * @returns {Promise<Object>} { payments, overdueOrders, metrics }
 */
export async function fetchPayments(params = {}) {
  const queryParams = {};
  if (params.status && params.status !== 'ALL') queryParams.status = params.status;
  if (params.paymentMode && params.paymentMode !== 'ALL') queryParams.paymentMode = params.paymentMode;
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  try {
    const response = await axios.get('/api/minuteman/admin/payments', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve prepaid payments');
  }
}

// ==========================================
// 4. REFUNDS & ATTRIBUTIONS
// ==========================================

/**
 * Fetches refund records with status, method, and channel filters.
 *
 * @param {Object} [params]
 * @param {string} [params.status] - REQUESTED | APPROVED | PROCESSING | PROCESSED | FAILED | REJECTED | CANCELLED
 * @param {string} [params.refundMethod] - OFFLINE_ADJUSTMENT | PAYMENT_GATEWAY | ORIGINAL_METHOD
 * @param {string} [params.refundChannel] - OFFLINE | PREPAID | UNRESOLVED
 * @param {number} [params.page]
 * @param {number} [params.limit]
 * @returns {Promise<Object>} { success, total, page, limit, refunds }
 */
export async function fetchRefunds(params = {}) {
  const queryParams = {};
  if (params.status && params.status !== 'ALL') queryParams.status = params.status;
  if (params.refundMethod && params.refundMethod !== 'ALL') queryParams.refundMethod = params.refundMethod;
  if (params.refundChannel && params.refundChannel !== 'ALL') queryParams.refundChannel = params.refundChannel;
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  try {
    const response = await axios.get('/api/minuteman/admin/refunds', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve refunds');
  }
}

/**
 * Fetches single refund record details by ID.
 *
 * @param {string} id - Refund record ID or refundId
 * @returns {Promise<Object>} { success, refund }
 */
export async function fetchRefundDetail(id) {
  try {
    const response = await axios.get(`/api/minuteman/admin/refunds/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, `Failed to retrieve refund ${id}`);
  }
}

// ==========================================
// 5. EARNINGS (PARTNER ACCRUALS)
// ==========================================

/**
 * Fetches delivery partner earnings and summary metrics.
 *
 * @param {Object} [params]
 * @param {number} [params.page]
 * @param {number} [params.limit]
 * @returns {Promise<Object>} { earnings, total, page, limit, totalPages, metrics: { totalAccruedPaise, totalPaidPaise, pendingPayoutCount } }
 */
export async function fetchEarnings(params = {}) {
  const queryParams = {};
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  try {
    const response = await axios.get('/api/minuteman/admin/earnings', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve partner earnings');
  }
}

// ==========================================
// 6. SETTLEMENTS (WEEKLY BATCHES)
// ==========================================

/**
 * Fetches weekly settlement batches with optional filtering.
 *
 * @param {Object} [params]
 * @param {string} [params.partnerId]
 * @param {string} [params.status] - DRAFT | PENDING_REVIEW | APPROVED | PAID | REJECTED | CANCELLED | REQUIRES_REVIEW
 * @param {number} [params.page]
 * @param {number} [params.limit]
 * @param {string} [params.startDate]
 * @param {string} [params.endDate]
 * @returns {Promise<Object>} { success, batches, total, page, limit, totalPages }
 */
export async function fetchSettlements(params = {}) {
  const queryParams = {};
  if (params.partnerId) queryParams.partnerId = params.partnerId;
  if (params.status && params.status !== 'ALL') queryParams.status = params.status;
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;
  if (params.startDate) queryParams.startDate = params.startDate;
  if (params.endDate) queryParams.endDate = params.endDate;

  try {
    const response = await axios.get('/api/minuteman/admin/settlements', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve settlement batches');
  }
}

/**
 * Fetches single settlement batch detail by ID.
 *
 * @param {string} id - Settlement batch ID or batchId
 * @returns {Promise<Object>} { success, batch }
 */
export async function fetchSettlementDetail(id) {
  try {
    const response = await axios.get(`/api/minuteman/admin/settlements/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, `Failed to retrieve settlement batch ${id}`);
  }
}

/**
 * Fetches the system-wide weekly settlement configuration.
 *
 * @returns {Promise<Object>} { success, config }
 */
export async function fetchSettlementConfig() {
  try {
    const response = await axios.get('/api/minuteman/admin/settlements/config', {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve settlement configuration');
  }
}

// ==========================================
// 7. RECONCILIATION (LEDGER AUDIT & DISCREPANCIES)
// ==========================================

/**
 * Fetches multi-way reconciliation records and discrepancy findings.
 *
 * @param {Object} [params]
 * @param {string} [params.status] - MATCHED | MISMATCH | REQUIRES_REVIEW | RESOLVED
 * @param {string} [params.discrepancyType] - NONE | AMOUNT_MISMATCH | MISSING_INTERNAL_RECORD | MISSING_GATEWAY_RECORD | etc.
 * @param {string} [params.type] - GATEWAY_BATCH | PAYMENT_AUDIT | COLLECTION_AUDIT | REFUND_AUDIT
 * @param {number} [params.page]
 * @param {number} [params.limit]
 * @returns {Promise<Object>} { success, total, page, limit, records }
 */
export async function fetchReconciliationRecords(params = {}) {
  const queryParams = {};
  if (params.status && params.status !== 'ALL') queryParams.status = params.status;
  if (params.discrepancyType && params.discrepancyType !== 'ALL') queryParams.discrepancyType = params.discrepancyType;
  if (params.type && params.type !== 'ALL') queryParams.type = params.type;
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  try {
    const response = await axios.get('/api/minuteman/admin/reconciliation', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve reconciliation records');
  }
}

/**
 * Fetches reconciliation summary metrics over an optional date range.
 *
 * @param {Object} [params]
 * @param {string} [params.periodStart]
 * @param {string} [params.periodEnd]
 * @returns {Promise<Object>}
 */
export async function fetchReconciliationSummary(params = {}) {
  const queryParams = {};
  if (params.periodStart) queryParams.periodStart = params.periodStart;
  if (params.periodEnd) queryParams.periodEnd = params.periodEnd;

  try {
    const response = await axios.get('/api/minuteman/admin/reconciliation/summary', {
      params: queryParams,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, 'Failed to retrieve reconciliation summary');
  }
}

/**
 * Fetches single reconciliation record details by ID.
 *
 * @param {string} id - Reconciliation record ID or reconciliationId
 * @returns {Promise<Object>} { success, record }
 */
export async function fetchReconciliationDetail(id) {
  try {
    const response = await axios.get(`/api/minuteman/admin/reconciliation/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw enhanceError(error, `Failed to retrieve reconciliation record ${id}`);
  }
}
