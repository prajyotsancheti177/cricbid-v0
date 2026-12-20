import { io, Socket } from "socket.io-client";
import { API_BASE } from "./api";

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(`${API_BASE}/auction`, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 20000,
    });
  }
  return socket;
};

/**
 * Socket for the admin activity feed.
 *
 * The auction socket above is bound to the `/auction` namespace; the `activity`
 * room lives on the default namespace beside the scoring rooms, so it needs its
 * own connection. The server checks the session token on `activity:join` and
 * refuses anything that is not boss/super_user.
 */
let activitySocket: Socket | null = null;

export const getActivitySocket = (): Socket => {
  if (!activitySocket) {
    activitySocket = io(API_BASE, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 20000,
    });
  }
  return activitySocket;
};

export const disconnectActivitySocket = () => {
  if (activitySocket) {
    activitySocket.removeAllListeners();
    activitySocket.disconnect();
    activitySocket = null;
  }
};
