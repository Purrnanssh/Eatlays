const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManAssignment = require('../../models/minuteman/MinuteManAssignment');
const MinuteManNotification = require('../../models/minuteman/MinuteManNotification');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const socketService = require('./socketService');

// Active in-memory timers for wave expirations (cleared when accepted/rejected)
const activeTimers = new Map();

/**
 * Helper to fetch settings
 */
const getSettings = async () => {
  let settings = await MinuteManSetting.findOne();
  if (!settings) {
    settings = await MinuteManSetting.create({});
  }
  return settings;
};

/**
 * Persist notification in MongoDB for partner
 */
const createPartnerNotification = async (partner, title, message, type, order, metadata = {}) => {
  try {
    const notification = await MinuteManNotification.create({
      recipientUserId: partner.userId,
      recipientPartnerId: partner._id,
      type,
      title,
      message,
      referenceOrderId: order._id,
      metadata: {
        orderNumber: order.orderNumber,
        hostelId: order.hostelId,
        blockId: order.blockId,
        roomNumber: order.roomNumber,
        total: order.total,
        ...metadata,
      },
    });
    return notification;
  } catch (err) {
    console.error('Error creating partner notification:', err.message);
  }
};

/**
 * Step 1-4: Start allocation for a newly placed order
 */
const initiateOrderAllocation = async (orderId) => {
  const order = await MinuteManOrder.findById(orderId)
    .populate('hostelId', 'name hostelId')
    .populate('blockId', 'name blockId');

  if (!order || order.orderStatus !== 'PLACED' || order.assignedPartnerId) {
    return;
  }

  const settings = await getSettings();
  const primaryWindowSec = settings.primaryAcceptanceWindowSeconds || 15;
  const maxActive = settings.maxActiveOrdersPerPartner || 2;

  // Step 2: Find all eligible, approved, online partners in the SAME primary block
  const blockPartners = await MinuteManPartner.find({
    hostelId: order.hostelId._id,
    primaryBlockId: order.blockId._id,
    verificationStatus: 'APPROVED',
    isOnline: true,
    activeOrdersCount: { $lt: maxActive },
  });

  if (blockPartners.length === 0) {
    // Step 5/6: Immediate fallback if no primary block partners are available
    console.log(`[Allocation] No block partners available for order ${order.orderNumber}. Triggering immediate fallback.`);
    return await triggerHostelFallback(orderId, 'NO_PRIMARY_BLOCK_PARTNERS');
  }

  const waveExpiresAt = new Date(Date.now() + primaryWindowSec * 1000);

  // Create Assignment record
  const assignment = await MinuteManAssignment.create({
    orderId: order._id,
    attemptWave: 'PRIMARY_BLOCK',
    targetedPartnerIds: blockPartners.map((p) => p._id),
    waveExpiresAt,
    status: 'PENDING',
  });

  // Step 3: Notify primary block partners immediately
  const payload = {
    assignmentId: assignment._id,
    orderId: order._id,
    orderNumber: order.orderNumber,
    hostelName: order.hostelId.name,
    blockName: order.blockId.name,
    roomNumber: order.roomNumber,
    itemsCount: order.items.length,
    total: order.total,
    wave: 'PRIMARY_BLOCK',
    expiresAt: waveExpiresAt.toISOString(),
    windowSeconds: primaryWindowSec,
  };

  for (const partner of blockPartners) {
    await createPartnerNotification(
      partner,
      'New Priority Block Order Request!',
      `Order #${order.orderNumber} in your block (${order.blockId.name}) is ready for delivery.`,
      'NEW_ORDER_ASSIGNMENT',
      order,
      { assignmentId: assignment._id, windowSeconds: primaryWindowSec }
    );
    socketService.sendToPartner(partner._id, 'order:assignment_request', payload);
  }

  // Set timeout for Primary Block Wave
  const timerKey = `order:${orderId}:wave:PRIMARY_BLOCK`;
  if (activeTimers.has(timerKey)) {
    clearTimeout(activeTimers.get(timerKey));
  }

  const timer = setTimeout(async () => {
    activeTimers.delete(timerKey);
    await handleWaveTimeout(orderId, assignment._id, 'PRIMARY_BLOCK');
  }, primaryWindowSec * 1000);

  activeTimers.set(timerKey, timer);
  return assignment;
};

/**
 * Step 5/6/7: Trigger Hostel-Wide Fallback Pool
 */
