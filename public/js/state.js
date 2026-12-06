/*
  Pure helpers for the live dashboard: no DOM, no network. They take the current
  data and a message from the server and return the new data, which keeps them
  easy to test.
*/

export function emptyStatus(deviceId) {
  return { deviceId, temp: null, hum: null, fan: false, target: null, lastSeen: null, online: false };
}

export function applyReading(status, data) {
  return {
    ...status,
    temp: data.temp,
    hum: data.hum,
    fan: data.fan,
    target: data.target,
    online: true,                  // a reading proves the device is alive
    lastSeen: data.createdAt
  };
}

export const applyStatus = (status, data) => ({ ...status, online: Boolean(data.online) });
export const applyTarget = (status, data) => ({ ...status, target: data.target });

/** Adds to the end and keeps the newest `limit` items (chart rows, oldest first). */
export function appendLimited(list, item, limit) {
  const next = [...list, item];
  return next.length > limit ? next.slice(next.length - limit) : next;
}

/** Adds to the front and keeps the newest `limit` items (event table, newest first). */
export function prependLimited(list, item, limit) {
  return [item, ...list].slice(0, limit);
}

/** Parses a WebSocket message; returns { type, data } or null if it is not one of ours. */
export function parseMessage(text) {
  try {
    const message = JSON.parse(text);
    if (message && typeof message.type === 'string' && message.data && typeof message.data === 'object') {
      return message;
    }
  } catch (err) { /* not JSON */ }
  return null;
}

export const isForDevice = (message, deviceId) => message.data.deviceId === deviceId;

/** Delay before reconnect attempt number `attempt` (0, 1, 2, ...): 1 s, 2 s, 4 s ... up to 30 s. */
export const nextReconnectDelay = (attempt) => Math.min(30000, 1000 * 2 ** Math.min(attempt, 5));
