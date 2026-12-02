const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManNotification = require('../../models/minuteman/MinuteManNotification');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');

let io = null;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(' ')[1] ||
        socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      // Verify JWT token using application secret
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !decoded.id) {
        return next(new Error('Invalid token payload'));
      }

      // Fetch user from DB - never trust client-supplied identity
      const user = await User.findById(decoded.id).select('name email role isActive tokenVersion');
      if (!user || user.isActive === false) {
        return next(new Error('Authenticated user not found or deactivated'));
      }
      if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
        return next(new Error('Session expired. Please reconnect with a fresh token.'));
      }

      socket.userId = user._id.toString();
      socket.user = user;

      // Look up partner status from database directly
      const partner = await MinuteManPartner.findOne({ userId: user._id });
      socket.partner = partner;
      socket.isApprovedPartner = Boolean(
        partner &&
        (partner.verificationStatus === 'APPROVED' || partner.applicationStatus === 'APPROVED') &&
        partner.verificationStatus !== 'SUSPENDED' &&
        !partner.isSuspended &&
        partner.isActive
      );

      next();
    } catch (err) {
      return next(new Error('Invalid authentication token: ' + err.message));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`[Socket] Authenticated user connected: ${socket.user.name} (${userId})`);

    // 1. Join secure user-specific room
    socket.join(`user:${userId}`);

    // 2. Join admin room if user role is ADMIN or MASTER_ADMIN
    if (['ADMIN', 'MASTER_ADMIN'].includes(socket.user.role)) {
      socket.join('role:admin');
    }

    // 3. If user is an approved delivery partner, automatically join verified dispatch rooms
    if (socket.isApprovedPartner && socket.partner) {
      socket.join(`partner:${socket.partner._id.toString()}`);
      socket.join(`hostel:${socket.partner.hostelId.toString()}`);
      if (socket.partner.primaryBlockId) {
        socket.join(`hostel:${socket.partner.hostelId.toString()}:block:${socket.partner.primaryBlockId.toString()}`);
      }
      console.log(`[Socket] Approved Partner ${socket.partner.studentId} joined dispatch rooms for hostel ${socket.partner.hostelId}`);
    }

    // 4. Partner explicit registration handler - strictly derived from DB, never trusting client parameters
    socket.on('partner:register_rooms', (clientData, callback) => {
      if (!socket.isApprovedPartner || !socket.partner) {
        const errorMsg = 'Unauthorized: Only approved delivery partners can access dispatch rooms';
        if (typeof callback === 'function') callback({ success: false, error: errorMsg });
        return socket.emit('partner:error', { message: errorMsg });
      }

      // Join verified DB rooms
      socket.join(`partner:${socket.partner._id.toString()}`);
      socket.join(`hostel:${socket.partner.hostelId.toString()}`);
      if (socket.partner.primaryBlockId) {
        socket.join(`hostel:${socket.partner.hostelId.toString()}:block:${socket.partner.primaryBlockId.toString()}`);
      }

      const resData = {
        partnerId: socket.partner._id,
        hostelId: socket.partner.hostelId,
        blockId: socket.partner.primaryBlockId,
      };

      if (typeof callback === 'function') callback({ success: true, ...resData });
      socket.emit('partner:registered', resData);
    });

    // 5. Persistent notification retrieval upon reconnect or client request
    socket.on('notifications:fetch_unread', async (data, callback) => {
      try {
        const query = {
          $or: [
            { recipientUserId: socket.userId },
            ...(socket.partner ? [{ recipientPartnerId: socket.partner._id }] : []),
          ],
          isRead: false,
        };

        const notifications = await MinuteManNotification.find(query)
          .sort({ createdAt: -1 })
          .limit(30);

        if (typeof callback === 'function') {
          callback({ success: true, notifications });
        } else {
          socket.emit('notifications:unread_list', notifications);
        }
      } catch (err) {
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    // Automatically emit unread notification count on connect
    try {
      const query = {
        $or: [
          { recipientUserId: socket.userId },
          ...(socket.partner ? [{ recipientPartnerId: socket.partner._id }] : []),
        ],
        isRead: false,
      };
      const unreadCount = await MinuteManNotification.countDocuments(query);
      if (unreadCount > 0) {
        socket.emit('notifications:badge', { count: unreadCount });
      }
    } catch (e) {
      // Non-blocking notification sync
    }

    // 6. Secure Order Room Joining - prevents unauthorized students from eavesdropping on private student rooms
    socket.on('order:join', async ({ orderId }, callback) => {
      try {
        if (!orderId) {
          if (typeof callback === 'function') callback({ success: false, error: 'orderId is required' });
          return;
        }

        const order = await MinuteManOrder.findById(orderId).select('studentId assignedPartnerId');
        if (!order) {
          if (typeof callback === 'function') callback({ success: false, error: 'Order not found' });
          return;
        }

        const isOwner = order.studentId.toString() === socket.userId;
        const isAssignedPartner =
          socket.partner &&
          order.assignedPartnerId &&
          order.assignedPartnerId.toString() === socket.partner._id.toString();
        const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(socket.user.role);

        if (!isOwner && !isAssignedPartner && !isAdmin) {
          const err = 'Unauthorized: Access to this order room is restricted';
          if (typeof callback === 'function') callback({ success: false, error: err });
          return socket.emit('order:error', { message: err });
        }

        socket.join(`order:${orderId}`);
        if (typeof callback === 'function') callback({ success: true, orderId });
      } catch (err) {
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    socket.on('order:leave', ({ orderId }) => {
      if (orderId) socket.leave(`order:${orderId}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User disconnected: ${socket.userId} (${reason})`);
    });
  });

  return io;
};

const getIO = () => {
  return io;
};

// Real-time dispatch helpers
const sendToUser = (userId, event, data) => {
  if (io && userId) {
    io.to(`user:${userId.toString()}`).emit(event, data);
  }
};

const sendToPartner = (partnerId, event, data) => {
  if (io && partnerId) {
    io.to(`partner:${partnerId.toString()}`).emit(event, data);
  }
};

const sendToBlockPartners = (hostelId, blockId, event, data) => {
  if (io && hostelId && blockId) {
    io.to(`hostel:${hostelId.toString()}:block:${blockId.toString()}`).emit(event, data);
  }
};

const sendToHostelPartners = (hostelId, event, data) => {
  if (io && hostelId) {
    io.to(`hostel:${hostelId.toString()}`).emit(event, data);
  }
};

const sendToAdmins = (event, data) => {
  if (io) {
    io.to('role:admin').emit(event, data);
  }
};

const sendToOrder = (orderId, event, data) => {
  if (io && orderId) {
    io.to(`order:${orderId.toString()}`).emit(event, data);
  }
};

module.exports = {
  initSocket,
  getIO,
  sendToUser,
  sendToPartner,
  sendToBlockPartners,
  sendToHostelPartners,
  sendToAdmins,
  sendToOrder,
};