const triggerHostelFallback = async (orderId, triggerReason = 'FALLBACK_ACTIVATED') => {
  const order = await MinuteManOrder.findById(orderId)
    .populate('hostelId', 'name hostelId')
    .populate('blockId', 'name blockId');

  if (!order || order.orderStatus !== 'PLACED' || order.assignedPartnerId) {
    return;
  }

  const settings = await getSettings();
  const fallbackWindowSec = settings.fallbackAcceptanceWindowSeconds || 30;
  const maxActive = settings.maxActiveOrdersPerPartner || 2;

  // Retrieve any partners who explicitly rejected in previous waves
  const pastAssignments = await MinuteManAssignment.find({ orderId: order._id });
  const alreadyRejectedPartnerIds = new Set();
  pastAssignments.forEach((a) => {
    (a.rejectedByPartnerIds || []).forEach((r) => {
      if (r?.partnerId) alreadyRejectedPartnerIds.add(r.partnerId.toString());
    });
  });

  // Find all eligible online approved partners in the SAME hostel (excluding those who explicitly rejected)
  const hostelPartners = await MinuteManPartner.find({
    hostelId: order.hostelId._id,
    verificationStatus: 'APPROVED',
    isOnline: true,
    activeOrdersCount: { $lt: maxActive },
    _id: { $nin: Array.from(alreadyRejectedPartnerIds) },
  });

  if (hostelPartners.length === 0) {
    // Step 9: Alert Admin if no fallback partners are available
    console.log(`[Allocation] No hostel fallback partners available for order ${order.orderNumber}. Alerting Admin.`);
    return await triggerManualAdminAlert(orderId, 'NO_HOSTEL_PARTNERS_AVAILABLE');
  }

  const waveExpiresAt = new Date(Date.now() + fallbackWindowSec * 1000);

  const assignment = await MinuteManAssignment.create({
    orderId: order._id,
    attemptWave: 'HOSTEL_FALLBACK',
    targetedPartnerIds: hostelPartners.map((p) => p._id),
    waveExpiresAt,
    status: 'PENDING',
  });

  const payload = {
    assignmentId: assignment._id,
    orderId: order._id,
    orderNumber: order.orderNumber,
    hostelName: order.hostelId.name,
    blockName: order.blockId.name,
    roomNumber: order.roomNumber,
    itemsCount: order.items.length,
    total: order.total,
    wave: 'HOSTEL_FALLBACK',
    expiresAt: waveExpiresAt.toISOString(),
    windowSeconds: fallbackWindowSec,
    reason: triggerReason,
  };

  // Step 7: Notify eligible online partners from every other block within same hostel
  for (const partner of hostelPartners) {
    await createPartnerNotification(
      partner,
      'Hostel Fallback Delivery Request!',
      `Order #${order.orderNumber} in ${order.hostelId.name} (${order.blockId.name}) is open for fallback pickup.`,
      'FALLBACK_ASSIGNMENT',
      order,
      { assignmentId: assignment._id, windowSeconds: fallbackWindowSec }
    );
    socketService.sendToPartner(partner._id, 'order:assignment_request', payload);
  }

  const timerKey = `order:${orderId}:wave:HOSTEL_FALLBACK`;
  if (activeTimers.has(timerKey)) {
    clearTimeout(activeTimers.get(timerKey));
  }

  const timer = setTimeout(async () => {
    activeTimers.delete(timerKey);
    await handleWaveTimeout(orderId, assignment._id, 'HOSTEL_FALLBACK');
  }, fallbackWindowSec * 1000);

  activeTimers.set(timerKey, timer);
  return assignment;
};

/**
 * Handle wave timer expiration
 */
const handleWaveTimeout = async (orderId, assignmentId, wave) => {
  const assignment = await MinuteManAssignment.findById(assignmentId);
  if (!assignment || assignment.status !== 'PENDING') {
    return;
  }

  // Check if order was already claimed
  const order = await MinuteManOrder.findById(orderId);
  if (!order || order.assignedPartnerId || order.orderStatus !== 'PLACED') {
    assignment.status = 'TIMED_OUT';
    await assignment.save();
    return;
  }

  assignment.status = 'TIMED_OUT';
  await assignment.save();

  if (wave === 'PRIMARY_BLOCK') {
    console.log(`[Allocation] Primary block window expired for order ${order.orderNumber}. Activating hostel-wide fallback.`);
    await triggerHostelFallback(orderId, 'PRIMARY_BLOCK_TIMED_OUT');
  } else if (wave === 'HOSTEL_FALLBACK') {
    console.log(`[Allocation] Hostel fallback window expired for order ${order.orderNumber}. Alerting Admin.`);
    await triggerManualAdminAlert(orderId, 'HOSTEL_FALLBACK_TIMED_OUT');
  }
};

