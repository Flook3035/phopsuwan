import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from './api';

let socketInstance: Socket | null = null;

export function connectGameSocket(): Socket {
  const token = getAccessToken();
  if (socketInstance) {
    socketInstance.auth = { token };
    if (socketInstance.connected) return socketInstance;
    if (!socketInstance.active) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(import.meta.env.VITE_WS_URL || undefined, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 12,
    reconnectionDelay: 800,
    timeout: 10000,
  });
  return socketInstance;
}

export function getGameSocket(): Socket | null {
  return socketInstance;
}

export function disconnectGameSocket() {
  socketInstance?.disconnect();
  socketInstance = null;
}
