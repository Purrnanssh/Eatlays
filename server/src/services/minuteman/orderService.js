const mongoose = require('mongoose');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManProduct = require('../../models/minuteman/MinuteManProduct');
const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const inventoryService = require('./inventoryService');
const destinationService = require('./destinationService');
const allocationEngine = require('./allocationEngine');
const socketService = require('./socketService');

// 6-digit random order number generator
const generateOrderNumber = () => {
  return 'MM-' + Math.floor(100000 + Math.random() * 900000).toString();
};

// 4-digit delivery OTP generator
const generateDeliveryOtp = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

/**
 * Places a new Minute Man order with atomic inventory reservation and idempotency protection.
 * 
 * Strict Guarantees:
 * 1. Independent backend validation of prices and stock (Client values strictly ignored).
 * 2. Integer paise precision for all monetary fields.
 * 3. Atomic stock reservation preventing overselling under concurrency.
 * 4. Idempotency protection bound to authenticated student.
 * 5. Immutable snapshot of products at time of purchase.
 */
const placeOrder = async ({
  user,
  items,
  paymentMode,
  idempotencyKey,
  destinationHostelId,
  destinationBlockId,
  roomNumber,
  deliveryContact,
}) => {
  if (!user || !user._id) {
    throw new Error('Authentication required');
  }

  if (user.isActive === false) {
    throw new Error('Account is inactive. Please contact campus support.');
  }

  if (user.role === 'VENDOR') {
    throw new Error('Vendor accounts cannot place residential student delivery orders');
  }

  // 1. Idempotency Check: Return existing order if identical key was already submitted by this student
  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    const existingOrder = await MinuteManOrder.findOne({
      studentId: user._id,
      idempotencyKey: idempotencyKey.trim(),
    })
      .populate('hostelId', 'name hostelId')
      .populate('blockId', 'name blockId')
      .populate('inventoryLocationId', 'name locationId');

    if (existingOrder) {
      return {
        order: existingOrder,
        isIdempotentReplay: true,
      };
    }
  }

  // 2. Validate Items Array
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error('Order must contain at least one product item');
  }

  // 3. Validate Payment Method
  if (!['PREPAID', 'PAY_AFTER_DELIVERY'].includes(paymentMode)) {
    throw new Error('Invalid payment method. Must be PREPAID or PAY_AFTER_DELIVERY');
  }

  // 4. Resolve Residential Destination
  let hostel = null;
  let block = null;
  let finalRoomNumber = roomNumber ? String(roomNumber).trim() : '';
  let locationId = null;

  if (destinationHostelId && destinationBlockId) {
    if (!mongoose.Types.ObjectId.isValid(destinationHostelId) || !mongoose.Types.ObjectId.isValid(destinationBlockId)) {
      throw new Error('Invalid destination hostel or block ID format');
    }

    hostel = await MinuteManHostel.findById(destinationHostelId);
    if (!hostel || !hostel.isActive) {
      throw new Error('Selected hostel is invalid or inactive');
    }

    block = await MinuteManBlock.findOne({ _id: destinationBlockId, hostelId: hostel._id });
    if (!block || !block.isActive) {
      throw new Error('Selected block does not belong to this hostel or is inactive');
    }

    locationId = block.inventoryLocationId || hostel.inventoryLocationId;
    if (!finalRoomNumber && user.residentialRoomNumber) {
      finalRoomNumber = user.residentialRoomNumber;
    }
  } else {
    const destResult = await destinationService.resolveUserDestination(user);
    if (!destResult.resolved) {
      throw new Error(destResult.message || 'Residential delivery destination could not be resolved');
    }
    hostel = destResult.hostel;
    block = destResult.block;
    locationId = destResult.location?._id;
    if (!finalRoomNumber) {
      finalRoomNumber = destResult.roomNumber || '';
    }
  }

  if (!finalRoomNumber || !finalRoomNumber.trim()) {
    throw new Error('Room number is required for hostel room delivery');
  }

  if (!locationId) {
    throw new Error('No active fulfilment location is assigned to your residential block');
  }

  const locationDoc = await MinuteManLocation.findById(locationId);
  if (!locationDoc || !locationDoc.isActive) {
    throw new Error('Assigned fulfilment hub is currently inactive or offline');
  }

  // 5. Check Service Settings & Pay-After-Delivery Safeguards
  const settings = (await MinuteManSetting.findOne()) || {};
  if (settings.isServiceEnabled === false) {
    throw new Error('Minute Man service is temporarily paused for maintenance');
  }

  if (paymentMode === 'PAY_AFTER_DELIVERY') {
    if (settings.payAfterDeliveryEnabled === false) {
      throw new Error('Pay After Delivery is currently disabled by campus administration');
    }

    // Check overdue unpaid post-delivery orders
    const pendingPostDelivery = await MinuteManOrder.findOne({
      studentId: user._id,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
      orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
    });

    if (pendingPostDelivery) {
      throw new Error(
        `You have an overdue payment for order #${pendingPostDelivery.orderNumber}. Please clear it before placing a new Pay-After-Delivery order.`
      );
    }
  }

  // 6. Validate Products & Build Immutable Item Snapshot (Strictly Database Truth)
  let subtotal = 0;
  const validatedItems = [];

  // Group duplicate products safely
  const aggregatedMap = new Map();
  for (const item of items) {
    const pId = item.productId || item._id;
    if (!pId || !mongoose.Types.ObjectId.isValid(pId)) {
      throw new Error(`Invalid or malformed product ID: ${pId}`);
    }
    const strId = String(pId);
    const qty = Math.floor(Number(item.quantity));
    if (isNaN(qty) || qty <= 0) {
      throw new Error('Item quantity must be a positive integer greater than zero');
    }

    if (aggregatedMap.has(strId)) {
      aggregatedMap.set(strId, aggregatedMap.get(strId) + qty);
    } else {
      aggregatedMap.set(strId, qty);
    }
  }

  for (const [productId, quantity] of aggregatedMap.entries()) {
    const product = await MinuteManProduct.findById(productId);
    if (!product) {
      throw new Error(`Product not found: ${productId}`);
    }
    if (!product.isActive) {
      throw new Error(`Product '${product.name}' is currently inactive or discontinued`);
    }

    const pricePaise = product.sellingPrice;
    if (!Number.isInteger(pricePaise) || pricePaise <= 0) {
      throw new Error(`Product '${product.name}' has invalid pricing configuration`);
    }

    const itemSubtotal = pricePaise * quantity;
    subtotal += itemSubtotal;

    validatedItems.push({
      productId: product._id,
      name: product.name,
      brand: product.brand || '',
      packageSize: product.packageSize || '',
      unit: product.unit || 'pack',
      image: product.image || '',
      quantity,
      price: pricePaise,
      subtotal: itemSubtotal,
    });
  }

  // Delivery fee in integer paise (default: 1000 paise = ₹10.00)
  const deliveryFee = Number.isInteger(settings.defaultDeliveryFee)
    ? settings.defaultDeliveryFee
    : 1000;

  const total = subtotal + deliveryFee;

  // Enforce Max Pay-After-Delivery Order Limit (in paise)
  if (paymentMode === 'PAY_AFTER_DELIVERY') {
    const maxPadPaise = Number.isInteger(settings.maxPayAfterDeliveryOrderValue)
      ? settings.maxPayAfterDeliveryOrderValue
      : 30000; // 30000 paise = ₹300.00

    if (total > maxPadPaise) {
      throw new Error(
        `Order total (₹${(total / 100).toFixed(2)}) exceeds the Pay-After-Delivery maximum limit (₹${(maxPadPaise / 100).toFixed(2)}). Please choose Prepaid.`
      );
    }
  }

  // 7. Atomic Inventory Reservation & Order Persistence
  const orderNumber = generateOrderNumber();
  const deliveryOtp = generateDeliveryOtp();
  const expiryMinutes = settings.reservationExpiryMinutes || 15;
  const reservationExpiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  const orderId = new mongoose.Types.ObjectId();

  const newOrder = new MinuteManOrder({
    _id: orderId,
    orderNumber,
    studentId: user._id,
    hostelId: hostel._id,
    blockId: block._id,
    roomNumber: finalRoomNumber,
    deliveryContact: deliveryContact ? String(deliveryContact).trim() : (user.phone || ''),
    inventoryLocationId: locationDoc._id,
    items: validatedItems,
    subtotal,
    deliveryFee,
    total,
    reservationExpiresAt,
    reservationStatus: 'ACTIVE',
    paymentMode,
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
    deliveryOtp,
    idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : undefined,
    createdAt: new Date(),
    statusHistory: [
      {
        status: 'PLACED',
        previousStatus: null,
        timestamp: new Date(),
        actorId: user._id,
        actorRole: 'STUDENT',
        reason: 'Order placed by student',
      },
    ],
  });

  // Execute atomic stock reservation within transaction session
  await inventoryService.withTransaction(async (session) => {
    // 1. Reserve stock
    await inventoryService.reserveStock(
      locationDoc._id,
      validatedItems,
      newOrder._id,
      user._id,
      { session, idempotencyKey: idempotencyKey ? `RES-${newOrder._id}-${user._id}-${idempotencyKey}` : undefined }
    );

    // 2. Save order
    const saveOpts = session ? { session } : {};
    await newOrder.save(saveOpts);
  });

  // 8. Post-Commit Asynchronous Dispatch
  // Trigger Smart Allocation Engine
  setTimeout(() => {
    allocationEngine.initiateOrderAllocation(newOrder._id).catch((allocErr) => {
      console.error('[OrderService] Allocation trigger error:', allocErr.message);
    });
  }, 50);

  // Real-time notification to Student private room
  socketService.sendToUser(user._id, 'order:placed', {
    orderId: newOrder._id,
    orderNumber: newOrder.orderNumber,
    orderStatus: newOrder.orderStatus,
    total: newOrder.total,
    totalRupees: (newOrder.total / 100).toFixed(2),
  });

  // Real-time notification to Admin
  socketService.sendToAdmins('order:new', {
    orderId: newOrder._id,
    orderNumber: newOrder.orderNumber,
    hostelName: hostel.name,
    blockName: block.name,
    total: newOrder.total,
    paymentMode: newOrder.paymentMode,
    timestamp: new Date().toISOString(),
  });

  return {
    order: newOrder,
    isIdempotentReplay: false,
  };
};

module.exports = {
  placeOrder,
};