/**
 * Step 4 & 8: First eligible partner to accept gets the order (Atomic concurrency safe)
 */
const handlePartnerAccept = async (orderId, partnerId) => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  if (partner.verificationStatus !== 'APPROVED') {
    throw new Error('Partner is not verified or approved');
  }

  if (!partner.isOnline) {
    throw new Error('Partner is currently offline');
  }

  const settings = await getSettings();
  const partnerActive = (typeof partner.activeOrdersCount === 'number' && !isNaN(partner.activeOrdersCount))
    ? partner.activeOrdersCount
    : (partner.currentActiveOrders || 0);
  if (partnerActive >= (partner.maxActiveOrders || settings.maxActiveOrdersPerPartner || 2)) {
    throw new Error('Partner has reached maximum active orders limit');
  }

  const order = await MinuteManOrder.findById(orderId);
  if (!order) {
    throw new Error('Order not found');
  }

  // Fast check: If already accepted or not PLACED
  if (order.assignedPartnerId || !['PLACED', 'ASSIGNMENT_PENDING'].includes(order.orderStatus)) {
    throw new Error('Order has already been accepted by another partner');
  }

  // Cross-hostel guard: Partner MUST belong to the same hostel as the order
  const orderHostelId = (order.hostelId?._id || order.hostelId).toString();
  if (partner.hostelId.toString() !== orderHostelId) {
    throw new Error('Cross-hostel allocation violation: Partner does not belong to this hostel');
  }

  // Find active assignment
  const assignment = await MinuteManAssignment.findOne({
    orderId,
    status: 'PENDING',
  }).sort({ createdAt: -1 });

  if (!assignment) {
    throw new Error('No active assignment window for this order');
  }

  // Backend enforced expiration
  if (new Date() > new Date(assignment.waveExpiresAt)) {
    throw new Error('Assignment acceptance window has expired');
  }

  // ATOMIC LOCK: Concurrency-safe atomic check-and-set
  const updatedOrder = await MinuteManOrder.findOneAndUpdate(
    {
      _id: orderId,
      orderStatus: { $in: ['PLACED', 'ASSIGNMENT_PENDING'] },
      assignedPartnerId: null,
    },
    {
      $set: {
        assignedPartnerId: partner._id,
        orderStatus: 'ACCEPTED',
      },
      $push: {
        statusHistory: {
          status: 'ACCEPTED',
          previousStatus: order.orderStatus,
          timestamp: new Date(),
          actorId: partner.userId || partner._id,
          actorRole: 'PARTNER',
          reason: 'Accepted by delivery partner',
        },
      },
    },
    { new: true }
  ).populate('hostelId', 'name hostelId').populate('blockId', 'name blockId');

  if (!updatedOrder) {
    throw new Error('Order has already been accepted by another partner');
  }

  // Clear timers
  const primaryTimerKey = `order:${orderId}:wave:PRIMARY_BLOCK`;
  const fallbackTimerKey = `order:${orderId}:wave:HOSTEL_FALLBACK`;
  if (activeTimers.has(primaryTimerKey)) {
    clearTimeout(activeTimers.get(primaryTimerKey));
    activeTimers.delete(primaryTimerKey);
  }
  if (activeTimers.has(fallbackTimerKey)) {
    clearTimeout(activeTimers.get(fallbackTimerKey));
    activeTimers.delete(fallbackTimerKey);
  }

  // Update assignment status
  assignment.status = 'ACCEPTED';
  assignment.acceptedByPartnerId = partner._id;
  await assignment.save();

  // Update partner active orders count
  partner.currentActiveOrders = (partner.currentActiveOrders || 0) + 1;
  if (typeof partner.activeOrdersCount === 'number' && !isNaN(partner.activeOrdersCount)) {
    partner.activeOrdersCount += 1;
  }
  await partner.save();

  // Notify order room and student
  socketService.sendToOrder(orderId, 'order:status_update', {
    orderId: updatedOrder._id,
    orderNumber: updatedOrder.orderNumber,
    orderStatus: 'ACCEPTED',
    partner: {
      name: partner.studentId,
      phone: partner.phone,
    },
  });

  socketService.sendToUser(updatedOrder.studentId, 'order:status_update', {
    orderId: updatedOrder._id,
    orderNumber: updatedOrder.orderNumber,
    orderStatus: 'ACCEPTED',
  });

  // Notify other targeted partners that order has been claimed
  if (assignment.targetedPartnerIds && assignment.targetedPartnerIds.length > 0) {
    for (const targetedId of assignment.targetedPartnerIds) {
      if (targetedId.toString() !== partner._id.toString()) {
        socketService.sendToPartner(targetedId, 'order:assignment_claimed', {
          orderId: updatedOrder._id,
          orderNumber: updatedOrder.orderNumber,
          claimedBy: partner._id,
        });
      }
    }
  }

  return updatedOrder;
};

