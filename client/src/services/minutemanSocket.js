import { io } from 'socket.io-client';
import { resolveSocketUrl } from '../config/apiConfig';

let socket = null;

export const getMinuteManSocket = () => {
  if (socket && socket.connected) {
    return socket;
  }

  const token = localStorage.getItem('eatlays_token');
  if (!token) {
    return null;
  }

  // Determine socket URL (explicit VITE_SOCKET_URL / VITE_API_URL or current origin)
  const socketUrl = resolveSocketUrl();

  socket = io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected to EatLays Minute Man gateway');
  });

  socket.on('connect_error', (err) => {
    console.warn('[Socket] MinuteMan Socket connection warning:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected from Minute Man gateway:', reason);
  });

  return socket;
};

export const fetchUnreadNotifications = (callback) => {
  const s = getMinuteManSocket();
  if (s) {
    s.emit('notifications:fetch_unread', {}, callback);
  }
};

export const joinOrderRoom = (orderId, callback) => {
  const s = getMinuteManSocket();
  if (s && orderId) {
    s.emit('order:join', { orderId }, callback);
  }
};

export const leaveOrderRoom = (orderId) => {
  const s = getMinuteManSocket();
  if (s && orderId) {
    s.emit('order:leave', { orderId });
  }
};

export const registerPartnerRooms = (callback) => {
  const s = getMinuteManSocket();
  if (s) {
    s.emit('partner:register_rooms', {}, callback);
  }
};

export const disconnectMinuteManSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
