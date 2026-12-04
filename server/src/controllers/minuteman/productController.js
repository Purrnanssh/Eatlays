const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManCategory = require('../../models/minuteman/MinuteManCategory');
const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');

// ==========================================
// CATEGORY CONTROLLERS
// ==========================================

// @desc    Get all product categories (Public)
// @route   GET /api/minuteman/categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    const { includeInactive } = req.query;
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await MinuteManCategory.find(filter).sort({ displayOrder: 1, name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create category (Admin)
// @route   POST /api/minuteman/admin/categories
// @access  Private/Admin
const createCategory = async (req, res) => {
  try {
    const { name, description, icon, image, displayOrder } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const trimmedName = name.trim();
    const exists = await MinuteManCategory.findOne({ name: trimmedName });
    if (exists) {
      return res.status(400).json({ message: `Category '${trimmedName}' already exists` });
    }

    const category = await MinuteManCategory.create({
      name: trimmedName,
      description: description || '',
      icon: icon || 'ShoppingBag',
      image: typeof image === 'string' ? image.trim() : '',
      displayOrder: Number(displayOrder) || 0,
      isActive: true,
    });

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update category (Admin)
// @route   PUT /api/minuteman/admin/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res) => {
  try {
    const category = await MinuteManCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const { name, description, icon, image, displayOrder, isActive } = req.body;
    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (icon !== undefined) category.icon = icon;
    if (image !== undefined) category.image = typeof image === 'string' ? image.trim() : '';
    if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    const updated = await category.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete category with referential integrity guard (Admin)
// @route   DELETE /api/minuteman/admin/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res) => {
  try {
    const category = await MinuteManCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Referential integrity: Check if any products reference this category
    const productCount = await MinuteManProduct.countDocuments({ categoryId: category._id });
    if (productCount > 0) {
      return res.status(400).json({
        message: `Cannot delete category: ${productCount} product(s) are assigned to it. Reassign products first or deactivate the category.`,
      });
    }

    await MinuteManCategory.findByIdAndDelete(category._id);
    res.json({ message: `Category ${category.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// PRODUCT CONTROLLERS
// ==========================================

// @desc    Get products for student browsing (Public)
//          Calculates location-specific availableStock if locationId provided
//          CRITICAL PRIVACY: Strips purchaseCost!
// @route   GET /api/minuteman/products
// @access  Public
const getProducts = async (req, res) => {
  try {
    const { categoryId, subcategory, search, locationId, page = 1, limit = 50, sort } = req.query;
    const filter = { isActive: true };

    if (categoryId) filter.categoryId = categoryId;
    if (subcategory) filter.subcategory = subcategory;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { subcategory: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
        { productId: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { isFeatured: -1, createdAt: -1 };
    if (sort === 'price_asc') {
      sortOption = { sellingPrice: 1, name: 1 };
    } else if (sort === 'price_desc') {
      sortOption = { sellingPrice: -1, name: 1 };
    } else if (sort === 'name_asc') {
      sortOption = { name: 1 };
    } else if (sort === 'name_desc') {
      sortOption = { name: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);

    // Explicitly exclude purchaseCost from student projection
    const products = await MinuteManProduct.find(filter)
      .select('-purchaseCost')
      .populate('categoryId', 'name icon slug image')
      .sort(sortOption)
      .skip(skip)
      .limit(Number(limit));

    const totalCount = await MinuteManProduct.countDocuments(filter);
    const productIds = products.map((p) => p._id);

    // Fetch location-based inventory if locationId is specified
    let inventoryMap = {};
    if (locationId) {
      const inventories = await MinuteManInventory.find({
        locationId,
        productId: { $in: productIds },
      });

      for (const inv of inventories) {
        const available = Math.max(0, (inv.currentStock || 0) - (inv.reservedStock || 0));
        inventoryMap[inv.productId.toString()] = {
          currentStock: inv.currentStock,
          reservedStock: inv.reservedStock,
          availableStock: available,
          inStock: available > 0,
          stockStatus: inv.stockStatus,
        };
      }
    }

    const items = products.map((prod) => {
      const pObj = prod.toObject();
      const invData = inventoryMap[prod._id.toString()];

      return {
        ...pObj,
        availableStock: invData ? invData.availableStock : 0,
        inStock: invData ? invData.inStock : false,
        stockStatus: invData ? invData.stockStatus : 'OUT_OF_STOCK',
      };
    });

    res.json({
      products: items,
      totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single product details (Public, Privacy-Protected)
// @route   GET /api/minuteman/products/:id
// @access  Public
const getProductById = async (req, res) => {
  try {
    const { locationId } = req.query;

    const product = await MinuteManProduct.findById(req.params.id)
      .select('-purchaseCost')
      .populate('categoryId', 'name icon slug image');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let availableStock = 0;
    let inStock = false;
    let stockStatus = 'OUT_OF_STOCK';

    if (locationId) {
      const inv = await MinuteManInventory.findOne({ locationId, productId: product._id });
      if (inv) {
        availableStock = Math.max(0, inv.currentStock - inv.reservedStock);
        inStock = availableStock > 0;
        stockStatus = inv.stockStatus;
      }
    }

    res.json({
      ...product.toObject(),
      availableStock,
      inStock,
      stockStatus,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: List products with cost price, margins, and stock summary
// @route   GET /api/minuteman/admin/products
// @access  Private/Admin
const adminGetProducts = async (req, res) => {
  try {
    const { categoryId, search, includeInactive, page = 1, limit = 100 } = req.query;
    const filter = {};
    if (!includeInactive) filter.isActive = true;
    if (categoryId) filter.categoryId = categoryId;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { productId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const products = await MinuteManProduct.find(filter)
      .populate('categoryId', 'name icon slug image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const totalCount = await MinuteManProduct.countDocuments(filter);
    const productIds = products.map((p) => p._id);

    // Aggregate stock across all fulfilment hubs for each product
    const stockAggregations = await MinuteManInventory.aggregate([
      { $match: { productId: { $in: productIds } } },
      {
        $group: {
          _id: '$productId',
          totalCurrentStock: { $sum: '$currentStock' },
          totalReservedStock: { $sum: '$reservedStock' },
          locationCount: { $sum: 1 },
        },
      },
    ]);

    const stockMap = {};
    stockAggregations.forEach((agg) => {
      stockMap[agg._id.toString()] = {
        totalCurrentStock: agg.totalCurrentStock,
        totalReservedStock: agg.totalReservedStock,
        totalAvailableStock: Math.max(0, agg.totalCurrentStock - agg.totalReservedStock),
        locationCount: agg.locationCount,
      };
    });

    const items = products.map((p) => {
      const s = stockMap[p._id.toString()] || {
        totalCurrentStock: 0,
        totalReservedStock: 0,
        totalAvailableStock: 0,
        locationCount: 0,
      };

      return {
        ...p.toObject(),
        stockSummary: s,
      };
    });

    res.json({
      products: items,
      totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Create new product in catalogue
// @route   POST /api/minuteman/admin/products
// @access  Private/Admin
const createProduct = async (req, res) => {
  try {
    const {
      productId,
      name,
      description,
      categoryId,
      brand,
      sellingPrice,
      purchaseCost,
      unit,
      packageSize,
      barcode,
      image,
      images,
      lowStockThreshold,
      isFeatured,
    } = req.body;

    if (!productId || !name || !categoryId || (sellingPrice === undefined && req.body.sellingPricePaise === undefined)) {
      return res.status(400).json({
        message: 'productId (SKU), name, categoryId, and sellingPrice are required',
      });
    }

    // Convert or validate selling price in integer paise
    let finalSellingPrice;
    if (req.body.sellingPricePaise !== undefined) {
      finalSellingPrice = Number(req.body.sellingPricePaise);
    } else {
      const sp = Number(sellingPrice);
      if (!Number.isInteger(sp)) {
        finalSellingPrice = Math.round(sp * 100);
      } else {
        finalSellingPrice = req.body.priceInRupees ? sp * 100 : sp;
      }
    }

    if (!Number.isInteger(finalSellingPrice) || finalSellingPrice <= 0) {
      return res.status(400).json({ message: 'Selling price must be a positive integer in paise (greater than 0)' });
    }

    // Convert or validate purchase cost in integer paise
    let finalPurchaseCost = 0;
    if (req.body.purchaseCostPaise !== undefined) {
      finalPurchaseCost = Number(req.body.purchaseCostPaise);
    } else if (purchaseCost !== undefined) {
      const pc = Number(purchaseCost);
      if (!Number.isInteger(pc)) {
        finalPurchaseCost = Math.round(pc * 100);
      } else {
        finalPurchaseCost = req.body.priceInRupees ? pc * 100 : pc;
      }
    }

    if (!Number.isInteger(finalPurchaseCost) || finalPurchaseCost < 0) {
      return res.status(400).json({ message: 'Purchase cost price cannot be negative' });
    }

    // Verify category exists
    const categoryExists = await MinuteManCategory.findById(categoryId);
    if (!categoryExists) {
      return res.status(400).json({ message: 'Specified category does not exist' });
    }

    const formattedSku = productId.trim().toUpperCase();
    const existingSku = await MinuteManProduct.findOne({ productId: formattedSku });
    if (existingSku) {
      return res.status(400).json({ message: `Product SKU ${formattedSku} already exists` });
    }

    const product = await MinuteManProduct.create({
      productId: formattedSku,
      name: name.trim(),
      description: description || '',
      categoryId,
      brand: brand || '',
      sellingPrice: finalSellingPrice,
      purchaseCost: finalPurchaseCost,
      unit: unit || 'pack',
      packageSize: packageSize || '',
      barcode: barcode || '',
      image: image || '',
      images: images || [],
      lowStockThreshold: Number(lowStockThreshold || 5),
      isFeatured: Boolean(isFeatured),
      isActive: true,
      createdBy: req.user?._id,
    });

    // Auto-initialize inventory records across all active fulfilment locations
    const locations = await MinuteManLocation.find({ isActive: true });
    for (const loc of locations) {
      await MinuteManInventory.create({
        locationId: loc._id,
        productId: product._id,
        currentStock: 0,
        reservedStock: 0,
        lowStockThreshold: product.lowStockThreshold,
        stockStatus: 'OUT_OF_STOCK',
      });
    }

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Update product details
// @route   PUT /api/minuteman/admin/products/:id
// @access  Private/Admin
const updateProduct = async (req, res) => {
  try {
    const product = await MinuteManProduct.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const {
      name,
      description,
      categoryId,
      brand,
      subcategory,
      sellingPrice,
      mrp,
      purchaseCost,
      unit,
      packageSize,
      deliveryEta,
      isVeg,
      tags,
      barcode,
      image,
      images,
      lowStockThreshold,
      isActive,
      isFeatured,
    } = req.body;

    if (name !== undefined && String(name).trim()) product.name = String(name).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (categoryId !== undefined) product.categoryId = categoryId;
    if (brand !== undefined) product.brand = String(brand).trim();
    if (subcategory !== undefined) product.subcategory = String(subcategory).trim();
    if (deliveryEta !== undefined) product.deliveryEta = String(deliveryEta).trim();
    if (isVeg !== undefined) product.isVeg = isVeg === null ? null : Boolean(isVeg);
    if (Array.isArray(tags)) product.tags = tags;
    if (mrp !== undefined) {
      const m = Number(mrp);
      if (Number.isInteger(m) && m >= 0) product.mrp = m;
    }

    if (sellingPrice !== undefined || req.body.sellingPricePaise !== undefined) {
      let finalSellingPrice;
      if (req.body.sellingPricePaise !== undefined) {
        finalSellingPrice = Number(req.body.sellingPricePaise);
      } else {
        const sp = Number(sellingPrice);
        if (!Number.isInteger(sp)) {
          finalSellingPrice = Math.round(sp * 100);
        } else {
          finalSellingPrice = req.body.priceInRupees ? sp * 100 : sp;
        }
      }
      if (!Number.isInteger(finalSellingPrice) || finalSellingPrice <= 0) {
        return res.status(400).json({ message: 'Selling price must be a positive integer in paise (greater than 0)' });
      }
      product.sellingPrice = finalSellingPrice;
    }

    if (purchaseCost !== undefined || req.body.purchaseCostPaise !== undefined) {
      let finalPurchaseCost;
      if (req.body.purchaseCostPaise !== undefined) {
        finalPurchaseCost = Number(req.body.purchaseCostPaise);
      } else {
        const pc = Number(purchaseCost);
        if (!Number.isInteger(pc)) {
          finalPurchaseCost = Math.round(pc * 100);
        } else {
          finalPurchaseCost = req.body.priceInRupees ? pc * 100 : pc;
        }
      }
      if (!Number.isInteger(finalPurchaseCost) || finalPurchaseCost < 0) {
        return res.status(400).json({ message: 'Purchase cost price cannot be negative' });
      }
      product.purchaseCost = finalPurchaseCost;
    }
    if (unit !== undefined) product.unit = unit;
    if (packageSize !== undefined) product.packageSize = packageSize;
    if (barcode !== undefined) product.barcode = barcode;
    if (image !== undefined) product.image = image;
    if (images !== undefined) product.images = images;
    if (lowStockThreshold !== undefined) product.lowStockThreshold = Number(lowStockThreshold);
    if (isActive !== undefined) product.isActive = Boolean(isActive);
    if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);

    product.updatedBy = req.user?._id;
    const updated = await product.save();

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin: Delete product with referential integrity guard
// @route   DELETE /api/minuteman/admin/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res) => {
  try {
    const product = await MinuteManProduct.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Referential integrity: Check if any location has stock > 0
    const stockRecord = await MinuteManInventory.findOne({
      productId: product._id,
      $or: [{ currentStock: { $gt: 0 } }, { reservedStock: { $gt: 0 } }],
    });
    if (stockRecord) {
      return res.status(400).json({
        message: 'Cannot delete product: Active stock exists in one or more fulfilment locations. Deplete stock first or deactivate product.',
      });
    }

    // Referential integrity: Check if active orders reference this product
    const activeOrder = await MinuteManOrder.findOne({
      'items.productId': product._id,
      orderStatus: { $in: ['PLACED', 'ACCEPTED', 'PACKING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'] },
    });
    if (activeOrder) {
      return res.status(400).json({
        message: 'Cannot delete product: It is included in an active order in progress. Deactivate product instead.',
      });
    }

    // Clean up empty 0-stock inventory records
    await MinuteManInventory.deleteMany({ productId: product._id });
    await MinuteManProduct.findByIdAndDelete(product._id);

    res.json({ message: `Product ${product.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getProducts,
  getProductById,
  adminGetProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
