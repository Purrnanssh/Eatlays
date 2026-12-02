const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');
const MinuteManInventoryTransaction = require('../../models/minuteman/MinuteManInventoryTransaction');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const inventoryService = require('../../services/minuteman/inventoryService');

// @desc    Get inventory records with filters (Admin)
// @route   GET /api/minuteman/admin/inventory
// @access  Private/Admin
const getInventory = async (req, res) => {
  try {
    const { locationId, categoryId, lowStockOnly, search } = req.query;
    const filter = {};
    if (locationId) filter.locationId = locationId;

    let inventories = await MinuteManInventory.find(filter)
      .populate({
        path: 'productId',
        populate: { path: 'categoryId', select: 'name icon' },
      })
      .populate('locationId', 'name locationId address')
      .sort({ updatedAt: -1 });

    let results = inventories.map((inv) => {
      const prod = inv.productId;
      const currentStock = inv.currentStock || 0;
      const reservedStock = inv.reservedStock || 0;
      const availableStock = Math.max(0, currentStock - reservedStock);
      const threshold = (prod && prod.lowStockThreshold !== undefined) ? prod.lowStockThreshold : 5;
      const isLowStock = availableStock <= threshold;

      return {
        _id: inv._id,
        location: inv.locationId,
        product: prod,
        currentStock,
        reservedStock,
        availableStock,
        lowStockThreshold: threshold,
        isLowStock,
        stockStatus: inv.stockStatus,
        lastRestockedAt: inv.lastRestockedAt,
        lastAuditedAt: inv.lastAuditedAt,
        updatedAt: inv.updatedAt,
      };
    });

    if (categoryId) {
      results = results.filter(
        (r) => r.product && r.product.categoryId && r.product.categoryId._id.toString() === categoryId
      );
    }

    if (search) {
      const q = search.toLowerCase();
      results = results.filter(
        (r) => r.product && (
          r.product.name?.toLowerCase().includes(q) ||
          r.product.productId?.toLowerCase().includes(q) ||
          r.product.brand?.toLowerCase().includes(q)
        )
      );
    }

    if (lowStockOnly === 'true') {
      results = results.filter((r) => r.isLowStock);
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    View inventory for a single product across all fulfilment hubs (Admin)
// @route   GET /api/minuteman/admin/inventory/product/:productId
// @access  Private/Admin
const getInventoryByProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await MinuteManProduct.findById(productId).populate('categoryId', 'name icon');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const inventories = await MinuteManInventory.find({ productId: product._id })
      .populate('locationId', 'name locationId address isActive')
      .sort({ 'locationId.name': 1 });

    const locationsData = inventories.map((inv) => ({
      _id: inv._id,
      location: inv.locationId,
      currentStock: inv.currentStock,
      reservedStock: inv.reservedStock,
      availableStock: Math.max(0, inv.currentStock - inv.reservedStock),
      stockStatus: inv.stockStatus,
      lastRestockedAt: inv.lastRestockedAt,
      lastAuditedAt: inv.lastAuditedAt,
    }));

    res.json({
      product,
      inventoryByLocation: locationsData,
      totalCurrentStock: locationsData.reduce((acc, l) => acc + l.currentStock, 0),
      totalReservedStock: locationsData.reduce((acc, l) => acc + l.reservedStock, 0),
      totalAvailableStock: locationsData.reduce((acc, l) => acc + l.availableStock, 0),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Stock-In / Add inventory stock from supplier (Admin)
// @route   POST /api/minuteman/admin/inventory/add-stock
// @access  Private/Admin
const addStock = async (req, res) => {
  try {
    const { locationId, productId, quantity, reason, invoiceNumber, batchNumber, idempotencyKey, unitCostPaise, costPrice } = req.body;

    if (!locationId || !productId || quantity === undefined) {
      return res.status(400).json({
        message: 'locationId, productId, and quantity are required',
      });
    }

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive number greater than 0' });
    }

    const updated = await inventoryService.addStock(
      locationId,
      productId,
      qty,
      req.user?._id,
      reason || 'Supplier stock arrival',
      { invoiceNumber, batchNumber, costPrice },
      { idempotencyKey, referenceId: invoiceNumber, unitCostPaise }
    );

    res.status(200).json({
      message: `Successfully added ${qty} units to inventory`,
      inventory: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update stock level / Manual stock correction (Admin)
// @route   POST /api/minuteman/admin/inventory/adjust
// @access  Private/Admin
const adjustStock = async (req, res) => {
  try {
    const { locationId, productId, newCurrentStock, reason, idempotencyKey } = req.body;

    if (!locationId || !productId || newCurrentStock === undefined) {
      return res.status(400).json({
        message: 'locationId, productId, and newCurrentStock are required',
      });
    }

    if (Number(newCurrentStock) < 0) {
      return res.status(400).json({ message: 'Stock count cannot be negative' });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'A mandatory reason is required for manual stock adjustments' });
    }

    const updatedInventory = await inventoryService.adjustStock(
      locationId,
      productId,
      newCurrentStock,
      req.user?._id,
      reason.trim(),
      { idempotencyKey }
    );

    res.json(updatedInventory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Release expired checkout reservations (Admin / Scheduled Task)
// @route   POST /api/minuteman/admin/inventory/cleanup-expired-reservations
// @access  Private/Admin
const cleanupExpiredReservations = async (req, res) => {
  try {
    const { expiryMinutes, dryRun } = req.body;
    const result = await inventoryService.releaseExpiredReservations({
      expiryMinutes: expiryMinutes ? Number(expiryMinutes) : null,
      dryRun: Boolean(dryRun),
      performedBy: req.user?._id,
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get inventory movement transactions history (Admin)
// @route   GET /api/minuteman/admin/inventory/transactions
// @access  Private/Admin
const getStockTransactions = async (req, res) => {
  try {
    const { locationId, productId, type, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (locationId) filter.locationId = locationId;
    if (productId) filter.productId = productId;
    if (type) filter.type = type;

    const skip = (Number(page) - 1) * Number(limit);

    const transactions = await MinuteManInventoryTransaction.find(filter)
      .populate('productId', 'name productId unit packageSize')
      .populate('locationId', 'name locationId')
      .populate('performedBy', 'name email role')
      .populate('referenceOrderId', 'orderNumber orderStatus total')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const totalCount = await MinuteManInventoryTransaction.countDocuments(filter);

    res.json({
      transactions,
      totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get low stock alerts across all locations (Admin)
// @route   GET /api/minuteman/admin/inventory/low-stock
// @access  Private/Admin
const getLowStockAlerts = async (req, res) => {
  try {
    const { locationId } = req.query;
    const filter = {};
    if (locationId) filter.locationId = locationId;

    const inventories = await MinuteManInventory.find(filter)
      .populate('productId', 'name productId lowStockThreshold sellingPrice unit')
      .populate('locationId', 'name locationId');

    const lowStockItems = inventories.filter((inv) => {
      const prod = inv.productId;
      if (!prod) return false;
      const available = Math.max(0, inv.currentStock - inv.reservedStock);
      const threshold = prod.lowStockThreshold !== undefined ? prod.lowStockThreshold : 5;
      return available <= threshold;
    }).map((inv) => ({
      _id: inv._id,
      product: inv.productId,
      location: inv.locationId,
      currentStock: inv.currentStock,
      reservedStock: inv.reservedStock,
      availableStock: Math.max(0, inv.currentStock - inv.reservedStock),
      threshold: inv.productId.lowStockThreshold,
      deficit: Math.max(0, inv.productId.lowStockThreshold - Math.max(0, inv.currentStock - inv.reservedStock)),
    }));

    res.json(lowStockItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get location-wise overview metrics (Admin)
// @route   GET /api/minuteman/admin/inventory/overview
// @access  Private/Admin
const getInventoryOverview = async (req, res) => {
  try {
    const locations = await MinuteManLocation.find({ isActive: true });
    const overview = [];

    for (const loc of locations) {
      const items = await MinuteManInventory.find({ locationId: loc._id })
        .populate('productId', 'lowStockThreshold');

      let totalProducts = items.length;
      let totalCurrentStock = 0;
      let totalReservedStock = 0;
      let lowStockCount = 0;
      let outOfStockCount = 0;

      for (const inv of items) {
        totalCurrentStock += inv.currentStock || 0;
        totalReservedStock += inv.reservedStock || 0;
        const available = Math.max(0, (inv.currentStock || 0) - (inv.reservedStock || 0));
        const threshold = inv.productId?.lowStockThreshold !== undefined ? inv.productId.lowStockThreshold : 5;

        if (available <= 0) {
          outOfStockCount++;
        } else if (available <= threshold) {
          lowStockCount++;
        }
      }

      overview.push({
        location: {
          _id: loc._id,
          locationId: loc.locationId,
          name: loc.name,
          address: loc.address,
        },
        totalProducts,
        totalCurrentStock,
        totalReservedStock,
        totalAvailableStock: Math.max(0, totalCurrentStock - totalReservedStock),
        lowStockCount,
        outOfStockCount,
      });
    }

    res.json(overview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getInventory,
  getInventoryByProduct,
  addStock,
  adjustStock,
  cleanupExpiredReservations,
  getStockTransactions,
  getLowStockAlerts,
  getInventoryOverview,
};
