const mongoose = require('mongoose');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');
const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const { resolveUserDestination } = require('./destinationService');

/**
 * Validates cart items against live MongoDB inventory without creating reservations
 * or altering stock levels.
 * 
 * Strict Privacy: Never exposes internal purchaseCost or supplier information.
 * Monetary Precision: Computes all line totals and subtotal in integer paise.
 */
const validateCart = async ({ user, items, destinationHostelId, destinationBlockId }) => {
  if (!items || !Array.isArray(items)) {
    return {
      isValid: false,
      error: 'Items list is required and must be an array',
      items: [],
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
  }

  // 1. Resolve Delivery Destination and Fulfilment Location
  let resolvedDestination = null;
  let locationId = null;
  let locationDoc = null;

  if (destinationHostelId && destinationBlockId) {
    if (!mongoose.Types.ObjectId.isValid(destinationHostelId) || !mongoose.Types.ObjectId.isValid(destinationBlockId)) {
      return {
        isValid: false,
        error: 'Invalid hostel or block identifier format',
        items: [],
        subtotalPaise: 0,
        subtotalRupees: 0,
      };
    }

    const hostel = await MinuteManHostel.findById(destinationHostelId);
    if (!hostel || !hostel.isActive) {
      return {
        isValid: false,
        error: 'Selected hostel is invalid or inactive',
        items: [],
        subtotalPaise: 0,
        subtotalRupees: 0,
      };
    }

    const block = await MinuteManBlock.findOne({ _id: destinationBlockId, hostelId: hostel._id });
    if (!block || !block.isActive) {
      return {
        isValid: false,
        error: 'Selected block does not belong to this hostel or is inactive',
        items: [],
        subtotalPaise: 0,
        subtotalRupees: 0,
      };
    }

    locationId = block.inventoryLocationId || hostel.inventoryLocationId;
    resolvedDestination = {
      hostel: { _id: hostel._id, hostelId: hostel.hostelId, name: hostel.name },
      block: { _id: block._id, blockId: block.blockId, name: block.name },
    };
  } else if (user) {
    const destResult = await resolveUserDestination(user);
    if (!destResult.resolved) {
      return {
        isValid: false,
        error: destResult.message || 'Residential destination could not be resolved',
        items: [],
        subtotalPaise: 0,
        subtotalRupees: 0,
      };
    }
    resolvedDestination = {
      hostel: destResult.hostel,
      block: destResult.block,
      roomNumber: destResult.roomNumber,
    };
    locationId = destResult.location?._id;
  } else {
    return {
      isValid: false,
      error: 'Authenticated user or explicit destination hostel and block is required',
      items: [],
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
  }

  if (!locationId) {
    return {
      isValid: false,
      error: 'No active fulfilment location configured for this destination',
      items: [],
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
  }

  locationDoc = await MinuteManLocation.findById(locationId);
  if (!locationDoc || !locationDoc.isActive) {
    return {
      isValid: false,
      error: 'Assigned fulfilment hub is currently inactive or offline',
      items: [],
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
  }

  if (items.length === 0) {
    return {
      isValid: true,
      location: {
        id: locationDoc._id,
        locationId: locationDoc.locationId,
        name: locationDoc.name,
      },
      destination: resolvedDestination,
      items: [],
      subtotalPaise: 0,
      subtotalRupees: 0,
      totalItemCount: 0,
    };
  }

  // 2. Aggregate duplicate product IDs safely to prevent over-allocation bypass
  const aggregatedMap = new Map();
  for (const rawItem of items) {
    const rawId = rawItem.productId || rawItem._id;
    const strId = rawId ? String(rawId) : `invalid_${Math.random()}`;
    const qty = Number(rawItem.quantity);

    if (aggregatedMap.has(strId)) {
      const existing = aggregatedMap.get(strId);
      existing.rawQuantities.push(rawItem.quantity);
      existing.totalQuantity += isNaN(qty) ? 0 : qty;
    } else {
      aggregatedMap.set(strId, {
        rawId,
        rawQuantities: [rawItem.quantity],
        totalQuantity: isNaN(qty) ? 0 : qty,
        hasInvalidQty: isNaN(qty) || !Number.isInteger(qty) || qty <= 0,
      });
    }
  }

  // 3. Validate items individually
  const validatedItems = [];
  let subtotalPaise = 0;
  let allItemsValid = true;

  for (const [key, agg] of aggregatedMap.entries()) {
    const rawId = agg.rawId;

    // Check ObjectId validity
    if (!rawId || !mongoose.Types.ObjectId.isValid(rawId)) {
      allItemsValid = false;
      validatedItems.push({
        productId: rawId || null,
        name: 'Unknown Product',
        requestedQuantity: agg.totalQuantity,
        availableQuantity: 0,
        unitPricePaise: 0,
        unitPriceRupees: 0,
        lineTotalPaise: 0,
        lineTotalRupees: 0,
        isAvailable: false,
        isValid: false,
        error: 'Malformed or invalid product ID format',
      });
      continue;
    }

    // Check quantity validity
    if (agg.hasInvalidQty || agg.totalQuantity <= 0) {
      allItemsValid = false;
      validatedItems.push({
        productId: rawId,
        name: 'Invalid Quantity Product',
        requestedQuantity: agg.totalQuantity,
        availableQuantity: 0,
        unitPricePaise: 0,
        unitPriceRupees: 0,
        lineTotalPaise: 0,
        lineTotalRupees: 0,
        isAvailable: false,
        isValid: false,
        error: 'Quantity must be a positive integer',
      });
      continue;
    }

    // Query product (Conceal purchaseCost)
    const product = await MinuteManProduct.findById(rawId)
      .select('-purchaseCost')
      .populate('categoryId', 'name icon');

    if (!product) {
      allItemsValid = false;
      validatedItems.push({
        productId: rawId,
        name: 'Product Not Found',
        requestedQuantity: agg.totalQuantity,
        availableQuantity: 0,
        unitPricePaise: 0,
        unitPriceRupees: 0,
        lineTotalPaise: 0,
        lineTotalRupees: 0,
        isAvailable: false,
        isValid: false,
        error: 'Product does not exist in the catalogue',
      });
      continue;
    }

    if (!product.isActive) {
      allItemsValid = false;
      validatedItems.push({
        productId: product._id,
        name: product.name,
        requestedQuantity: agg.totalQuantity,
        availableQuantity: 0,
        unitPricePaise: product.sellingPrice,
        unitPriceRupees: product.sellingPrice / 100,
        lineTotalPaise: 0,
        lineTotalRupees: 0,
        isAvailable: false,
        isValid: false,
        error: 'Product is currently inactive or discontinued',
      });
      continue;
    }

    // Query location-specific stock
    const inventory = await MinuteManInventory.findOne({
      locationId: locationDoc._id,
      productId: product._id,
    });

    const currentStock = inventory ? (inventory.currentStock || 0) : 0;
    const reservedStock = inventory ? (inventory.reservedStock || 0) : 0;
    const availableQuantity = Math.max(0, currentStock - reservedStock);

    const isAvailable = availableQuantity >= agg.totalQuantity;
    const itemValid = isAvailable;

    if (!itemValid) {
      allItemsValid = false;
    }

    const unitPricePaise = product.sellingPrice;
    const lineTotalPaise = unitPricePaise * agg.totalQuantity;

    if (itemValid) {
      subtotalPaise += lineTotalPaise;
    }

    let errorMsg = null;
    if (availableQuantity === 0) {
      errorMsg = 'Out of stock at your fulfilment hub';
    } else if (availableQuantity < agg.totalQuantity) {
      errorMsg = `Only ${availableQuantity} units available in stock (requested ${agg.totalQuantity})`;
    }

    validatedItems.push({
      productId: product._id,
      name: product.name,
      brand: product.brand || '',
      image: product.image || '',
      unit: product.unit || 'pack',
      packageSize: product.packageSize || '',
      category: product.categoryId?.name || '',
      requestedQuantity: agg.totalQuantity,
      availableQuantity,
      unitPricePaise,
      unitPriceRupees: unitPricePaise / 100,
      lineTotalPaise: itemValid ? lineTotalPaise : 0,
      lineTotalRupees: itemValid ? (lineTotalPaise / 100) : 0,
      isAvailable,
      isValid: itemValid,
      error: errorMsg,
    });
  }

  const subtotalRupees = Number((subtotalPaise / 100).toFixed(2));
  const totalItemCount = validatedItems.reduce((acc, item) => acc + (item.isValid ? item.requestedQuantity : 0), 0);

  return {
    isValid: allItemsValid,
    location: {
      id: locationDoc._id,
      locationId: locationDoc.locationId,
      name: locationDoc.name,
    },
    destination: resolvedDestination,
    items: validatedItems,
    subtotalPaise,
    subtotalRupees,
    totalItemCount,
  };
};

module.exports = {
  validateCart,
};