/**
 * Step 5: Partner rejects the order
 * If all primary block partners reject, immediately triggers fallback without waiting for timer!
 */
const handlePartnerReject = async (orderId, partnerId, reason = 'Busy') => {
  const assignment = await MinuteManAssignment.findOne({
    orderId,
    status: 'PENDING',
  }).sort({ createdAt: -1 });

  if (!assignment) {
    return { success: false, message: 'No pending assignment for this order' };
  }

  // Record rejection
  assignment.rejectedByPartnerIds.push({
    partnerId,
    rejectedAt: new Date(),
    reason,
  });

  await MinuteManPartner.findByIdAndUpdate(partnerId, {
    $inc: { rejectedOrdersCount: 1 },
  });

  // Check if ALL targeted partners in this wave have rejected
  const targetedSet = new Set(assignment.targetedPartnerIds.map((id) => id.toString()));
  const rejectedSet = new Set(assignment.rejectedByPartnerIds.map((r) => r.partnerId.toString()));

  const allRejected = Array.from(targetedSet).every((id) => rejectedSet.has(id));

  if (allRejected) {
    assignment.status = 'REJECTED_ALL';
    await assignment.save();

    // Clear wave timer
    const primaryTimerKey = `order:${orderId}:wave:PRIMARY_BLOCK`;
    const fallbackTimerKey = `order:${orderId}:wave:HOSTEL_FALLBACK`;
    if (activeTimers.has(primaryTimerKey)) {
      clearTimeout(activeTimers.get(primaryTimerKey));
      activeTimers.delete(primaryTimerKey);
    }
    if (activeTimers.has(fallbackTimerKey)) {
      clearTimeout(activeTimers.get(fallbackTimerKey));
      activeTimers.delete(fallbackTimerKey);
    }

    if (assignment.attemptWave === 'PRIMARY_BLOCK') {
      console.log(`[Allocation] All primary block partners explicitly rejected order ${orderId}. Triggering immediate fallback!`);
      await triggerHostelFallback(orderId, 'ALL_PRIMARY_BLOCK_REJECTED');
    } else if (assignment.attemptWave === 'HOSTEL_FALLBACK') {
      console.log(`[Allocation] All hostel fallback partners explicitly rejected order ${orderId}. Alerting Admin!`);
      await triggerManualAdminAlert(orderId, 'ALL_HOSTEL_PARTNERS_REJECTED');
    }
  } else {
    await assignment.save();
  }

  return { success: true, allRejected };
};

/**
 * Step 9: Alert Master Admin for manual assignment
 */
const triggerManualAdminAlert = async (orderId, alertReason) => {
  const order = await MinuteManOrder.findById(orderId)
    .populate('hostelId', 'name hostelId')
    .populate('blockId', 'name blockId')
    .populate('studentId', 'name email');

  if (!order || order.assignedPartnerId) {
    return;
  }

  const payload = {
    orderId: order._id,
    orderNumber: order.orderNumber,
    hostelName: order.hostelId.name,
    blockName: order.blockId.name,
    roomNumber: order.roomNumber,
    studentName: order.studentId?.name,
    total: order.total,
    reason: alertReason,
    timestamp: new Date().toISOString(),
  };

  // Broadcast to Admin Socket room
  socketService.sendToAdmins('order:manual_assignment_required', payload);
  console.log(`[Allocation Alert] Manual Admin Assignment Required for #${order.orderNumber}: ${alertReason}`);
};

/**
 * Admin Manual Assignment
 */
const adminManualAssign = async (orderId, partnerId, adminUserId) => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  if (partner.verificationStatus !== 'APPROVED') {
    throw new Error('Partner must be verified and approved');
  }

  const order = await MinuteManOrder.findById(orderId)
    .populate('hostelId', 'name hostelId')
    .populate('blockId', 'name blockId');

  if (!order) {
    throw new Error('Order not found');
  }

  // Cross-hostel guard
  const targetHostelId = (order.hostelId?._id || order.hostelId).toString();
  if (partner.hostelId.toString() !== targetHostelId) {
    throw new Error('Cannot assign partner from a different hostel');
  }

  // Concurrency-safe atomic assign
  const updatedOrder = await MinuteManOrder.findOneAndUpdate(
    { _id: orderId },
    {
      $set: {
        assignedPartnerId: partner._id,
        orderStatus: 'ACCEPTED',
      },
      $push: {
        statusHistory: {
          status: 'ACCEPTED',
          previousStatus: order.orderStatus,
          timestamp: new Date(),
          actorId: adminUserId,
          actorRole: 'ADMIN',
          reason: 'Manually assigned by administrator',
        },
      },
    },
    { new: true }
  );

  // Clear any pending timers
  const primaryTimerKey = `order:${orderId}:wave:PRIMARY_BLOCK`;
  const fallbackTimerKey = `order:${orderId}:wave:HOSTEL_FALLBACK`;
  if (activeTimers.has(primaryTimerKey)) {
    clearTimeout(activeTimers.get(primaryTimerKey));
    activeTimers.delete(primaryTimerKey);
  }
  if (activeTimers.has(fallbackTimerKey)) {
    clearTimeout(activeTimers.get(fallbackTimerKey));
    activeTimers.delete(fallbackTimerKey);
  }

  // Record assignment
  await MinuteManAssignment.create({
    orderId: order._id,
    attemptWave: 'MANUAL_ADMIN',
    targetedPartnerIds: [partner._id],
    waveExpiresAt: new Date(),
    status: 'MANUALLY_ASSIGNED',
    acceptedByPartnerId: partner._id,
  });

  // Increment partner active orders count
  partner.activeOrdersCount += 1;
  await partner.save();

  // Notify Partner and Student
  await createPartnerNotification(
    partner,
    'Admin Assigned Order',
    `You have been manually assigned order #${order.orderNumber} by Campus Administration.`,
    'NEW_ORDER_ASSIGNMENT',
    order,
    { assignedByAdmin: true }
  );

  socketService.sendToPartner(partner._id, 'order:assigned', {
    orderId: updatedOrder._id,
    orderNumber: updatedOrder.orderNumber,
    hostelName: order.hostelId.name,
    blockName: order.blockId.name,
    roomNumber: order.roomNumber,
  });

  socketService.sendToUser(updatedOrder.studentId, 'order:status_update', {
    orderId: updatedOrder._id,
    orderNumber: updatedOrder.orderNumber,
    orderStatus: 'ACCEPTED',
  });

  return updatedOrder;
};

/**
 * Scans for pending assignments that expired while the server was down or during background intervals.
 * Advances Wave 1 to Wave 2, and Wave 2 to Admin Alert.
 */
const recoverPendingAssignments = async () => {
  let count = 0;
  try {
    const now = new Date();
    const expiredAssignments = await MinuteManAssignment.find({
      status: 'PENDING',
      waveExpiresAt: { $lte: now },
    });

    for (const assignment of expiredAssignments) {
      count++;
      assignment.status = 'TIMED_OUT';
      await assignment.save();

      const order = await MinuteManOrder.findById(assignment.orderId);
      if (!order || order.assignedPartnerId || !['PLACED', 'ASSIGNMENT_PENDING'].includes(order.orderStatus)) {
        continue;
      }

      if (assignment.attemptWave === 'PRIMARY_BLOCK') {
        console.log(`[Assignment Recovery] Advancing order #${order.orderNumber} to HOSTEL_FALLBACK`);
        await triggerHostelFallback(order._id, 'RECOVERED_WAVE1_TIMEOUT');
      } else if (assignment.attemptWave === 'HOSTEL_FALLBACK') {
        console.log(`[Assignment Recovery] Escalating order #${order.orderNumber} to MANUAL_ADMIN`);
        await triggerManualAdminAlert(order._id, 'RECOVERED_WAVE2_TIMEOUT');
      }
    }
  } catch (err) {
    console.error('[Assignment Recovery] Error recovering assignments:', err.message);
  }
  return count;
};

module.exports = {
  initiateOrderAllocation,
  triggerHostelFallback,
  handlePartnerAccept,
  handlePartnerReject,
  adminManualAssign,
  triggerManualAdminAlert,
  recoverPendingAssignments,
  clearAllTimers: () => {
    activeTimers.forEach((t) => clearTimeout(t));
    activeTimers.clear();
  },
};
